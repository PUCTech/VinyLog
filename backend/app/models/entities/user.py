from uuid import UUID
from sqlalchemy import func
from app.models.db.connection import Base
from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=func.gen_random_uuid())
    name: Mapped[str] = mapped_column(String(150), nullable= False)
    email: Mapped[str] = mapped_column(String(255), nullable= False, unique= True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable= False)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable= True)


