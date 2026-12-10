"""Engine unit tests: scoring behaviour and safety guarantees."""

from __future__ import annotations

import hashlib

from app.engines.base import GROUP_CAPS, Signal, score_signals, severity_for
from app.engines.file_engine import analyze_file
from app.engines.message_engine import analyze_message
from app.engines.url_engine import analyze_url

PHISHING_URL = (
    "http://paypal-account-verify.secure-login.top/session/confirm"
    "?redirect=http://192.168.4.20/collect"
)
CLEAN_URL = "https://www.microsoft.com/en-us/security"


def test_clean_url_is_low_risk_and_never_visited():
    result = analyze_url(CLEAN_URL)
    assert result.risk_score < 25
    assert result.severity == "LOW"
    assert result.meta["visited"] is False
    assert result.meta["network_lookup"] == "disabled by design"


def test_phishing_url_is_high_or_critical():
    result = analyze_url(PHISHING_URL)
    assert result.risk_score >= 50
    assert result.severity in {"HIGH", "CRITICAL"}
    ids = {item["id"] for item in result.indicators}
    assert "brand_paypal" in ids
    assert "no_https" in ids
    assert "open_redirect" in ids
    assert result.meta["host"] == "paypal-account-verify.secure-login.top"


def test_bare_domain_is_normalised_to_https():
    result = analyze_url("example.com")
    assert result.label.startswith("https://example.com")
    assert result.risk_score == 0
    assert result.severity == "LOW"


def test_url_score_bounded_and_group_capped():
    noisy = [Signal(f"s{i}", "dup", "domain", 30, "test") for i in range(20)]
    score, evidence, _groups = score_signals(noisy)
    assert 0 <= score <= 100
    assert sum(item["applied"] for item in evidence) <= GROUP_CAPS["domain"]


def test_severity_bands():
    assert severity_for(0) == "LOW"
    assert severity_for(24) == "LOW"
    assert severity_for(25) == "MEDIUM"
    assert severity_for(50) == "HIGH"
    assert severity_for(75) == "CRITICAL"


def test_invalid_url_is_flagged_without_network():
    result = analyze_url("not a valid url with spaces")
    assert result.risk_score > 0
    assert result.meta["visited"] is False


def test_message_phishing_is_critical_with_highlights():
    text = (
        "Dear customer, URGENT: your account will be suspended within 24 hours. "
        "Verify your password and the one-time code at http://secure-bank-verify.top/login. "
        "Pay now by gift card. Do not tell anyone."
    )
    result = analyze_message(text, "email")
    assert result.risk_score >= 75
    assert result.severity == "CRITICAL"
    assert len(result.highlights) > 3
    assert any(item["group"] == "pressure" for item in result.indicators)


def test_benign_message_scores_low():
    result = analyze_message(
        "Hi Sam, the design review moved to Thursday at 10:00. I added the mockups to the shared folder.",
        "chat",
    )
    assert result.risk_score < 25
    assert result.severity == "LOW"


def test_message_stores_no_raw_text():
    secret = "My secret password is hunter2 and code is 123456"
    result = analyze_message(secret, "email")
    blob = str(result.meta) + str(result.summary) + str(result.indicators)
    assert "hunter2" not in blob


def test_file_hash_and_metadata():
    data = b"CyberShield demo file\n"
    result = analyze_file("demo.txt", data, "text/plain", 5 * 1024 * 1024)
    assert result.meta["sha256"] == hashlib.sha256(data).hexdigest()
    assert result.meta["detection_type"] == "heuristic"
    assert result.meta["executed"] is False
    assert result.meta["stored"] is False


def test_disguised_pdf_is_flagged():
    elf = b"\x7fELF" + b"\x00" * 400
    result = analyze_file("invoice.pdf", elf, "application/pdf", 5 * 1024 * 1024)
    ids = {item["id"] for item in result.indicators}
    assert "type_mismatch" in ids or "native_binary" in ids
    assert "mime_mismatch" in ids
    assert result.risk_score >= 50


def test_disguised_windows_executable_is_flagged():
    pe = bytearray(200)
    pe[0:2] = b"MZ"
    pe[0x3C:0x40] = (0x40).to_bytes(4, "little")
    pe[0x40:0x44] = b"PE\0\0"
    result = analyze_file("invoice.pdf", bytes(pe), "application/pdf", 5 * 1024 * 1024)
    ids = {item["id"] for item in result.indicators}
    assert "native_binary" in ids
    assert result.severity in {"HIGH", "CRITICAL"}


def test_double_extension_is_flagged():
    result = analyze_file("invoice.pdf.exe", b"demo", "application/x-msdownload", 5 * 1024 * 1024)
    ids = {item["id"] for item in result.indicators}
    assert "blocked_extension" in ids or "double_extension" in ids


def test_eicar_string_is_labelled_as_test_signature():
    eicar = (
        b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    )
    result = analyze_file("eicar.txt", eicar, "text/plain", 5 * 1024 * 1024)
    detail = " ".join(item["detail"] for item in result.indicators)
    assert "test" in detail.lower()
