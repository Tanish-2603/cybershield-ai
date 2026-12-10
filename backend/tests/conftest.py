"""Test configuration: isolated SQLite file and an app client."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

_TMP_DIR = Path(tempfile.mkdtemp(prefix="cybershield-tests-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_TMP_DIR / 'test.db').as_posix()}"
os.environ["CORS_ORIGINS"] = "http://127.0.0.1:5173"
os.environ["AI_API_KEY"] = ""
os.environ["ALLOW_CLOUD_AI"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def _clean_scans(client):
    client.delete("/api/scans")
    yield
