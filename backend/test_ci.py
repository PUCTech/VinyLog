import os
import secrets
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

# Never use the developer's database or API credentials.
os.environ.update(
    DATABASE_URL="postgresql://postgres:ci_only@127.0.0.1:5432/vinylog_test",
    JWT_SECRET=secrets.token_urlsafe(48),
    PASSWORD_PEPPER=secrets.token_urlsafe(48),
    SUPABASE_URL="https://example.invalid",
    SUPABASE_PUBLISHABLE_KEY="unused",
    SUPABASE_SECRET_KEY="unused",
    GEMINI_API_KEY="",
    DISCOGS_TOKEN="",
)

from app.main import app
from app.models.db.connection import Base, get_db
from app.assistant.schemas import Decision


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if os.getenv("TEST_POSTGRES") == "1":
            url = os.environ["DATABASE_URL"].replace("postgresql:", "postgresql+psycopg:")
            engine = create_engine(url)
            with engine.begin() as connection:
                public = [t for t in Base.metadata.sorted_tables if t.schema is None]
                Base.metadata.create_all(connection, tables=public)
                migration = Path(__file__).parent / "migrations/001_refresh.sql"
                for statement in migration.read_text().split(";"):
                    if statement.strip():
                        connection.exec_driver_sql(statement)
        else:
            engine = create_engine(
                "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False},
                execution_options={"schema_translate_map": {"vinylog_private": None}},
            )

            @event.listens_for(engine, "connect")
            def setup_sqlite(connection, _):
                connection.create_function("gen_random_uuid", 0, lambda: uuid4().hex)
                connection.execute("PRAGMA foreign_keys=ON")

            Base.metadata.create_all(engine)
        cls.engine = engine
        cls.addClassCleanup(engine.dispose)

    def setUp(self):
        def session():
            with Session(self.engine) as db:
                yield db

        self.enterContext(patch.dict(app.dependency_overrides, {get_db: session}))
        self.client = self.enterContext(TestClient(app, base_url="https://testserver"))
        self.client.headers["X-Vinylog"] = "1"

    def login(self):
        credentials = {"email": f"{uuid4().hex}@example.com", "password": "example1"}
        account = dict(credentials, name="Ana")
        result = self.client.post("/auth/register", json=account)
        self.assertEqual(result.status_code, 201)
        self.assertNotIn("password_hash", result.json())
        token = self.client.post("/auth/login", json=credentials).json()["access_token"]
        self.client.headers["Authorization"] = f"Bearer {token}"
        return result.json()

    def test_protected_routes(self):
        for path in ("/dashboard", "/wishlist", "/auth/me", "/discogs/recommendations"):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 401)
        self.assertEqual(self.client.post("/assistant/chat", json={"message": "Jazz"}).status_code, 401)

    def test_registration(self):
        account = dict(self.login(), password="example1")
        del account["id"]
        self.assertEqual(self.client.post("/auth/register", json=account).status_code, 409)
        account["password"] = "1234567"
        self.assertEqual(self.client.post("/auth/register", json=account).status_code, 422)
        self.assertEqual(self.client.post("/auth/login", json=account).status_code, 401)

    def test_refresh_rotation_and_logout(self):
        user = self.login()
        UUID(user["id"])
        old = self.client.cookies["vinylog_refresh"]
        response = self.client.post("/auth/refresh")
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(old, self.client.cookies["vinylog_refresh"])
        self.client.headers["Authorization"] = "Bearer " + response.json()["access_token"]
        self.assertEqual(self.client.get("/auth/me").json(), user)
        replay = self.client.post("/auth/refresh", headers={"Cookie": f"vinylog_refresh={old}"})
        self.assertEqual(replay.status_code, 401)
        self.assertEqual(self.client.post("/auth/logout").status_code, 200)
        self.assertEqual(self.client.post("/auth/refresh").status_code, 401)

    def test_collection_and_wishlist_isolation(self):
        self.login()
        release = dict(id=123, title="Blue", artists=[dict(id=42, name="Artist")],
                       formats=[dict(name="Vinyl")], tracklist=[dict(title="Intro")])
        with patch("app.discogs.client.fetch", return_value=release):
            for destination in ("collection", "wishlist"):
                data = dict(destination=destination, release_id=123)
                self.assertEqual(self.client.post("/library", json=data).status_code, 201)
                self.assertEqual(self.client.post("/library", json=data).status_code, 409)
        self.assertEqual(self.client.get("/dashboard").json()["items"][0]["tracks"], ["Intro"])
        self.assertEqual(len(self.client.get("/wishlist").json()["items"]), 1)
        self.login()
        for path in ("/dashboard", "/wishlist"):
            self.assertEqual(self.client.get(path).json()["items"], [])

    def test_remove_only_own_collection_item(self):
        self.login()
        owner = self.client.headers["Authorization"]
        release = dict(id=456, title="Red", artists=[dict(id=43, name="Artist")],
                       formats=[dict(name="CD")])
        with patch("app.discogs.client.fetch", return_value=release):
            for destination in ("collection", "wishlist"):
                data = dict(destination=destination, release_id=456)
                self.assertEqual(self.client.post("/library", json=data).status_code, 201)
        item = self.client.get("/dashboard").json()["items"][0]
        path = f"/collection/{item['id']}"
        del self.client.headers["Authorization"]
        self.assertEqual(self.client.delete(path).status_code, 401)
        self.login()
        self.assertEqual(self.client.delete(path).status_code, 404)
        self.client.headers["Authorization"] = owner
        self.assertEqual(self.client.delete(path).status_code, 200)
        self.assertEqual(self.client.get("/dashboard").json()["items"], [])
        self.assertEqual(self.client.get("/wishlist").json()["items"][0]["title"], "Red")
        self.assertEqual(self.client.delete(path).status_code, 404)

    def test_album_order_and_edition_matching(self):
        self.login()
        decision = Decision(action="albums", artist="Artist", order="latest", count=2,
                            titles=[], query="", medium="any", reply="")
        masters = [dict(id=i, title=f"Artist - Album {i}", year=str(2000+i), format=["Album"])
                   for i in (1, 2)]
        editions = [dict(row, master_id=row["id"], format=["Vinyl"]) for row in masters]
        editions.insert(0, dict(editions[0], id=3, year="2025"))

        def search(path, **params):
            return {"results": masters if params["type"] == "master" else editions}

        with patch("app.assistant.service.decide", return_value=decision), \
                patch("app.assistant.catalog.fetch", side_effect=search):
            response = self.client.post("/assistant/chat", json={"message": "Últimos dois discos"})
        self.assertEqual([r["id"] for r in response.json()["releases"]], [2, 1])

    def test_genre_feed_cache_and_pagination(self):
        self.login()
        rows = [dict(id=i, title=f"Artist - Album {i}", master_id=i, format=["CD"])
                for i in range(1, 15)]
        payload = {"results": [rows[0], *rows], "pagination": {"pages": 2}}
        path = "/discogs/recommendations?genre=Jazz"
        with patch.dict("app.discogs.client._feed_cache", clear=True), \
                patch("app.discogs.client.fetch", return_value=payload) as fetch:
            first = self.client.get(path).json()
            self.assertTrue(first["has_more"])
            self.assertEqual(len({r["master_id"] for r in first["items"]}), 12)
            self.assertEqual(first, self.client.get(path).json())
            self.assertEqual(fetch.call_count, 1)
            self.assertFalse(self.client.get(path + "&page=2").json()["has_more"])
            self.client.get("/discogs/recommendations?genre=Rock")
            self.assertEqual(fetch.call_count, 3)

    def test_catalog_formats_and_barcode(self):
        self.login()
        rows = [dict(id=i, title="Artist - Album", format=[medium])
                for i, medium in enumerate(["Vinyl", "CD", "Cassette"], 1)]
        payload = {"results": rows, "pagination": {"pages": 2}}
        with patch("app.discogs.client.fetch", return_value=payload) as fetch:
            result = self.client.get("/discogs/search", params={"q": "Artist"}).json()
            self.assertEqual([item["format"] for item in result["results"]], ["Vinyl", "CD"])
            self.assertNotIn("format", fetch.call_args.kwargs)
            result = self.client.get("/discogs/search", params={
                "q": "0123 4567-89", "format": "CD", "genre": "Jazz", "page": 2,
            }).json()
            self.assertEqual([item["id"] for item in result["results"]], [2])
            self.assertEqual(fetch.call_args.kwargs["barcode"], "0123456789")
            self.assertEqual(fetch.call_args.kwargs["page"], 2)
            self.assertEqual(fetch.call_args.kwargs["genre"], "Jazz")

    def test_move_wishlist_item_to_collection(self):
        self.login()
        owner = self.client.headers["Authorization"]
        release = dict(id=789, title="Green", artists=[dict(id=44, name="Artist")],
                       formats=[dict(name="CD")])
        data = dict(destination="wishlist", release_id=789)
        with patch("app.discogs.client.fetch", return_value=release):
            self.assertEqual(self.client.post("/library", json=data).status_code, 201)
        wish = self.client.get("/wishlist").json()["items"][0]
        path = f"/wishlist/{wish['id']}/move-to-collection"
        self.login()
        self.assertEqual(self.client.post(path).status_code, 404)
        self.assertEqual(self.client.get("/dashboard").json()["items"], [])
        self.client.headers["Authorization"] = owner
        self.assertEqual(self.client.post(path).json(), {"already_owned": False})
        self.assertEqual(self.client.get("/wishlist").json()["items"], [])
        self.assertEqual(self.client.post(path).status_code, 404)
        collection = self.client.get("/dashboard").json()["items"]
        self.assertEqual([item["release_id"] for item in collection], [789])
        with patch("app.discogs.client.fetch", return_value=release):
            self.assertEqual(self.client.post("/library", json=data).status_code, 201)
        wish = self.client.get("/wishlist").json()["items"][0]
        result = self.client.post(f"/wishlist/{wish['id']}/move-to-collection")
        self.assertEqual(result.json(), {"already_owned": True})
        self.assertEqual(self.client.get("/wishlist").json()["items"], [])
        self.assertEqual(self.client.get("/dashboard").json()["items"], collection)

    def test_similar_albums(self):
        from app.assistant.schemas import SimilarAlbums

        path = "/assistant/similar"
        data = {"artist": "Pink Floyd", "title": "The Dark Side of the Moon"}
        self.assertEqual(self.client.post(path, json=data).status_code, 401)
        self.login()
        suggestion = dict(artist="Camel", title="Moonmadness", reason="Arranjos progressivos.")
        response = SimilarAlbums(albums=[dict(data, reason="Original"), suggestion, suggestion])
        with patch("app.assistant.service.suggest_similar", return_value=response):
            result = self.client.post(path, json=data)
        self.assertEqual(result.json(), {"albums": [suggestion]})
