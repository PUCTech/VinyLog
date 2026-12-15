from uuid import UUID
from sqlalchemy import func
from app.models.db.connection import Base
from sqlalchemy import ForeignKey, UniqueConstraint, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

class FavoriteAlbums(Base):
    __tablename__ = "favorite_albums"

    __table_args__ = (UniqueConstraint("user_id", "album_id", name="unique_user_album"), )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    album_id: Mapped[UUID] = mapped_column(ForeignKey("albums.id"), nullable= False)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), nullable= False)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
