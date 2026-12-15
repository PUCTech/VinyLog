from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.schemas import Login, PublicUser, Register, Token
from app.auth.security import (
    create_access_token,
    hash_password,
    needs_password_upgrade,
    verify_password,
)
from app.models.entities.user import User


class EmailAlreadyRegistered(Exception):
    pass


class InvalidCredentials(Exception):
    pass


def register(data: Register, session: Session) -> PublicUser:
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
            raise EmailAlreadyRegistered from None
        raise
    return result


def login(data: Login, session: Session) -> Token:
    user = session.scalar(select(User).where(User.email == data.email.lower()))
    password = data.password.get_secret_value()
    valid = verify_password(password, user.password_hash if user else None)
    if not valid or user is None:
        raise InvalidCredentials
    user_id = user.id
    if needs_password_upgrade(user.password_hash):
        # Avoid overwriting a concurrent password change.
        result = session.execute(
            update(User)
            .where(User.id == user_id, User.password_hash == user.password_hash)
            .values(password_hash=hash_password(password),
                    updated_at=datetime.now(timezone.utc).replace(tzinfo=None))
        )
        if result.rowcount != 1:
            session.rollback()
            raise InvalidCredentials
        session.commit()
    return Token(access_token=create_access_token(user_id))
