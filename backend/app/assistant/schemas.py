from typing import Literal

from pydantic import BaseModel, Field, StringConstraints
from typing import Annotated

Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]


class ChatRequest(BaseModel):
    message: Message
    history: list[Message] = Field(default_factory=list, max_length=4)


class Decision(BaseModel):
    action: Literal["music", "search", "refuse", "albums"]
    artist: str = Field(max_length=120)
    order: Literal["latest", "earliest", "named"]
    count: int = Field(ge=1, le=10)
    titles: list[str] = Field(max_length=10)
    reply: str = Field(max_length=2000)
    query: str = Field(max_length=150)
    medium: Literal["Vinyl", "CD", "any"]


class Release(BaseModel):
    id: int
    title: str
    medium: str
    year: str | None
    country: str | None
    catno: str | None
    thumb: str | None


class ChatResponse(BaseModel):
    reply: str
    releases: list[Release] = Field(default_factory=list)


class AlbumReference(BaseModel):
    artist: Message
    title: Message


class Suggestion(BaseModel):
    artist: str = Field(min_length=1, max_length=70)
    title: str = Field(min_length=1, max_length=79)
    reason: str = Field(min_length=1, max_length=240)


class SimilarAlbums(BaseModel):
    albums: list[Suggestion] = Field(max_length=3)
