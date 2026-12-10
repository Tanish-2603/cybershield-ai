"""Email, SMS and chat message analysis with phrase highlighting."""

from __future__ import annotations

import re

from ..security import sanitize_text
from .base import Assessment, AssessmentInput, Signal, build_assessment
from .url_engine import SHORTENERS

PATTERNS: dict[str, dict] = {
    "urgency": {
        "group": "pressure",
        "weight": 16,
        "label": "Urgency manipulation",
        "detail": "The message pushes you to act fast so you skip checks.",
        "phrases": [
            "urgent", "immediately", "act now", "within 24 hours", "within 48 hours",
            "final notice", "expires today", "last chance", "right away", "asap",
            "time is running out", "verify now", "action required", "respond today",
        ],
    },
    "threat": {
        "group": "pressure",
        "weight": 18,
        "label": "Threat of loss or account closure",
        "detail": "Threats of suspension or legal action create fear and pressure.",
        "phrases": [
            "account will be suspended", "suspended", "terminated", "deactivated",
            "locked", "legal action", "unauthorized login", "unusual activity",
            "permanently closed", "immediate termination", "law enforcement",
            "avoid suspension", "failure to comply",
        ],
    },
    "credentials": {
        "group": "identity",
        "weight": 24,
        "label": "Credential request",
        "detail": "Requests for passwords, codes or identity data are a harvesting pattern.",
        "phrases": [
            "password", "username", "otp", "one-time code", "one time password", "pin",
            "cvv", "card number", "social security", "ssn", "seed phrase", "recovery code",
            "verify your identity", "confirm your account", "login credentials",
            "update your payment", "re-enter your", "security code",
        ],
    },
    "financial": {
        "group": "financial",
        "weight": 22,
        "label": "Financial request",
        "detail": "Requests for payment or transfers are the core of many scams.",
        "phrases": [
            "wire transfer", "gift card", "bitcoin", "crypto", "bank account",
            "routing number", "payment", "invoice", "refund", "processing fee",
            "western union", "money transfer", "pay now", "outstanding balance",
            "billing information", "claim your refund", "small fee",
        ],
    },
    "impersonation": {
        "group": "identity",
        "weight": 20,
        "label": "Authority impersonation",
        "detail": "The sender claims to be a trusted brand, bank, government or colleague.",
        "phrases": [
            "microsoft support", "apple support", "amazon security", "it department",
            "it helpdesk", "payroll department", "hr team", "ceo", "bank security",
            "customer support team", "irs", "hmrc", "customs", "delivery team",
            "account team", "security team", "administrator",
        ],
    },
    "reward": {
        "group": "pressure",
        "weight": 14,
        "label": "Too-good-to-be-true reward",
        "detail": "Prizes and giveaways are used to attract clicks.",
        "phrases": [
            "you have won", "congratulations", "you are selected", "lottery", "prize",
            "free gift", "gift card worth", "claim your reward", "exclusive offer",
            "cash prize", "winner",
        ],
    },
    "secrecy": {
        "group": "pressure",
        "weight": 16,
        "label": "Request for secrecy",
        "detail": "Asking you to keep quiet blocks normal verification with colleagues or family.",
        "phrases": [
            "do not tell", "keep this confidential", "between us", "do not contact",
            "do not discuss", "don't tell anyone", "confidential matter",
        ],
    },
    "callback": {
        "group": "financial",
        "weight": 10,
        "label": "Callback to an unknown number",
        "detail": "A callback can route you to a fake support agent.",
        "phrases": ["call this number", "call us back", "contact this number", "phone us immediately"],
    },
    "generic_greeting": {
        "group": "identity",
        "weight": 8,
        "label": "Generic greeting",
        "detail": "Real providers usually know your name. 'Dear customer' is a bulk-phishing sign.",
        "phrases": ["dear customer", "dear user", "dear valued customer", "dear account holder", "dear member"],
    },
    "attachment": {
        "group": "content",
        "weight": 16,
        "label": "Dangerous attachment type",
        "detail": "Executable or macro-capable attachments are a common malware path.",
        "phrases": [".exe", ".scr", ".bat", ".cmd", ".js", ".vbs", ".hta", ".iso", ".img", ".jar", ".msi", ".apk"],
    },
}

URL_RE = re.compile(r"(?:https?://|www\.)[^\s<>\"')]+", re.IGNORECASE)
SHORTENER_HOSTS = SHORTENERS


def _find_links(text: str) -> list[str]:
    links = []
    for match in URL_RE.finditer(text):
        link = match.group(0).rstrip(".,;:!?)]}")
        if link.lower().startswith("www."):
            link = "http://" + link
        links.append(link)
    return links[:20]


def analyze_message(text: str, channel: str = "email") -> Assessment:
    cleaned = sanitize_text(text, limit=8000)
    lowered = cleaned.lower()
    signals: list[Signal] = []
    highlights: list[dict] = []
    recommendations: list[str] = []
    matched_groups: set[str] = set()

    for key, rule in PATTERNS.items():
        hits = [p for p in rule["phrases"] if p in lowered]
        if not hits:
            continue
        for phrase in hits[:12]:
            for match in re.finditer(re.escape(phrase), lowered):
                highlights.append(
                    {"text": cleaned[match.start():match.end()], "category": key,
                     "group": rule["group"], "start": match.start(), "end": match.end()}
                )
                break
        signals.append(
            Signal(
                key,
                rule["label"],
                rule["group"],
                rule["weight"],
                rule["detail"] + " Matched: " + ", ".join(f"“{h}”" for h in hits[:4]) + ".",
            )
        )
        matched_groups.add(rule["group"])

    links = _find_links(cleaned)
    risky_links: list[str] = []
    for link in links:
        low = link.lower()
        host = low.split("://", 1)[-1].split("/")[0]
        if any(host == s or host.endswith("." + s) for s in SHORTENER_HOSTS):
            risky_links.append(link + " (shortener)")
        elif low.startswith("http://"):
            risky_links.append(link + " (no HTTPS)")
        elif re.match(r"^https?://(\d{1,3}\.){3}\d{1,3}", low) or ".xn--" in host:
            risky_links.append(link + " (IP or Punycode host)")

    if links:
        signals.append(
            Signal("embedded_links", "Embedded links", "link", 5 if len(links) == 1 else 9,
                   f"The message contains {len(links)} link(s); the text shown can differ from the destination.")
        )
    if risky_links:
        signals.append(
            Signal("risky_links", "Risky link destinations", "link", 18,
                   "Suspicious destinations: " + "; ".join(risky_links[:3]))
        )
        recommendations.append("Do not click the links. Type the official address yourself.")

    letters = [c for c in cleaned if c.isalpha()]
    caps_ratio = (sum(1 for c in letters if c.isupper()) / len(letters)) if letters else 0
    if len(letters) > 40 and caps_ratio > 0.5:
        signals.append(
            Signal("shouting", "Heavy use of capital letters", "hygiene", 7,
                   f"{round(caps_ratio * 100)}% of letters are uppercase, a pressure tactic.")
        )
    if cleaned.count("!") >= 3:
        signals.append(
            Signal("exclamations", "Repeated exclamation marks", "hygiene", 5,
                   f"{cleaned.count('!')} exclamation marks add artificial urgency.")
        )

    if re.search(r"\b(dear|hello)\s+(customer|user|sir/madam|account holder)\b", lowered):
        recommendations.append("Check the sender's full address, not only the display name.")

    if not recommendations:
        recommendations = [
            "Verify the sender through a channel you already trust.",
            "Do not share codes, passwords or payment details.",
        ]
    if any(s.id in {"credentials", "financial"} for s in signals):
        recommendations.insert(0, "Contact the organisation using its official app or phone number.")
    recommendations.append("Report the message as phishing and then delete it.")

    wants_reply = any(w in lowered for w in ["reply", "respond", "confirm by return"])
    if wants_reply:
        recommendations.append("Do not reply. A reply confirms that your address is active.")

    channel_label = {"email": "Email", "sms": "SMS", "chat": "Chat message", "other": "Message"}.get(channel, "Message")
    meta = {
        "channel": channel,
        "characters": len(cleaned),
        "links_found": links[:10],
        "risky_links": risky_links[:5],
        "highlight_count": len(highlights),
        "caps_ratio": round(caps_ratio, 3),
        "matched_groups": sorted(matched_groups),
    }

    data = AssessmentInput(
        category="message",
        label=f"{channel_label} · {len(cleaned)} chars · {len(links)} link(s)",
        signals=signals,
        recommendations=list(dict.fromkeys(recommendations)),
        methodology=[
            "Rule-based linguistic analysis over normalised text; HTML is stripped first.",
            "Phrases map to five evidence groups (pressure, identity, financial, link, hygiene) "
            "and each group is capped once.",
            "The message is stored as a label and indicators only, never as full raw text.",
        ],
        highlights=highlights[:60],
        confidence_base=64,
        meta=meta,
    )
    assessment = build_assessment(data)
    return assessment
