from datetime import datetime, timezone
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    ACCESS_TTL, create_access_token, hash_password, parse_access_token, verify_password,
)
from app.models.db.connection import get_db
from app.models.entities.user import User

router = APIRouter(prefix="/auth", tags=["auth"])
SessionDep = Annotated[Session, Depends(get_db)]
bearer = HTTPBearer(auto_error=False)


class Login(BaseModel):
    email: EmailStr
    password: SecretStr = Field(min_length=1, max_length=256)


class Register(Login):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    password: SecretStr = Field(min_length=12, max_length=256)


class PublicUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = int(ACCESS_TTL.total_seconds())


def get_current_user(
    session: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    error = HTTPException(401, "Token inválido ou expirado", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise error
    try:
        user_id = parse_access_token(credentials.credentials)
    except (jwt.InvalidTokenError, ValueError, TypeError, OverflowError):
        raise error from None
    user = session.get(User, user_id)
    if user is None:
        raise error
    return user


@router.post("/register", status_code=201)
def register(data: Register, session: SessionDep) -> PublicUser:
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = User(
        name=data.name,
        email=data.email.lower(),
        password_hash=hash_password(data.password.get_secret_value()),
        created_at=now,
        updated_at=now,
    )
    session.add(user)
    try:
        session.flush()
        result = PublicUser.model_validate(user)
        session.commit()
    except IntegrityError:
        session.rollback()
        if session.scalar(select(User.id).where(User.email == data.email.lower())) is not None:
            raise HTTPException(409, "E-mail já cadastrado") from None
        raise
    return result


@router.post("/login")
def login(data: Login, session: SessionDep) -> Token:
    user = session.scalar(select(User).where(User.email == data.email.lower()))
    valid = verify_password(data.password.get_secret_value(), user.password_hash if user else None)
    if not valid or user is None:
        raise HTTPException(401, "E-mail ou senha inválidos")
    return Token(access_token=create_access_token(user.id))


@router.get("/me", response_model=PublicUser)
def me(user: Annotated[User, Depends(get_current_user)]) -> User:
    return user
