from functools import lru_cache

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from project_root import ENV_FILE


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.is_file() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql://postgres:password@db.project.supabase.co:5432/postgres"
    opensky_client_id: str = ""
    opensky_client_secret: str = ""
    opensky_token_url: str = (
        "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token"
    )
    opensky_api_base: str = "https://opensky-network.org/api"
    poll_interval_sec: int = 30
    watch_airports: str = "FAOR,FALA,FACT,FALE"
    cors_origins: str = "http://localhost:3000"
    default_home_lat: float = -26.2041
    default_home_lon: float = 28.0473
    snapshot_retention_days: int = 30
    supabase_jwt_secret: str = ""
    supabase_url: str = Field(
        default="",
        validation_alias=AliasChoices("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
    )

    @property
    def supabase_auth_configured(self) -> bool:
        return bool(self.supabase_jwt_secret)

    @property
    def async_database_url(self) -> str:
        """Paste Supabase URI as-is (postgresql://…); asyncpg is added for SQLAlchemy."""
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        return self.database_url

    @property
    def sync_database_url(self) -> str:
        return self.async_database_url.replace("+asyncpg", "")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def watch_airport_list(self) -> list[str]:
        return [code.strip().upper() for code in self.watch_airports.split(",") if code.strip()]

    @property
    def opensky_configured(self) -> bool:
        return bool(self.opensky_client_id and self.opensky_client_secret)


@lru_cache
def get_settings() -> Settings:
    return Settings()
