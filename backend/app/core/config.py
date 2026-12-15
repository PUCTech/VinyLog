from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class VinyLogSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        env_file_encoding="utf-8",
        hide_input_in_errors=True,
    )

    app_name: str = "Vinylog"
    password_pepper: SecretStr = Field(min_length=32)
    jwt_secret: SecretStr = Field(min_length=32)
    discogs_token: SecretStr | None = None
    discogs_base_url: str = "https://api.discogs.com"
    discogs_user_agent: str = "VinyLog/1.0"
    database_url: str
    supabase_url: str
    supabase_publishable_key: str
    supabase_secret_key: SecretStr


settings = VinyLogSettings()
