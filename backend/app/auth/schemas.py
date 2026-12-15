from uuid import UUID
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, StringConstraints

from app.auth.security import ACCESS_TTL


class Login(BaseModel):
    email: EmailStr
    password: SecretStr = Field(min_length=1, max_length=256)


class Register(Login):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    password: SecretStr = Field(min_length=8, max_length=256)


class PublicUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = int(ACCESS_TTL.total_seconds())
