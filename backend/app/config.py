"""Runtime configuration. Secrets come from the environment only."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _csv(name: str, default: str) -> tuple[str, ...]:
    raw = os.getenv(name, default)
    return tuple(item.strip() for item in raw.split(",") if item.strip())


@dataclass(frozen=True)
class Settings:
    app_name: str = "CyberShield AI"
    version: str = "1.1.0"
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'cybershield.db').as_posix()}")
    cors_origins: tuple[str, ...] = _csv(
        "CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4173"
    )
    max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "5"))
    rate_limit_write: int = int(os.getenv("RATE_LIMIT_WRITE", "40"))
    rate_limit_read: int = int(os.getenv("RATE_LIMIT_READ", "240"))
    ai_provider: str = os.getenv("AI_PROVIDER", "openai")
    ai_api_key: str = os.getenv("AI_API_KEY", "")
    ai_base_url: str = os.getenv("AI_BASE_URL", "https://api.openai.com/v1")
    ai_model: str = os.getenv("AI_MODEL", "gpt-4o-mini")
    ai_timeout_seconds: float = float(os.getenv("AI_TIMEOUT_SECONDS", "20"))
    allow_cloud_ai: bool = os.getenv("ALLOW_CLOUD_AI", "false").lower() == "true"

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def ai_enabled(self) -> bool:
        return bool(self.ai_api_key) and self.allow_cloud_ai


settings = Settings()
