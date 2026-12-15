from uuid import UUID
from sqlalchemy import func
from app.models.db.connection import Base
from sqlalchemy import String, ForeignKey, CheckConstraint, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

class Edition(Base):
    __tablename__ = "editions"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    album_id: Mapped[UUID] = mapped_column(ForeignKey("albums.id"), nullable= False)
    discogs_release_id: Mapped[int | None] = mapped_column(nullable= True, unique= True)
    edition_name: Mapped[str | None] = mapped_column(String(255), nullable= True)
    edition_year: Mapped[int | None] = mapped_column(nullable= True)
    format: Mapped[str] = mapped_column(String(10),CheckConstraint("format IN ('CD', 'VINYL')") ,nullable= False)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable= True)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)