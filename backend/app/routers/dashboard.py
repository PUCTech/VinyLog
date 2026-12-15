from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete

from app.auth.dependencies import CurrentUser, SessionDep
from app.discogs import client, library
from app.models.entities.collection_items import Collection_item
from app.models.entities.wishlist import Wishlist

router = APIRouter()


class Selection(BaseModel):
    release_id: int = Field(gt=0)
    destination: Literal["collection", "wishlist"]
    rating: int = Field(default=0, ge=0, le=5)
    review: str = Field(default="", max_length=5000)


@router.get("/dashboard")
def get_dashboard(user: CurrentUser, session: SessionDep):
    initials = "".join(part[0] for part in user.name.split()[:2]).upper()
    return {"user": {"name": user.name, "initials": initials}, "items": library.items(session, user.id)}


@router.delete("/collection/{item_id}")
def remove_collection_item(item_id: UUID, user: CurrentUser, session: SessionDep):
    removed = session.scalar(
        delete(Collection_item)
        .where(Collection_item.id == item_id, Collection_item.user_id == user.id)
        .returning(Collection_item.id)
    )
    if removed is None:
        raise HTTPException(404, "Item não encontrado na sua coleção.")
    session.commit()
    return {"ok": True}


@router.get("/wishlist")
def wishlist(user: CurrentUser, session: SessionDep):
    return {"items": library.items(session, user.id, wishlist=True)}


@router.post("/wishlist/{item_id}/move-to-collection")
def move_to_collection(item_id: UUID, user: CurrentUser, session: SessionDep):
    return library.move_to_collection(session, user.id, item_id)


@router.delete("/wishlist/{item_id}")
def remove(item_id: UUID, user: CurrentUser, session: SessionDep):
    session.execute(delete(Wishlist).where(Wishlist.id == item_id, Wishlist.user_id == user.id))
    session.commit()
    return {"ok": True}


@router.post("/library", status_code=201)
def save(selection: Selection, user: CurrentUser, session: SessionDep):
    review = selection.review.strip()
    if review and not selection.rating:
        raise HTTPException(400, "Escolha uma nota para publicar a resenha.")
    user_id = user.id
    session.rollback()  # Release the database connection during the Discogs request.
    data = client.release(selection.release_id)
    library.save(session, user_id, data, selection.destination == "wishlist", selection.rating, review)
    return {"ok": True}
