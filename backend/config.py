from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from backend.platform_roles import PLATFORM_SUPERADMIN_TELEGRAM_ID


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    telegram_bot_token: str = Field(default="", alias="TELEGRAM_BOT_TOKEN")
    telegram_admin_chat_id: str = Field(default="", alias="TELEGRAM_ADMIN_CHAT_ID")
    webapp_url: str = Field(default="https://somonmarket.tj", alias="WEBAPP_URL")
    admin_ids: str = Field(default="", alias="ADMIN_IDS")
    superadmin_ids: str = Field(default="", alias="SUPERADMIN_IDS")
    superadmin_telegram_id: int = Field(
        default=PLATFORM_SUPERADMIN_TELEGRAM_ID,
        alias="SUPERADMIN_TELEGRAM_ID",
    )
    bootstrap_secret: str = Field(default="", alias="BOOTSTRAP_SECRET")
    jwt_secret: str = Field(default="change-me-jwt-secret", alias="JWT_SECRET")
    jwt_expire_hours: int = Field(default=720, alias="JWT_EXPIRE_HOURS")
    allow_legacy_telegram_header: bool = Field(default=False, alias="ALLOW_LEGACY_TELEGRAM_HEADER")

    def bot_configured(self) -> bool:
        return bool(self.telegram_bot_token) and self.telegram_bot_token != "YOUR_BOT_TOKEN"

    @staticmethod
    def _parse_id_csv(raw: str) -> frozenset[int]:
        if not raw.strip():
            return frozenset()
        return frozenset(int(x.strip()) for x in raw.split(",") if x.strip().isdigit())

    @property
    def admin_id_set(self) -> frozenset[int]:
        return self._parse_id_csv(self.admin_ids)

    @property
    def superadmin_id_set(self) -> frozenset[int]:
        ids = set(self._parse_id_csv(self.superadmin_ids))
        if self.superadmin_telegram_id:
            ids.add(int(self.superadmin_telegram_id))
        if ids:
            return frozenset(ids)
        return frozenset({PLATFORM_SUPERADMIN_TELEGRAM_ID})


@lru_cache
def get_settings() -> Settings:
    return Settings()
