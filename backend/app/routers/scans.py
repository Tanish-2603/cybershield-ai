"""Scan endpoints. All analysis happens server-side and never touches the network."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..engines.file_engine import ALLOWED_EXTENSIONS, BLOCKED_EXTENSIONS, analyze_file
from ..engines.message_engine import analyze_message
from ..engines.url_engine import analyze_url
from ..models import Scan
from ..schemas import AssessmentOut, MessageScanRequest, UrlScanRequest
from ..security import sanitize_text
from ..store import save_scan

router = APIRouter(prefix="/api", tags=["scans"])


def _as_out(scan: Scan) -> dict:
    data = scan.as_dict()
    return data


@router.post("/scan/url", response_model=AssessmentOut)
def scan_url(payload: UrlScanRequest, db: Session = Depends(get_db)):
    assessment = analyze_url(payload.url)
    scan = save_scan(db, assessment)
    return _as_out(scan)


@router.post("/scan/message", response_model=AssessmentOut)
def scan_message(payload: MessageScanRequest, db: Session = Depends(get_db)):
    assessment = analyze_message(payload.message, payload.channel)
    scan = save_scan(db, assessment)
    return _as_out(scan)


@router.post("/scan/file", response_model=AssessmentOut)
async def scan_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    filename = file.filename or "unnamed"
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""

    if ext in BLOCKED_EXTENSIONS:
        raise HTTPException(
            status_code=415,
            detail=f".{ext} files are blocked. Nothing was executed or stored. Rename and resubmit only if this is a false alarm for a harmless demo file.",
        )
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=415,
            detail=f".{ext} is outside the demo allowlist. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
        )

    data = await file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail=f"File is larger than {settings.max_upload_mb} MB.")

    try:
        assessment = analyze_file(filename, data, file.content_type, settings.max_upload_bytes)
    finally:
        del data
        await file.close()

    scan = save_scan(db, assessment)
    return _as_out(scan)


@router.get("/scans")
def list_scans(
    db: Session = Depends(get_db),
    category: str | None = Query(default=None, pattern="^(url|message|file)$"),
    severity: str | None = Query(default=None, pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$"),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=200),
):
    stmt = select(Scan).order_by(desc(Scan.created_at)).limit(limit)
    if category:
        stmt = stmt.where(Scan.category == category)
    if severity:
        stmt = stmt.where(Scan.severity == severity)
    if q:
        # Parameterised ILIKE with escaped wildcards: a search term is data, never SQL.
        term = sanitize_text(q, limit=120)
        term = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        if term:
            stmt = stmt.where(Scan.label.ilike(f"%{term}%", escape="\\"))
    scans = db.scalars(stmt).all()
    return {"items": [s.as_dict(include_evidence=False) for s in scans], "count": len(scans)}


@router.get("/scans/{public_id}")
def get_scan(public_id: str, db: Session = Depends(get_db)):
    if not public_id.isalnum() or len(public_id) > 40:
        raise HTTPException(status_code=400, detail="Invalid scan id.")
    scan = db.scalar(select(Scan).where(Scan.public_id == public_id))
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return scan.as_dict()


@router.delete("/scans")
def clear_scans(db: Session = Depends(get_db)):
    db.execute(delete(Scan))
    db.commit()
    return {"status": "cleared", "message": "All scan history deleted."}
