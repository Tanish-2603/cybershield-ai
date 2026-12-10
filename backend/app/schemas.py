"""Pydantic request/response models with strict input limits."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

Category = Literal["url", "message", "file"]
Severity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class UrlScanRequest(BaseModel):
    url: str = Field(min_length=4, max_length=2048)

    @field_validator("url")
    @classmethod
    def no_control_chars(cls, value: str) -> str:
        value = value.strip()
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in value):
            raise ValueError("URL contains control characters")
        return value


class MessageScanRequest(BaseModel):
    message: str = Field(min_length=5, max_length=8000)
    channel: Literal["email", "sms", "chat", "other"] = "email"

    @field_validator("message")
    @classmethod
    def clean(cls, value: str) -> str:
        return value.replace("\x00", "").strip()


class IndicatorOut(BaseModel):
    id: str
    label: str
    group: str
    weight: int
    applied: int = 0
    detail: str = ""


class AssessmentOut(BaseModel):
    id: str | None = None
    category: Category
    label: str
    risk_score: int = Field(ge=0, le=100)
    severity: Severity
    threat_category: str
    summary: str
    confidence: int = Field(ge=0, le=100)
    indicators: list[IndicatorOut]
    evidence: list[dict] = []
    recommendations: list[str]
    methodology: list[str]
    highlights: list[dict] = []
    meta: dict = {}
    created_at: str | None = None


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=12)


class ChatResponse(BaseModel):
    reply: str
    engine: Literal["cloud-ai", "local-knowledge-base"]
    sources: list[str] = []
    notice: str = ""


class PostureToggle(BaseModel):
    completed: bool


class ErrorOut(BaseModel):
    detail: str
    code: str = "error"
