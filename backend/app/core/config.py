import json
from functools import lru_cache
from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    PROJECT_NAME: str = "ContractFlo API"
    ENVIRONMENT: str = "development"
    API_V1_PREFIX: str = "/api/v1"

    @field_validator("API_V1_PREFIX", mode="before")
    @classmethod
    def normalize_api_prefix(cls, v: object) -> str:
        raw = str(v).strip().strip('"').strip("'") if v is not None else ""
        if not raw or raw == "/":
            return "/api/v1"
        if not raw.startswith("/"):
            raw = "/" + raw
        return raw.rstrip("/") or "/api/v1"

    # Supports JSON list, "*", or comma-separated origins (NoDecode bypasses pre-validator json.loads)
    CORS_ORIGINS: Annotated[list[str], NoDecode] = ["http://localhost:3000"]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: object) -> list[str]:
        if isinstance(v, list):
            return [str(o).strip().rstrip("/") or "*" for o in v if str(o).strip()]
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return ["http://localhost:3000"]
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(o).strip().rstrip("/") or "*" for o in parsed if str(o).strip()]
                except json.JSONDecodeError:
                    pass
            return [item.strip().rstrip("/") or "*" for item in raw.split(",") if item.strip()]
        return ["http://localhost:3000"]

    # Database / AI optional keys
    DATABASE_URL: str | None = None
    QDRANT_URL: str | None = None
    QDRANT_API_KEY: str | None = None
    OPENAI_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
