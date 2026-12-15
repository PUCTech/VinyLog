from fastapi import APIRouter, HTTPException

from app.auth import service
from app.auth.dependencies import CurrentUser, SessionDep
from app.auth.schemas import Login, PublicUser, Register, Token
from app.models.entities.user import User

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(data: Register, session: SessionDep) -> PublicUser:
    try:
        return service.register(data, session)
    except service.EmailAlreadyRegistered:
        raise HTTPException(409, "E-mail já cadastrado") from None


@router.post("/login")
def login(data: Login, session: SessionDep) -> Token:
    try:
        return service.login(data, session)
    except service.InvalidCredentials:
        raise HTTPException(401, "E-mail ou senha inválidos") from None


@router.get("/me", response_model=PublicUser)
def me(user: CurrentUser) -> User:
    return user
