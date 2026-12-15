from uuid import UUID
from pydantic import BaseModel, Field
from typing import Literal
from fastapi import APIRouter

from app.auth.dependencies import CurrentUser


class CollectionItem(BaseModel):
    id: UUID
    title: str
    artist: str
    year: int | None
    #Accept the values used in the frontend
    format: Literal ["CD", "Vinil"]
    #Limits the rating to be between 0 and 5, with zero meaning that the album hasnt been rated
    rating: int = Field(ge = 0, le = 5)
    favorite: bool

class User(BaseModel):
    name: str
    initials: str

class Dashboard(BaseModel):
    user: User
    items: list[CollectionItem]

router = APIRouter()


@router.get("/dashboard")
def get_dashboard(user: CurrentUser) -> Dashboard:
    initials = "".join(part[0] for part in user.name.split()[:2]).upper()
    return Dashboard(user=User(name=user.name, initials=initials), items=[])
