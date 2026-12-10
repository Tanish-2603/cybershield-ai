"""Dashboard analytics built from stored scans, never hardcoded."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Scan

router = APIRouter(prefix="/api", tags=["dashboard"])

SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
CATEGORIES = ["url", "message", "file"]


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    scans = db.scalars(select(Scan).order_by(desc(Scan.created_at)).limit(500)).all()
    total = len(scans)

    severity_counts = Counter(s.severity for s in scans)
    category_counts = Counter(s.category for s in scans)
    threat_counts = Counter(s.threat_category for s in scans if s.risk_score >= 25)

    high_risk = sum(1 for s in scans if s.severity in {"HIGH", "CRITICAL"})
    threats = sum(1 for s in scans if s.risk_score >= 50)
    avg_score = round(sum(s.risk_score for s in scans) / total) if total else 0

    today = datetime.now(timezone.utc)
    timeline = []
    for offset in range(6, -1, -1):
        day = (today - timedelta(days=offset)).date()
        day_scans = [s for s in scans if s.created_at and s.created_at.date() == day]
        timeline.append(
            {
                "date": day.isoformat(),
                "label": day.strftime("%a"),
                "scans": len(day_scans),
                "threats": sum(1 for s in day_scans if s.risk_score >= 50),
            }
        )

    rec_counter: Counter[str] = Counter()
    for scan in scans[:60]:
        for rec in (scan.recommendations or [])[:4]:
            rec_counter[rec] += 1

    return {
        "total_scans": total,
        "threats_detected": threats,
        "high_risk": high_risk,
        "average_score": avg_score,
        "severity_distribution": [{"name": sev, "value": severity_counts.get(sev, 0)} for sev in SEVERITIES],
        "category_distribution": [
            {"name": cat, "value": category_counts.get(cat, 0)} for cat in CATEGORIES
        ],
        "top_threats": [{"name": name, "count": count} for name, count in threat_counts.most_common(5)],
        "recent_scans": [s.as_dict(include_evidence=False) for s in scans[:8]],
        "timeline": timeline,
        "recommendations": [{"text": text, "count": count} for text, count in rec_counter.most_common(6)],
        "generated_at": today.isoformat(),
    }
