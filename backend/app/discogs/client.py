from threading import BoundedSemaphore, Lock
from time import monotonic
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Query

from app.auth.dependencies import CurrentUser, SessionDep
from app.core.config import settings

Genre = Literal["Rock", "Pop", "Jazz", "Electronic", "Latin", "Hip Hop",
                   "Funk / Soul", "Reggae", "Blues", "Classical"]

router = APIRouter(prefix="/discogs", tags=["discogs"])


def fetch(path, **params):
    if not settings.discogs_token:
        raise HTTPException(503, "Discogs não configurado.")
    try:
        response = httpx.get(
            settings.discogs_base_url.rstrip("/") + path,
            headers={"Authorization": "Discogs token=" + settings.discogs_token.get_secret_value(),
                     "User-Agent": settings.discogs_user_agent},
            params=params, timeout=10,
        )
        if response.status_code == 429:
            raise HTTPException(429, "Limite do Discogs atingido. Aguarde um minuto.")
        if response.status_code == 404:
            raise HTTPException(404, "Edição não encontrada.")
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Discogs indisponível. Tente novamente.") from None


@router.get("/search")
def search(user: CurrentUser, session: SessionDep, q: str = Query(min_length=1, max_length=150),
           genre: Genre | None = None, format: Literal["Vinyl", "CD"] | None = None, page: int = Query(1, ge=1, le=500)):
    term = q.strip()
    if not term:
        raise HTTPException(422, "Informe um termo.")
    barcode = term.replace(" ", "").replace("-", "")
    params = {"barcode": barcode} if barcode.isdigit() and len(barcode) >= 8 else {"q": term}
    if genre:
        params["genre"] = genre
    if format:
        params["format"] = format
    session.rollback()
    data = fetch("/database/search", type="release", page=page, per_page=24, **params)
    results = []
    for item in data["results"]:
        medium = next((f for f in item.get("format", []) if f in ("Vinyl", "CD")), None)
        if not medium or (format and medium != format):
            continue
        results.append({
            **{key: item.get(key) for key in ("id", "title", "year", "country", "thumb", "catno")},
            "format": medium,
        })
    return {"pages": min(500, data["pagination"]["pages"]), "results": results}


def release(release_id: int):
    data = fetch(f"/releases/{release_id}")
    formats = [f["name"] for f in data.get("formats", []) if f["name"] in ("Vinyl", "CD")]
    if not formats or data.get("id") != release_id:
        raise HTTPException(400, "Escolha uma edição em vinil ou CD.")
    return {
        "id": release_id, "title": data["title"], "master": data.get("master_id") or None,
        "artists": [{"id": a["id"], "name": a["name"]} for a in data["artists"]],
        "year": data.get("year") or None, "format": formats[0],
        "country": data.get("country"),
        "catno": next((label.get("catno") for label in data.get("labels", []) if label.get("catno")), None),
        "cover": next((i.get("uri") for i in data.get("images", []) if i.get("uri")), None),
        "tracks": [t["title"] for t in data.get("tracklist", []) if t.get("type_") != "heading" and t.get("title")],
    }


@router.get("/releases/{release_id}")
def details(user: CurrentUser, session: SessionDep, release_id: int):
    if release_id <= 0:
        raise HTTPException(400, "Edição inválida.")
    session.rollback()
    return release(release_id)


# Only cache public catalog data, never the user's collection or Discogs user_data.
_feed_slots = BoundedSemaphore(3)
_feed_cache = {}
_feed_locks = {}
_feed_guard = Lock()


@router.get("/recommendations")
def recommendations(
    user: CurrentUser, session: SessionDep,
    genre: Genre | None = None,
    page: int = Query(1, ge=1, le=100),
):
    session.rollback()
    if page != 1:
        return recommendation_page(genre, page)
    # One first page per supported genre, shared by concurrent requests.
    with _feed_guard:
        lock = _feed_locks.setdefault(genre, Lock())
    with lock:
        cached = _feed_cache.get(genre)
        if cached and cached[0] > monotonic():
            return cached[1]
        result = recommendation_page(genre, page)
        _feed_cache[genre] = (monotonic() + 600, result)
        return result


def recommendation_page(genre, page):
    params = {"genre": genre} if genre else {}
    with _feed_slots:
        data = fetch("/database/search", type="release", sort="have", sort_order="desc",
                     per_page=60, page=page, **params)
    seen = set()
    items = []
    for row in data["results"]:
        medium = next((f for f in row.get("format", []) if f in ("Vinyl", "CD")), None)
        key = row.get("master_id") or row["title"].casefold()
        if not medium or key in seen:
            continue
        seen.add(key)
        artist, _, title = row["title"].partition(" - ")
        items.append({
            "id": row["id"], "master_id": row.get("master_id"), "artist": artist if title else "",
            "title": title or row["title"], "year": row.get("year"),
            "format": medium, "cover": row.get("cover_image") or row.get("thumb"),
        })
        if len(items) == 12:
            break
    return {"items": items, "has_more": page < min(100, data["pagination"]["pages"])}
