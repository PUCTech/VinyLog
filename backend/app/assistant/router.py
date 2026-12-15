from threading import Lock
from time import monotonic
from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.assistant.schemas import AlbumReference, ChatRequest, ChatResponse, SimilarAlbums
from app.assistant.service import answer, similar_albums
from app.auth.dependencies import CurrentUser, SessionDep

router = APIRouter(prefix="/assistant", tags=["assistant"])
_requests: dict[UUID, list[float]] = {}
_lock = Lock()


def check_limit(user_id: UUID):
    with _lock:
        now = monotonic()
        for key in list(_requests):
            if _requests[key][-1] <= now - 60:
                del _requests[key]
        recent = [t for t in _requests.get(user_id, []) if t > now - 60]
        if len(recent) >= 6:
            raise HTTPException(429, "Aguarde um minuto antes de enviar outra mensagem.")
        _requests[user_id] = [*recent, now]


@router.post("/chat")
def chat(data: ChatRequest, user: CurrentUser, session: SessionDep) -> ChatResponse:
    check_limit(user.id)
    session.rollback()
    return answer(data)


@router.post("/similar")
def similar(data: AlbumReference, user: CurrentUser, session: SessionDep) -> SimilarAlbums:
    check_limit(user.id)
    session.rollback()
    return similar_albums(data)
