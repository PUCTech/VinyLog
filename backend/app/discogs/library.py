from collections import defaultdict
from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select, text

from app.models.entities.album import Album
from app.models.entities.album_artist import AlbumArtist
from app.models.entities.artist import Artist
from app.models.entities.collection_items import Collection_item
from app.models.entities.editions import Edition
from app.models.entities.favorite_album import FavoriteAlbums
from app.models.entities.reviews import Review
from app.models.entities.tracks import Track
from app.models.entities.wishlist import Wishlist


def add(session, obj):
    session.add(obj)
    session.flush()
    return obj


def import_edition(session, data, now):
    # Serialize concurrent imports of the same master, including different pressings.
    if session.get_bind().dialect.name == "postgresql":
        keys = [f"artist:{a['id']}" for a in data["artists"]]
        keys += [f"master:{data['master']}", f"release:{data['id']}"]
        for key in sorted(set(keys) - {"master:None"}):
            session.execute(text("SELECT pg_advisory_xact_lock(hashtext(:key))"), {"key": key})
    edition = session.scalar(select(Edition).where(Edition.discogs_release_id == data["id"]).with_for_update())
    if edition:
        return edition
    album = None
    if data["master"]:
        album = session.scalar(select(Album).where(Album.discogs_master_id == data["master"]))
    if not album:
        album = add(session, Album(title=data["title"][:255], metadata_source="discogs",
                                   discogs_master_id=data["master"], created_at=now))
        for artist_id, name in {a["id"]: a["name"] for a in data["artists"]}.items():
            artist = session.scalar(select(Artist).where(Artist.discogs_id == artist_id))
            if not artist:
                artist = add(session, Artist(name=name[:255], discogs_id=artist_id, created_at=now))
            session.add(AlbumArtist(album_id=album.id, artist_id=artist.id))
    edition = add(session, Edition(album_id=album.id, discogs_release_id=data["id"],
        edition_name=data["title"][:255], edition_year=data["year"], cover_url=data["cover"],
        format=data["format"].upper(), created_at=now))
    for number, title in enumerate(data["tracks"], 1):
        session.add(Track(edition_id=edition.id, track_number=number, title=title[:255], created_at=now))
    return edition


def save(session, user_id: UUID, data, wishlist, rating, review):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    edition = import_edition(session, data, now)
    model = Wishlist if wishlist else Collection_item
    if session.scalar(select(model.id).filter_by(user_id=user_id, edition_id=edition.id)):
        raise HTTPException(409, "Esta edição já está na sua lista." if wishlist else "Esta edição já está na sua coleção.")
    session.add(model(user_id=user_id, edition_id=edition.id, created_at=now))
    if rating and not wishlist:
        existing = session.scalar(select(Review).filter_by(user_id=user_id, album_id=edition.album_id))
        if existing:
            raise HTTPException(409, "Álbum já avaliado. Adicione a edição sem nova avaliação.")
        session.add(Review(user_id=user_id, album_id=edition.album_id, rating=rating,
                           review_text=review, created_at=now))
    session.commit()


def move_to_collection(session, user_id: UUID, item_id: UUID):
    wish = session.scalar(
        select(Wishlist).filter_by(id=item_id, user_id=user_id).with_for_update()
    )
    if wish is None:
        raise HTTPException(404, "Disco não encontrado na sua lista de desejos.")

    # Coordinate with direct imports of this same edition.
    session.scalar(select(Edition.id).where(Edition.id == wish.edition_id).with_for_update())
    existing = session.scalar(select(Collection_item.id).filter_by(
        user_id=user_id, edition_id=wish.edition_id
    ))
    if existing is None:
        session.add(Collection_item(
            user_id=user_id, edition_id=wish.edition_id,
            created_at=datetime.now(timezone.utc).replace(tzinfo=None),
        ))
    session.delete(wish)
    session.commit()
    return {"already_owned": existing is not None}


def items(session, user_id, wishlist=False):
    model = Wishlist if wishlist else Collection_item
    rows = session.execute(
        select(model.id, Edition, Album)
        .select_from(model).join(Edition, model.edition_id == Edition.id)
        .join(Album, Album.id == Edition.album_id)
        .where(model.user_id == user_id).order_by(model.created_at.desc())
    ).all()
    if not rows:
        return []
    albums = {album.id for _, _, album in rows}
    artists, tracks = defaultdict(list), defaultdict(list)
    for album_id, name in session.execute(select(AlbumArtist.album_id, Artist.name)
            .join(Artist).where(AlbumArtist.album_id.in_(albums)).order_by(Artist.name)):
        artists[album_id].append(name)
    for edition_id, title in session.execute(select(Track.edition_id, Track.title)
            .where(Track.edition_id.in_([edition.id for _, edition, _ in rows])).order_by(Track.track_number)):
        tracks[edition_id].append(title)
    reviews = {r.album_id: r for r in session.scalars(select(Review).filter_by(user_id=user_id))}
    favorites = set(session.scalars(select(FavoriteAlbums.album_id).filter_by(user_id=user_id)))
    return [dict(id=key, album_id=a.id, release_id=e.discogs_release_id,
                 title=e.edition_name or a.title, artist=", ".join(artists[a.id]),
                 year=e.edition_year or a.release_year, format="Vinil" if e.format == "VINYL" else "CD",
                 cover=e.cover_url, tracks=tracks[e.id], favorite=a.id in favorites,
                 rating=reviews[a.id].rating if a.id in reviews else 0,
                 review=reviews[a.id].review_text if a.id in reviews else None)
            for key, e, a in rows]
