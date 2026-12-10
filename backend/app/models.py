"""Persistent models. No passwords, no uploaded file bytes, no raw payloads."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def _uuid() -> str:
    return uuid.uuid4().hex


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Scan(Base):
    """One completed assessment produced by the risk engine."""

    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    public_id: Mapped[str] = mapped_column(String(32), unique=True, index=True, default=_uuid)
    category: Mapped[str] = mapped_column(String(16), index=True)
    label: Mapped[str] = mapped_column(String(300), default="")
    risk_score: Mapped[int] = mapped_column(Integer, default=0)
    severity: Mapped[str] = mapped_column(String(10), default="LOW", index=True)
    threat_category: Mapped[str] = mapped_column(String(80), default="No strong signal")
    summary: Mapped[str] = mapped_column(Text, default="")
    indicators: Mapped[list] = mapped_column(JSON, default=list)
    evidence: Mapped[list] = mapped_column(JSON, default=list)
    recommendations: Mapped[list] = mapped_column(JSON, default=list)
    methodology: Mapped[list] = mapped_column(JSON, default=list)
    highlights: Mapped[list] = mapped_column(JSON, default=list)
    meta: Mapped[dict] = mapped_column(JSON, default=dict)
    confidence: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, index=True
    )

    def as_dict(self, *, include_evidence: bool = True) -> dict:
        data = {
            "id": self.public_id,
            "category": self.category,
            "label": self.label,
            "risk_score": self.risk_score,
            "severity": self.severity,
            "threat_category": self.threat_category,
            "summary": self.summary,
            "indicators": self.indicators or [],
            "recommendations": self.recommendations or [],
            "methodology": self.methodology or [],
            "highlights": self.highlights or [],
            "meta": self.meta or {},
            "confidence": self.confidence,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_evidence:
            data["evidence"] = self.evidence or []
        return data


class PostureItem(Base):
    """Personal Security Posture checklist state."""

    __tablename__ = "posture_items"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )
