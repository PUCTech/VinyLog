import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor

from app.assistant.schemas import Decision, Release
from app.discogs.client import fetch


def normalize(value: str) -> str:
    value = unicodedata.normalize("NFKD", value.casefold())
    return "".join(c for c in value if c.isalnum())


def same_artist(name, artist):
    return normalize(re.sub(r" \(\d+\)$", "", name)) == normalize(artist)


def editions(params, medium, *, master=None, artist="", title="", limit=3, original_year=None):
    if medium != "any":
        params["format"] = medium
    data = fetch("/database/search", type="release", per_page=50, **params)
    releases = []
    rows = data["results"]
    if original_year:
        rows = sorted(rows, key=lambda row: (
            str(row.get("year")) != str(original_year), not row.get("year"),
        ))
    for row in rows:
        name, _, album = row["title"].partition(" - ")
        if master and row.get("master_id") != master:
            continue
        if not master and artist and not same_artist(name, artist):
            continue
        if not master and title and normalize(title) != normalize(album):
            continue
        formats = [f for f in row.get("format", []) if f in ("Vinyl", "CD")]
        if not formats or "Unofficial Release" in row["format"]:
            continue
        if medium != "any" and medium != formats[0]:
            continue
        releases.append(Release(
            id=row["id"], title=row["title"], medium="Vinil" if formats[0] == "Vinyl" else "CD",
            year=str(row["year"]) if row.get("year") else None, country=row.get("country"),
            catno=row.get("catno"), thumb=row.get("thumb"),
        ))
        if len(releases) == limit:
            break
    return releases


def studio_albums(decision: Decision):
    descending = decision.order == "latest"
    data = fetch("/database/search", type="master", artist=decision.artist,
                 format="Album", per_page=100, sort="year",
                 sort_order="desc" if descending else "asc")
    albums = {}
    for row in data["results"]:
        artist, _, title = row["title"].partition(" - ")
        if not title or not same_artist(artist, decision.artist) or not row.get("year"):
            continue
        # Discogs has no dedicated studio flag. Exclude identifiable non-studio releases.
        if {"Unofficial Release", "Compilation", "Box Set", "Reissue"}.intersection(row.get("format", [])):
            continue
        if re.search(r"\b(live|ao vivo|en vivo|concert|broadcast|remixes|mixes|demos|greatest hits)\b", title, re.I):
            continue
        albums.setdefault(normalize(title), (title, int(row["year"]), row["id"]))
    return sorted(albums.values(), key=lambda item: item[1], reverse=descending)[:decision.count]


def album_list(decision: Decision):
    if decision.order == "named":
        targets = [(title, None, None) for title in dict.fromkeys(decision.titles)][:decision.count]
    else:
        targets = studio_albums(decision)

    def find(target):
        title, year, master = target
        matches = editions({"artist": decision.artist, "release_title": title}, decision.medium,
                           master=master, artist=decision.artist, title=title, limit=1, original_year=year)
        return matches[0] if matches else None

    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(find, targets))
    return targets, [item for item in results if item]
