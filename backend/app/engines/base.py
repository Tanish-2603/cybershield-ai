"""Unified Cyber Risk Intelligence Engine.

Every module feeds typed signals into one explainable scorer. Signals are
grouped and each group is capped, so one theme cannot be counted twice and a
single noisy rule cannot dominate a verdict.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

GROUP_CAPS: dict[str, int] = {
    "transport": 20,
    "domain": 34,
    "obfuscation": 24,
    "structure": 18,
    "content": 26,
    "execution": 36,
    "link": 22,
    "pressure": 26,
    "financial": 24,
    "identity": 28,
    "hygiene": 16,
}

THREAT_BY_GROUP = {
    "domain": "Domain impersonation and lookalike infrastructure",
    "transport": "Unencrypted or downgraded transport",
    "obfuscation": "URL obfuscation and redirection abuse",
    "structure": "Unusual URL structure",
    "link": "Suspicious or masked links",
    "pressure": "Social engineering / urgency manipulation",
    "financial": "Financial fraud request",
    "identity": "Credential harvesting / impersonation",
    "content": "Unsafe content or payload delivery",
    "execution": "Executable payload detection",
    "hygiene": "Weak security hygiene",
}

SEVERITY_BANDS = (
    (25, "LOW"),
    (50, "MEDIUM"),
    (75, "HIGH"),
    (101, "CRITICAL"),
)


def severity_for(score: int) -> str:
    for ceiling, name in SEVERITY_BANDS:
        if score < ceiling:
            return name
    return "CRITICAL"


@dataclass
class Signal:
    id: str
    label: str
    group: str
    weight: int
    detail: str


@dataclass
class AssessmentInput:
    """Raw outcome of a detector before unified scoring."""

    category: str
    label: str
    signals: list[Signal] = field(default_factory=list)
    summary_clean: str = ""
    recommendations: list[str] = field(default_factory=list)
    methodology: list[str] = field(default_factory=list)
    highlights: list[dict] = field(default_factory=list)
    meta: dict = field(default_factory=dict)
    confidence_base: int = 60


@dataclass
class Assessment:
    category: str
    label: str
    risk_score: int
    severity: str
    threat_category: str
    summary: str
    confidence: int
    indicators: list[dict]
    evidence: list[dict]
    recommendations: list[str]
    methodology: list[str]
    highlights: list[dict]
    meta: dict


def score_signals(signals: list[Signal]) -> tuple[int, list[dict], list[str]]:
    """Apply per-group caps, then a saturating curve so scores stay bounded.

    Diminishing returns keep 20 small findings from reaching 100 while one
    decisive finding (for example a credential-harvesting brand domain) still
    moves the score clearly.
    """
    used: dict[str, int] = {}
    evidence: list[dict] = []
    for signal in signals:
        cap = GROUP_CAPS.get(signal.group, 20)
        already = used.get(signal.group, 0)
        applied = max(0, min(signal.weight, cap - already))
        used[signal.group] = already + applied
        evidence.append(
            {
                "signal": signal.id,
                "label": signal.label,
                "group": signal.group,
                "weight": signal.weight,
                "applied": applied,
                "detail": signal.detail,
            }
        )

    total = sum(item["applied"] for item in evidence)
    raw = 100 * (1 - math.exp(-total / 62))
    score = int(round(raw))
    if score <= 2 and total > 0:
        score = 3
    score = max(0, min(100, score))
    groups = sorted({item["group"] for item in evidence if item["applied"] > 0})
    return score, evidence, groups


def build_assessment(data: AssessmentInput) -> Assessment:
    score, evidence, groups = score_signals(data.signals)
    severity = severity_for(score)
    applied = [e for e in evidence if e["applied"] > 0]

    if applied:
        dominant = max(
            applied,
            key=lambda e: (
                sum(x["applied"] for x in applied if x["group"] == e["group"]),
                e["applied"],
            ),
        )
        threat_category = THREAT_BY_GROUP.get(dominant["group"], "Multiple weak signals")
    else:
        threat_category = "No strong signal"

    indicators = [
        {
            "id": e["signal"],
            "label": e["label"],
            "group": e["group"],
            "weight": e["weight"],
            "applied": e["applied"],
            "detail": e["detail"],
        }
        for e in evidence
    ]

    confidence = min(
        95,
        data.confidence_base + (6 * len(groups)) - (8 if not applied else 0),
    )

    if applied:
        summary = (
            f"{len(applied)} indicator{'s' if len(applied) != 1 else ''} contributed "
            f"{sum(e['applied'] for e in applied)} weighted evidence points across "
            f"{len(groups)} group{'s' if len(groups) != 1 else ''}. "
            f"The result is {severity.lower()} risk ({score}/100)."
        )
    else:
        summary = "No weighted indicators matched. Treat this as low risk, not as proof of safety."

    methodology = list(data.methodology)
    methodology.append(
        "Unified scoring: each indicator has a weight, every theme group has a cap, "
        "and the total passes through a saturating curve (100 × (1 − e^(−evidence / 62)))."
    )
    methodology.append(
        "Groups capped in this scan: "
        + ", ".join(f"{g} ≤ {GROUP_CAPS.get(g, 20)}" for g in sorted({s.group for s in data.signals}))
    )
    methodology.append("Confidence reflects signal breadth only, not ground truth.")

    return Assessment(
        category=data.category,
        label=data.label,
        risk_score=score,
        severity=severity,
        threat_category=threat_category,
        summary=data.summary_clean or summary,
        confidence=confidence,
        indicators=indicators,
        evidence=evidence,
        recommendations=data.recommendations,
        methodology=methodology,
        highlights=data.highlights,
        meta=data.meta,
    )
