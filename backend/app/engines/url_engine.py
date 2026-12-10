"""URL risk analysis. Pure string inspection: the URL is never fetched."""

from __future__ import annotations

import ipaddress
import re
from urllib.parse import parse_qs, urlsplit

from ..security import redact_url_for_label
from .base import Assessment, AssessmentInput, Signal, build_assessment

SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
    "rb.gy", "shorturl.at", "tiny.cc", "rebrand.ly", "bit.do", "adf.ly", "lnkd.in",
    "s.id", "v.gd", "short.gy", "t.ly", "clck.ru", "shorte.st", "bc.vc",
}

SUSPICIOUS_TLDS = {
    "zip", "mov", "top", "xyz", "click", "country", "gq", "tk", "cf", "ml", "ga",
    "work", "loan", "rest", "buzz", "cam", "monster", "sbs", "cfd", "icu", "vip",
    "win", "bid", "quest", "lol", "autos", "cyou", "fit", "surf", "bar", "review",
}

BRANDS = {
    "paypal": {"paypal.com"},
    "microsoft": {"microsoft.com", "live.com", "office.com", "outlook.com"},
    "apple": {"apple.com", "icloud.com"},
    "google": {"google.com", "gmail.com", "youtube.com"},
    "amazon": {"amazon.com", "amazon.in", "amazon.co.uk"},
    "netflix": {"netflix.com"},
    "facebook": {"facebook.com", "fb.com"},
    "instagram": {"instagram.com"},
    "whatsapp": {"whatsapp.com"},
    "dhl": {"dhl.com"},
    "fedex": {"fedex.com"},
    "usps": {"usps.com"},
    "chase": {"chase.com"},
    "wellsfargo": {"wellsfargo.com"},
    "hsbc": {"hsbc.com"},
    "barclays": {"barclays.co.uk"},
    "coinbase": {"coinbase.com"},
    "binance": {"binance.com"},
    "metamask": {"metamask.io"},
    "steam": {"steampowered.com", "steamcommunity.com"},
    "roblox": {"roblox.com"},
    "discord": {"discord.com", "discord.gg"},
    "dropbox": {"dropbox.com"},
    "adobe": {"adobe.com"},
    "github": {"github.com"},
    "linkedin": {"linkedin.com"},
    "paytm": {"paytm.com"},
    "sbi": {"onlinesbi.sbi", "sbi.co.in"},
    "irs": {"irs.gov"},
}

MULTI_SUFFIXES = {
    "co.uk", "org.uk", "ac.uk", "gov.uk", "co.in", "net.in", "org.in", "com.au",
    "net.au", "org.au", "co.nz", "co.jp", "com.br", "com.mx", "co.za", "com.sg",
    "com.tr", "com.cn", "co.kr", "com.hk",
}

CREDENTIAL_WORDS = {
    "login", "signin", "sign-in", "verify", "verification", "secure", "account",
    "update", "password", "billing", "invoice", "wallet", "connect", "unlock",
    "recover", "support", "auth", "confirm", "validate", "session", "payment",
}

LURE_WORDS = {
    "gift", "prize", "claim", "winner", "bonus", "refund", "free", "crypto",
    "airdrop", "giveaway", "reward",
}

RISKY_EXT = {
    "exe", "scr", "apk", "msi", "bat", "cmd", "jar", "vbs", "ps1", "hta", "com",
    "js", "jse", "wsf", "pif", "cpl", "reg", "dll", "iso", "img",
}

IP_RE = re.compile(r"^(\d{1,3}\.){3}\d{1,3}$")
HEX_ESCAPE = re.compile(r"%[0-9a-fA-F]{2}")


def _registrable(host: str) -> tuple[str, str]:
    """Return (registrable_domain, public_suffix) using a small suffix table."""
    labels = host.split(".")
    if len(labels) <= 2:
        return host, labels[-1] if labels else ""
    last_two = ".".join(labels[-2:])
    if last_two in MULTI_SUFFIXES:
        return ".".join(labels[-3:]), last_two
    return last_two, labels[-1]


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        return False


def _invalid_assessment(raw_url: str, reason: str) -> Assessment:
    """Reject input that is not a real URL without guessing or fetching."""
    data = AssessmentInput(
        category="url",
        label=raw_url[:120],
        signals=[Signal("invalid_url", "Invalid URL structure", "structure", 40, reason)],
        summary_clean="This input is not a usable web address. Do not open or trust it.",
        recommendations=[
            "Delete the message that contained this link.",
            "If you need the service, open it from your own bookmark or its official app.",
        ],
        methodology=["The input was parsed with a strict RFC 3986 parser; no request was made."],
        confidence_base=70,
        meta={"host": "", "scheme": "", "visited": False, "rejected": reason},
    )
    return build_assessment(data)


def analyze_url(raw_url: str) -> Assessment:
    signals: list[Signal] = []
    notes: list[str] = []
    recommendations: list[str] = [
        "Do not enter passwords, card numbers or one-time codes on this page.",
        "Open the service from your own bookmark or app instead of the link.",
        "Report the link to your IT or security team if it arrived unexpectedly.",
    ]

    candidate = raw_url.strip()
    if "://" not in candidate:
        candidate = "https://" + candidate

    try:
        parts = urlsplit(candidate)
        host = (parts.hostname or "").lower().rstrip(".")
    except ValueError:
        parts = None  # type: ignore[assignment]
        host = ""

    if not host:
        return _invalid_assessment(raw_url, "The URL has no usable host.")

    if re.search(r"[\s<>\"'`\\]", host) or not re.fullmatch(r"[a-z0-9._:\[\]-]+", host):
        return _invalid_assessment(raw_url, "The host contains spaces or characters that are not valid in a domain.")

    if "." not in host and not _is_ip(host):
        return _invalid_assessment(raw_url, "The host is not a fully qualified domain name.")

    scheme = parts.scheme.lower()
    port = parts.port

    if scheme != "https":
        signals.append(
            Signal("no_https", "No HTTPS encryption", "transport", 18,
                   f"The link uses '{scheme}'. Traffic can be read or modified in transit.")
        )
        recommendations.append("Never submit personal data over a link that is not HTTPS.")
        notes.append(f"Scheme is {scheme}.")
    else:
        notes.append("HTTPS is present (the certificate itself was not checked).")

    if parts.username or parts.password:
        signals.append(
            Signal("credentials_in_url", "Credentials embedded in URL", "obfuscation", 20,
                   "The URL contains a 'user:password@host' part, which hides the real host.")
        )

    if _is_ip(host):
        signals.append(
            Signal("ip_host", "Raw IP address host", "domain", 20,
                   "Legitimate services rarely ask users to sign in on a bare IP address.")
        )

    if host.startswith("xn--") or ".xn--" in host:
        signals.append(
            Signal("punycode", "Punycode / non-Latin lookalike domain", "obfuscation", 20,
                   "The domain uses Punycode, a common way to fake letters of a known brand.")
        )

    if host.count(".") >= 4:
        signals.append(
            Signal("many_subdomains", "Excessive subdomain depth", "domain", 12,
                   f"The host has {host.count('.') + 1} labels. Attackers pad subdomains to look official.")
        )

    reg_domain, suffix = _registrable(host)
    if suffix in SUSPICIOUS_TLDS:
        signals.append(
            Signal("suspicious_tld", f"High-abuse top-level domain .{suffix}", "domain", 12,
                   f".{suffix} is frequently used for short-lived phishing sites.")
        )

    for brand, official in BRANDS.items():
        if brand not in host:
            continue
        if reg_domain in official:
            continue
        where = "subdomain" if brand in host.split(".")[0] or brand in host.replace(reg_domain, "") else "domain"
        signals.append(
            Signal(f"brand_{brand}", f"Possible {brand.title()} impersonation", "domain", 26,
                   f"'{brand}' appears in the {where} but the registered domain is '{reg_domain}'.")
        )
        recommendations.insert(0, f"Do not sign in. Open {brand.title()} from its official app or by typing the address.")
        break

    if reg_domain in SHORTENERS or host in SHORTENERS:
        signals.append(
            Signal("shortener", "URL shortener hides the destination", "link", 16,
                   f"'{reg_domain}' shortens links, so the true destination is hidden.")
        )
        recommendations.append("Expand the short link with a trusted link preview tool before you click.")

    path_and_query = (parts.path or "") + ("?" + parts.query if parts.query else "")
    lowered = path_and_query.lower()

    if "@" in (parts.path or "") or "@" in (parts.query or ""):
        signals.append(
            Signal("at_sign", "'@' inside the path or query", "obfuscation", 10,
                   "The '@' character can make a malicious host look like part of a trusted name.")
        )

    if HEX_ESCAPE.findall(parts.path or "") or HEX_ESCAPE.findall(parts.query or ""):
        count = len(HEX_ESCAPE.findall(candidate))
        if count >= 3:
            signals.append(
                Signal("encoded_chars", "Heavily encoded characters", "obfuscation", 12,
                       f"{count} percent-encoded sequences hide the real meaning of the URL.")
            )

    credential_hits = sorted({w for w in CREDENTIAL_WORDS if w in lowered or w in host})
    if credential_hits:
        signals.append(
            Signal("credential_words", "Credential-harvesting keywords", "identity", 14,
                   "Keywords found: " + ", ".join(credential_hits[:6]) + ".")
        )

    lure_hits = sorted({w for w in LURE_WORDS if w in lowered})
    if lure_hits:
        signals.append(
            Signal("lure_words", "Reward or prize lures", "pressure", 12,
                   "Keywords found: " + ", ".join(lure_hits) + ".")
        )

    if reg_domain.count("-") >= 2:
        signals.append(
            Signal("hyphenated", "Hyphen-padded domain", "domain", 8,
                   f"'{reg_domain}' uses several hyphens, typical of lookalike domains.")
        )

    if any(ch.isdigit() for ch in reg_domain.split(".")[0]) and not _is_ip(host):
        signals.append(
            Signal("digits_in_domain", "Digits inside the domain name", "domain", 6,
                   "Numbers are often used to create variants of a real brand name.")
        )

    if len(candidate) > 110:
        signals.append(
            Signal("long_url", "Unusually long URL", "structure", 7,
                   f"The URL is {len(candidate)} characters long, which is used to hide the real host.")
        )

    if port is not None and port not in (80, 443):
        signals.append(
            Signal("odd_port", f"Non-standard port {port}", "transport", 8,
                   "Services normally use 443 for HTTPS and 80 for HTTP.")
        )

    if parts.fragment and len(parts.fragment) > 40:
        signals.append(
            Signal("fragment_payload", "Long fragment payload", "obfuscation", 5,
                   "A long '#' fragment can carry encoded payloads used by client-side attacks.")
        )

    ext = ""
    last_segment = (parts.path or "").rstrip("/").split("/")[-1].lower()
    if "." in last_segment:
        ext = last_segment.rsplit(".", 1)[-1]
    if ext in RISKY_EXT:
        signals.append(
            Signal("risky_download", f"Link points to a .{ext} file", "content", 20,
                   f"Downloading and opening .{ext} files is a common malware delivery path.")
        )
        recommendations.insert(0, f"Do not open the .{ext} file. Delete it and scan the source.")

    if re.search(r"\.(pdf|docx?|xlsx?|jpe?g|png)\.(exe|scr|js|bat|cmd|apk|vbs)$", last_segment):
        signals.append(
            Signal("double_extension", "Double file extension", "content", 18,
                   "A document-looking name ends with an executable extension.")
        )

    query = parse_qs(parts.query or "", keep_blank_values=True)
    redirect_keys = {"url", "redirect", "redirect_uri", "next", "continue", "return", "dest", "target"}
    if redirect_keys & {k.lower() for k in query}:
        values = " ".join(v for vs in query.values() for v in vs)
        if "http" in values.lower():
            signals.append(
                Signal("open_redirect", "Nested redirect target", "obfuscation", 12,
                       "The link contains another URL as a parameter, a common redirection trick.")
            )

    if host in {"localhost", "127.0.0.1", "0.0.0.0"} or host.endswith(".local"):
        signals.append(
            Signal("local_host", "Local or reserved host", "domain", 10,
                   "Links to local hosts can target services on your own machine.")
        )

    meta = {
        "host": host,
        "registrable_domain": reg_domain,
        "public_suffix": suffix,
        "scheme": scheme,
        "port": port,
        "length": len(candidate),
        "query_parameters": sorted(query.keys())[:12],
        "visited": False,
        "network_lookup": "disabled by design",
    }

    data = AssessmentInput(
        category="url",
        label=redact_url_for_label(candidate),
        signals=signals,
        recommendations=recommendations,
        methodology=[
            "The URL is parsed as text; no DNS lookup, HTTP request or screenshot is made.",
            "Checks cover scheme, host structure, Punycode, brands, TLDs, shorteners, "
            "port, encoding, keywords and download extensions.",
        ],
        confidence_base=62,
        meta=meta,
    )
    assessment = build_assessment(data)
    assessment.summary = " ".join(filter(None, [assessment.summary, " ".join(notes)])) if notes else assessment.summary
    assessment.meta["notes"] = notes
    return assessment
