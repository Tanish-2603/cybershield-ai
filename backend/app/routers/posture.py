"""Personal Security Posture: persistent checklist with personalised focus."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import PostureItem
from ..schemas import PostureToggle

router = APIRouter(prefix="/api", tags=["posture"])

ITEMS = [
    {
        "key": "enable-2fa",
        "title": "Turn on two-factor authentication",
        "description": "Protect email, banking and social accounts with an app or a passkey.",
        "category": "identity",
        "effort": "10 min",
    },
    {
        "key": "password-manager",
        "title": "Use a password manager",
        "description": "Generate a unique password for every important account.",
        "category": "credentials",
        "effort": "20 min",
    },
    {
        "key": "phishing-check",
        "title": "Scan your last 3 suspicious messages",
        "description": "Run messages through the Phishing Detector before you react.",
        "category": "awareness",
        "effort": "5 min",
    },
    {
        "key": "update-devices",
        "title": "Install pending security updates",
        "description": "Update the browser, operating system and phone this week.",
        "category": "hygiene",
        "effort": "30 min",
    },
    {
        "key": "review-app-access",
        "title": "Review third-party app access",
        "description": "Remove apps and browser extensions you no longer use.",
        "category": "privacy",
        "effort": "15 min",
    },
    {
        "key": "backup-check",
        "title": "Confirm one clean backup",
        "description": "Keep an offline or cloud backup that you have restored once.",
        "category": "resilience",
        "effort": "20 min",
    },
]


@router.get("/posture")
def get_posture(db: Session = Depends(get_db)):
    stored = {item.key: item for item in db.scalars(select(PostureItem)).all()}
    items = []
    for base in ITEMS:
        record = stored.get(base["key"])
        items.append({**base, "completed": bool(record and record.completed)})

    done = sum(1 for item in items if item["completed"])
    percent = round(100 * done / len(items)) if items else 0
    next_item = next((item for item in items if not item["completed"]), None)
    return {
        "items": items,
        "completed": done,
        "total": len(items),
        "percent": percent,
        "next_focus": next_item,
        "guidance": _guidance(percent),
    }


@router.put("/posture/{key}")
def toggle_posture(key: str, payload: PostureToggle, db: Session = Depends(get_db)):
    if key not in {item["key"] for item in ITEMS}:
        raise HTTPException(status_code=404, detail="Unknown posture item.")
    record = db.get(PostureItem, key)
    if record is None:
        record = PostureItem(key=key, completed=payload.completed)
        db.add(record)
    else:
        record.completed = payload.completed
    db.commit()
    return get_posture(db)


def _guidance(percent: int) -> str:
    if percent == 0:
        return "Start with two-factor authentication on your email account. It blocks most account takeovers."
    if percent < 40:
        return "Good start. Add a password manager so every account can have a unique password."
    if percent < 70:
        return "Solid baseline. Review third-party app access and confirm that one backup can be restored."
    if percent < 100:
        return "Strong posture. Finish the checklist, then repeat the review every three months."
    return "All baseline controls are complete. Keep watching for new phishing patterns and re-check after any breach news."
