"""File inspection: hashing, type validation and metadata heuristics.

Uploaded bytes are held in memory for this request only. Nothing is executed,
nothing is written to disk and nothing is retained after hashing.
"""

from __future__ import annotations

import hashlib
import io
import math
import re
import zipfile

from .base import Assessment, AssessmentInput, Signal, build_assessment

ALLOWED_EXTENSIONS = {
    "pdf", "png", "jpg", "jpeg", "gif", "webp", "txt", "csv", "json", "md",
    "docx", "xlsx", "pptx", "zip", "log",
}

BLOCKED_EXTENSIONS = {
    "exe", "scr", "msi", "bat", "cmd", "com", "pif", "vbs", "vbe", "js", "jse",
    "wsf", "wsh", "ps1", "hta", "cpl", "reg", "dll", "jar", "apk", "sh", "py",
}

MAGIC: list[tuple[str, bytes, str]] = [
    ("pdf", b"%PDF-", "application/pdf"),
    ("png", b"\x89PNG\r\n\x1a\n", "image/png"),
    ("jpeg", b"\xff\xd8\xff", "image/jpeg"),
    ("gif", b"GIF87a", "image/gif"),
    ("gif", b"GIF89a", "image/gif"),
    ("zip", b"PK\x03\x04", "application/zip"),
    ("rar", b"Rar!\x1a\x07", "application/vnd.rar"),
    ("7z", b"7z\xbc\xaf\x27\x1c", "application/x-7z-compressed"),
    ("elf", b"\x7fELF", "application/x-executable"),
    ("macho", b"\xcf\xfa\xed\xfe", "application/x-mach-binary"),
]

TEXTUAL = {"txt", "csv", "json", "md", "log"}
EICAR = b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def entropy(data: bytes) -> float:
    if not data:
        return 0.0
    counts = [0] * 256
    for byte in data[:1_000_000]:
        counts[byte] += 1
    total = min(len(data), 1_000_000)
    value = 0.0
    for count in counts:
        if count:
            p = count / total
            value -= p * math.log2(p)
    return round(value, 3)


def _detect_pe(data: bytes) -> bool:
    """True when the bytes carry a DOS header and a valid PE signature."""
    if len(data) < 0x40 or data[:2] != b"MZ":
        return False
    offset = int.from_bytes(data[0x3C:0x40], "little")
    return 0 < offset <= len(data) - 4 and data[offset : offset + 4] == b"PE\0\0"


def _detect_magic(data: bytes) -> str | None:
    head = data[:16]
    for name, signature, _mime in MAGIC:
        if head.startswith(signature):
            if name == "zip" and len(data) > 30:
                return "zip"
            return name
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def _zip_report(data: bytes) -> tuple[list[str], bool, bool]:
    findings: list[str] = []
    has_macros = False
    traversal = False
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            names = archive.namelist()[:400]
            for name in names:
                lower = name.lower()
                if lower.endswith("vbaproject.bin"):
                    has_macros = True
                    findings.append("Macro project found: " + name[:80])
                if lower.endswith((".exe", ".dll", ".js", ".vbs", ".scr", ".bat", ".cmd", ".ps1")):
                    findings.append("Executable entry inside archive: " + name[:80])
                if name.startswith("/") or ".." in name.split("/"):
                    traversal = True
                    findings.append("Unsafe archive path: " + name[:80])
    except (zipfile.BadZipFile, RuntimeError, ValueError):
        findings.append("Archive header is present but the central directory is unreadable.")
    return findings or ["Archive structure inspected (no macros or executable entries found)."], has_macros, traversal


def analyze_file(filename: str, data: bytes, content_type: str | None, max_bytes: int) -> Assessment:
    safe_name = re.sub(r"[^A-Za-z0-9._ -]", "_", (filename or "unnamed").rsplit("/", 1)[-1].rsplit("\\", 1)[-1])[:120]
    lower = safe_name.lower()
    ext = lower.rsplit(".", 1)[-1] if "." in lower else ""
    size = len(data)
    digest = sha256_hex(data)
    detected = _detect_magic(data)
    if _detect_pe(data):
        detected = "pe"
    ent = entropy(data)

    signals: list[Signal] = []
    recommendations = [
        "This is a heuristic inspection, not an antivirus verdict. Use your normal scanner before opening.",
        "Open the file only if you expected it from a trusted sender.",
    ]
    notes: list[str] = []

    if ext in BLOCKED_EXTENSIONS:
        signals.append(
            Signal("blocked_extension", f"Executable extension .{ext}", "content", 34,
                   f".{ext} files can run code. The file was not executed.")
        )
        recommendations.insert(0, f"Do not open this .{ext} file. Delete it unless you fully trust the source.")
    elif ext not in ALLOWED_EXTENSIONS:
        signals.append(
            Signal("unlisted_extension", f"Uncommon extension .{ext or 'none'}", "hygiene", 8,
                   "The extension is outside the demo allowlist, so inspection is limited.")
        )

    if ext in {"docx", "xlsx", "pptx", "zip"} and detected and detected != "zip":
        signals.append(
            Signal("signature_mismatch", "File signature does not match the extension", "content", 26,
                   f"A .{ext} file should be a ZIP container, but the header looks like {detected}.")
        )

    expected = {
        "pdf": "pdf", "png": "png", "jpg": "jpeg", "jpeg": "jpeg", "gif": "gif",
        "webp": "webp", "docx": "zip", "xlsx": "zip", "pptx": "zip", "zip": "zip",
    }.get(ext)
    if expected and detected and detected != expected and ext not in {"docx", "xlsx", "pptx", "zip"}:
        signals.append(
            Signal("type_mismatch", "Content type mismatch", "content", 24,
                   f"The extension claims {ext.upper()}, but the magic bytes show {detected.upper()}.")
        )
        recommendations.insert(0, "Rename nothing and do not open this file. It is disguised.")

    declared = (content_type or "").split(";")[0].strip().lower()
    declared_family = {
        "application/pdf": "pdf",
        "image/png": "png",
        "image/jpeg": "jpeg",
        "image/gif": "gif",
        "image/webp": "webp",
        "application/zip": "zip",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "zip",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "zip",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation": "zip",
    }
    expected_from_mime = declared_family.get(declared)
    if expected_from_mime and detected and expected_from_mime != detected and detected not in {"zip"}:
        signals.append(
            Signal("mime_mismatch", "Declared MIME type does not match content", "hygiene", 8,
                   f"The browser declared '{declared}', but the bytes look like {detected.upper()}.")
        )

    if detected in {"elf", "macho", "pe"}:
        pretty = {"elf": "ELF", "macho": "Mach-O", "pe": "Windows PE"}[detected]
        signals.append(
            Signal("native_binary", f"Native executable content ({pretty})", "execution", 32,
                   "The file contains a compiled executable header regardless of its name.")
        )

    double_ext = re.match(r".+\.(pdf|docx?|xlsx?|jpe?g|png|txt|zip)\.(exe|scr|js|bat|cmd|vbs|apk|msi|jar)$", lower)
    if double_ext:
        signals.append(
            Signal("double_extension", "Double extension disguise", "content", 28,
                   f"The name '{safe_name[-30:]}' hides an executable extension behind a document one.")
        )

    if lower.count(".") >= 3:
        signals.append(
            Signal("many_dots", "Multiple dots in the filename", "structure", 6,
                   "Several extensions are a common way to bypass extension filters.")
        )

    if b"X5O!P%@AP[4" in data[:200] and EICAR in data:
        signals.append(
            Signal("eicar_test", "EICAR antivirus test signature", "content", 30,
                   "This is the standard harmless antivirus test string, often used in demos. It is not live malware.")
        )

    zip_findings: list[str] = []
    if detected == "zip" and size > 0:
        zip_findings, macros, traversal = _zip_report(data)
        if macros:
            signals.append(
                Signal("macros", "VBA macro project inside the container", "content", 26,
                       "Macros can download and run code when the document is opened with macros enabled.")
            )
            recommendations.insert(0, "Open with macros disabled, or ask your security team to inspect it.")
        if traversal:
            signals.append(
                Signal("zip_traversal", "Unsafe path in archive entries", "content", 22,
                       "'../' entries can overwrite files outside the extraction folder.")
            )

    if not ext and data:
        signals.append(
            Signal("no_extension", "File has no extension", "hygiene", 8,
                   "Without an extension the operating system must guess how to open the file.")
        )

    if size == 0:
        signals.append(
            Signal("empty_file", "Empty file", "hygiene", 4, "A zero-byte file may be a broken download.")
        )
    if size > max_bytes:
        signals.append(
            Signal("oversize", "Larger than the inspection limit", "hygiene", 6,
                   f"The file is {size} bytes, above the configured inspection limit of {max_bytes} bytes.")
        )
    if ent > 7.9 and size > 2048 and (detected is None or detected == "zip"):
        signals.append(
            Signal("high_entropy", "Very high entropy (possibly packed or encrypted)", "content", 10,
                   f"Shannon entropy is {ent} bits/byte. Packed payloads often look like this, but so do compressed files.")
        )
    if ext in TEXTUAL and data and b"\x00" in data[:2048]:
        signals.append(
            Signal("binary_in_text", "Binary data inside a text file", "content", 14,
                   "A text extension contains NUL bytes, so it is probably disguised.")
        )

    if ", " in safe_name:
        notes.append("Commas or separators in the name are cosmetic but can confuse upload filters.")
    notes.append("No file content is stored or executed. Only the hash and metadata were kept.")

    meta = {
        "filename": safe_name,
        "extension": ext,
        "size_bytes": size,
        "human_size": _human_size(size),
        "sha256": digest,
        "declared_content_type": (content_type or "unknown")[:100],
        "detected_type": detected or "unknown / plain text",
        "entropy": ent,
        "zip_findings": zip_findings,
        "detection_type": "heuristic",
        "executed": False,
        "stored": False,
    }

    data_in = AssessmentInput(
        category="file",
        label=safe_name,
        signals=signals,
        recommendations=list(dict.fromkeys(recommendations)),
        methodology=[
            "The upload is validated by size and extension, hashed with SHA-256 in memory, then inspected.",
            "Magic-byte detection, entropy, double extensions and ZIP container entries are checked.",
            "Findings are heuristic warnings, not confirmed malware. No antivirus signature database was used.",
        ],
        confidence_base=58,
        meta=meta,
    )
    assessment = build_assessment(data_in)
    assessment.meta["notes"] = notes
    return assessment


def _human_size(size: int) -> str:
    value = float(size)
    for unit in ("B", "KB", "MB", "GB"):
        if value < 1024 or unit == "GB":
            return f"{value:.1f} {unit}" if unit != "B" else f"{int(value)} B"
        value /= 1024
    return f"{size} B"
