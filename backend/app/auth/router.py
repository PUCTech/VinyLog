from fastapi import APIRouter, HTTPException, Request, Response, Header

from app.auth import service, refresh
from app.auth.security import create_access_token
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
def login(data: Login, session: SessionDep, request: Request, response: Response) -> Token:
    try:
        user_id = service.login(data, session)
        refresh.start(request, response, session, user_id)
        return Token(access_token=create_access_token(user_id))
    except service.InvalidCredentials:
        raise HTTPException(401, "E-mail ou senha inválidos") from None


@router.get("/me", response_model=PublicUser)
def me(user: CurrentUser) -> User:
    return user


@router.post("/refresh")
def renew(request: Request, response: Response, session: SessionDep,
          x_vinylog: str = Header(pattern="^1$")) -> Token:
    return refresh.rotate(request, response, session)


@router.post("/logout")
def logout(request: Request, response: Response, session: SessionDep,
           x_vinylog: str = Header(pattern="^1$")):
    refresh.consume(request, session)
    session.commit()
    response.delete_cookie(refresh.COOKIE)
    return {"ok": True}
