"""Shared helpers for saving assessments and building posture guidance."""

from __future__ import annotations

from sqlalchemy.orm import Session

from .engines.base import Assessment
from .models import Scan


def save_scan(db: Session, assessment: Assessment) -> Scan:
    scan = Scan(
        category=assessment.category,
        label=assessment.label[:300],
        risk_score=assessment.risk_score,
        severity=assessment.severity,
        threat_category=assessment.threat_category,
        summary=assessment.summary,
        indicators=assessment.indicators,
        evidence=assessment.evidence,
        recommendations=assessment.recommendations,
        methodology=assessment.methodology,
        highlights=assessment.highlights[:60],
        meta=assessment.meta,
        confidence=assessment.confidence,
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan
