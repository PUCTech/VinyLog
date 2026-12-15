from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


class Database:
    def __init__(self, database_url: str) -> None:
        url = make_url(database_url).set(drivername="postgresql+psycopg")
        self.engine = create_engine(
            url,
            pool_pre_ping=True,
            connect_args={"sslmode": "require", "connect_timeout": 10},
        )
        self._sessions = sessionmaker(bind=self.engine)

    def get_session(self) -> Iterator[Session]:
        """Provide one session per request. Call commit() to persist writes."""
        with self._sessions() as session:
            yield session


db = Database(settings.database_url)
get_db = db.get_session
