from uuid import UUID
from sqlalchemy import func
from app.models.db.connection import Base
from sqlalchemy import String, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

class Collection_item(Base):
    __tablename__ = "collection_items"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), nullable= False)
    edition_id: Mapped[UUID] = mapped_column(ForeignKey("editions.id"), nullable= False)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)