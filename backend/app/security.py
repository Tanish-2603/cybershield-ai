"""Application security controls: rate limiting, headers and sanitisation."""

from __future__ import annotations

import re
import threading
import time
from collections import defaultdict, deque

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from .config import settings

_CONTROL = re.compile(r"[\x00-\x1f\x7f]")
_HTML_TAG = re.compile(r"<[^>]{0,4000}>")


def sanitize_text(value: str, *, limit: int = 4000) -> str:
    """Remove control characters and HTML tags. Output is always plain text."""
    cleaned = _CONTROL.sub(" ", value)
    cleaned = _HTML_TAG.sub(" ", cleaned)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned).strip()
    return cleaned[:limit]


def redact_url_for_label(url: str) -> str:
    """Keep host and path shape, drop query values that may contain tokens."""
    from urllib.parse import urlsplit

    try:
        parts = urlsplit(url if "://" in url else f"https://{url}")
    except ValueError:
        return url[:120]
    host = (parts.hostname or "").strip()
    path = parts.path if parts.path and parts.path != "/" else ""
    label = f"{parts.scheme}://{host}{path}"
    if parts.query:
        label += "?…"
    return label[:300]


class RateLimiter:
    """In-memory sliding window limiter, keyed by client IP and bucket."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window: float = 60.0) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window
        with self._lock:
            queue = self._hits[key]
            while queue and queue[0] < cutoff:
                queue.popleft()
            if len(queue) >= limit:
                retry = max(1, int(window - (now - queue[0])) + 1)
                return False, retry
            queue.append(now)
            if len(self._hits) > 4096:  # bound memory from spoofed clients
                for k in list(self._hits)[:1024]:
                    if not self._hits[k]:
                        del self._hits[k]
            return True, 0


limiter = RateLimiter()

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        client = request.client.host if request.client else "unknown"
        if request.url.path.startswith("/api/"):
            is_write = request.method not in SAFE_METHODS
            bucket = "write" if is_write else "read"
            limit = settings.rate_limit_write if is_write else settings.rate_limit_read
            allowed, retry = limiter.check(f"{client}:{bucket}", limit)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. Please wait a moment.", "code": "rate_limited"},
                    headers={"Retry-After": str(retry)},
                )

        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        if request.url.path.startswith("/api/"):
            response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
            response.headers["Cache-Control"] = "no-store"
        return response
