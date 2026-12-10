"""Application factory with strict CORS and safe error handling."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import settings
from .db import init_db
from .routers import assistant, dashboard, passport, posture, scans
from .schemas import ErrorOut
from .security import SecurityMiddleware

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("cybershield")

@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    logger.info("CyberShield AI started. Cloud AI enabled: %s", settings.ai_enabled)
    yield


app = FastAPI(
    title="CyberShield AI API",
    version=settings.version,
    description=(
        "Explainable cybersecurity analysis for URLs, messages and files. "
        "No URL is fetched, no file is executed, no password is received."
    ),
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
    max_age=600,
)
app.add_middleware(SecurityMiddleware)


@app.exception_handler(RequestValidationError)
async def validation_handler(_request: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {"msg": "Invalid input"}
    field = ".".join(str(part) for part in first.get("loc", [])[1:]) or "input"
    return JSONResponse(
        status_code=422,
        content=ErrorOut(detail=f"Invalid {field}: {first.get('msg', 'check the value')}", code="validation_error").model_dump(),
    )


@app.exception_handler(StarletteHTTPException)
async def http_handler(_request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorOut(detail=str(exc.detail), code="http_error").model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled error: %s", exc.__class__.__name__)
    return JSONResponse(
        status_code=500,
        content=ErrorOut(detail="The analysis could not be completed. Please try again.", code="internal_error").model_dump(),
    )


app.include_router(scans.router)
app.include_router(dashboard.router)
app.include_router(posture.router)
app.include_router(passport.router)
app.include_router(assistant.router)


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok", "service": settings.app_name, "version": settings.version}


@app.get("/api/config", tags=["system"])
def config():
    return {
        "app_name": settings.app_name,
        "version": settings.version,
        "ai": {
            "cloud_enabled": settings.ai_enabled,
            "provider": settings.ai_provider if settings.ai_enabled else "local-knowledge-base",
            "model": settings.ai_model if settings.ai_enabled else None,
            "fallback": "local-knowledge-base",
        },
        "limits": {
            "max_upload_mb": settings.max_upload_mb,
            "requests_per_minute_write": settings.rate_limit_write,
            "requests_per_minute_read": settings.rate_limit_read,
        },
        "privacy": {
            "urls_fetched": False,
            "files_executed": False,
            "files_stored": False,
            "passwords_received": False,
            "raw_message_stored": False,
            "conversation_stored": False,
        },
    }
