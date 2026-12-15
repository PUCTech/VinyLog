import hashlib
import secrets
import time
from uuid import UUID

from fastapi import HTTPException, Request, Response
from sqlalchemy import BigInteger, String, delete
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.auth.schemas import Token
from app.auth.security import create_access_token
from app.models.db.connection import Base

COOKIE = "vinylog_refresh"
LIFETIME = 7 * 86400


class RefreshSession(Base):
    __tablename__ = "refresh_sessions"
    __table_args__ = {"schema": "vinylog_private"}

    digest: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[UUID]
    expires_at: Mapped[int] = mapped_column(BigInteger)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def consume(request: Request, session: Session):
    raw = request.cookies.get(COOKIE, "")
    return session.execute(
        delete(RefreshSession).where(RefreshSession.digest == digest(raw))
        .returning(RefreshSession.user_id, RefreshSession.expires_at)
    ).first()


def issue(request: Request, response: Response, session: Session, user_id: UUID, expiry: int):
    raw = secrets.token_urlsafe(48)
    session.add(RefreshSession(digest=digest(raw), user_id=user_id, expires_at=expiry))
    session.commit()
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        COOKIE, raw, httponly=True, samesite="strict",
        secure=request.url.scheme == "https" or request.url.hostname not in {"localhost", "127.0.0.1", "::1"},
        max_age=expiry - int(time.time()),
    )


def start(request: Request, response: Response, session: Session, user_id: UUID):
    now = int(time.time())
    consume(request, session)
    session.execute(delete(RefreshSession).where(RefreshSession.expires_at <= now))
    issue(request, response, session, user_id, now + LIFETIME)


def rotate(request: Request, response: Response, session: Session) -> Token:
    previous = consume(request, session)
    if not previous or previous.expires_at <= time.time():
        session.commit()
        raise HTTPException(401, "Sessão expirada")
    issue(request, response, session, previous.user_id, previous.expires_at)
    return Token(access_token=create_access_token(previous.user_id))
