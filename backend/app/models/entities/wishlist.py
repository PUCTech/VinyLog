from uuid import UUID
from sqlalchemy import func
from app.models.db.connection import Base
from sqlalchemy import ForeignKey, Text, UniqueConstraint, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

class Wishlist(Base):
    __tablename__ = "wishlists"

    __table_args__ = (UniqueConstraint("user_id", "edition_id", name="unique_wishlist_user_edition"), )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), nullable= False)
    edition_id: Mapped[UUID] = mapped_column(ForeignKey("editions.id"), nullable= False)
    external_url: Mapped[str | None] = mapped_column(Text, nullable= True)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
        