"""Cybersecurity education knowledge base used as the local assistant fallback."""

from __future__ import annotations

import re

TOPICS: dict[str, dict] = {
    "phishing": {
        "title": "Phishing",
        "keywords": ["phishing", "fake email", "scam email", "smishing", "spear", "lure"],
        "body": (
            "Phishing is a message that pretends to come from someone you trust so you hand over "
            "a password, a code or money.\n\n"
            "How to spot it:\n"
            "• Urgency or fear: “your account closes in 24 hours”.\n"
            "• A request for a password, one-time code or card data. Real support never asks for these.\n"
            "• A link whose address does not match the brand it claims.\n"
            "• A generic greeting and an unexpected attachment.\n\n"
            "What to do: do not click, do not reply, report it, then delete it. Open the service "
            "from your own bookmark or app. If you already entered data, change that password and "
            "turn on two-factor authentication."
        ),
    },
    "social-engineering": {
        "title": "Social engineering",
        "keywords": ["social engineering", "pretexting", "vishing", "impersonation", "ceo fraud", "baiting"],
        "body": (
            "Social engineering attacks people, not software. The attacker builds trust, creates "
            "pressure and asks for an action.\n\n"
            "Common forms: a fake IT helpdesk call, a “CEO” asking for a secret payment, a delivery "
            "message with a small fee, or a friendly stranger who needs your code.\n\n"
            "Defence: slow down. Verify the person through a second channel that you chose, such as "
            "the number on the company website. Never share one-time codes. Agree on a payment "
            "verification rule in your team. It is fine to say: “I will call you back on the official number.”"
        ),
    },
    "passwords": {
        "title": "Password security",
        "keywords": ["password", "passphrase", "strong password", "manager", "credential", "login"],
        "body": (
            "A strong password is long and unique. Length beats symbol tricks.\n\n"
            "Do this:\n"
            "• Use a passphrase of four or more unrelated words, at least 16 characters.\n"
            "• Use a different password for every important account.\n"
            "• Use a password manager to create and remember them.\n"
            "• Turn on two-factor authentication, preferably an app or a passkey, not SMS.\n"
            "• Check haveibeenpwned.com for known breaches and change exposed passwords.\n\n"
            "Avoid: names, dates, “Password123!”, keyboard walks such as “qwerty”, and the same "
            "password with a different number at the end."
        ),
    },
    "two-factor": {
        "title": "Two-factor authentication (2FA)",
        "keywords": ["2fa", "two factor", "two-factor", "mfa", "authenticator", "passkey", "otp"],
        "body": (
            "Two-factor authentication adds a second proof of identity. If someone steals your "
            "password, they still need the second factor.\n\n"
            "Strength order:\n"
            "1. Passkeys or hardware keys (FIDO2): strongest, phishing-resistant.\n"
            "2. Authenticator app codes (TOTP): strong.\n"
            "3. SMS codes: better than nothing, but weak against SIM swaps.\n\n"
            "Never send a code to anyone. Push-notification prompts that you did not start are an "
            "attack: deny them and change your password."
        ),
    },
    "scams": {
        "title": "Online scams",
        "keywords": ["scam", "fraud", "shopping", "crypto", "investment", "romance", "job offer", "prize"],
        "body": (
            "Most scams share three parts: a promise, a deadline and a payment method you cannot reverse.\n\n"
            "Red flags: guaranteed returns, a fee before a refund, payment by gift card, crypto or "
            "wire transfer, pressure to move the chat off the platform, and requests for remote access.\n\n"
            "Protection: pause, search the company name with the word “scam”, pay with a method that "
            "has buyer protection, and never install remote-access software for a stranger. Report "
            "fraud to your bank immediately, because early recall is possible."
        ),
    },
    "privacy": {
        "title": "Data privacy",
        "keywords": ["privacy", "data", "gdpr", "tracking", "personal information", "breach", "permissions"],
        "body": (
            "Your data is valuable, so reduce what you give away.\n\n"
            "Practical steps:\n"
            "• Share only the fields a service truly needs.\n"
            "• Review app permissions and remove access you no longer use.\n"
            "• Use unique email addresses for sign-ups where possible.\n"
            "• Keep devices and browsers updated.\n"
            "• Check breach exposure, then rotate exposed passwords.\n"
            "• Turn off ad tracking and review privacy settings each year.\n\n"
            "A useful test: if a free service asks for a lot of personal data, you are probably the product."
        ),
    },
    "safe-browsing": {
        "title": "Safe browsing",
        "keywords": ["browsing", "browser", "https", "link", "url", "download", "extension", "wifi"],
        "body": (
            "Safe browsing habits stop most drive-by attacks.\n\n"
            "• Check the address before you type a password. HTTPS alone does not prove a site is honest.\n"
            "• Keep the browser and extensions updated, and remove extensions you do not use.\n"
            "• Download software from the vendor site, never from an ad or a mirror.\n"
            "• Avoid installing “codec” or “cleaner” tools from pop-ups.\n"
            "• On public Wi-Fi, use HTTPS and a trusted VPN, and avoid banking on shared networks.\n"
            "• Use the CyberShield URL scanner when a link feels wrong, and never open a suspicious file."
        ),
    },
    "malware": {
        "title": "Malware and suspicious files",
        "keywords": ["malware", "virus", "ransomware", "trojan", "file", "attachment", "hash", "infection"],
        "body": (
            "Malware often arrives as an attachment, a fake installer or a macro-enabled document.\n\n"
            "Warning signs: an unexpected invoice, a double extension such as “invoice.pdf.exe”, a "
            "document that asks you to enable macros, and software from a pop-up advert.\n\n"
            "If you suspect infection: disconnect from the network, do not pay a ransom, run a full "
            "scanner from a trusted vendor, and restore from a backup you know is clean. Report it to "
            "your IT team. Change passwords from a different, clean device."
        ),
    },
    "incident": {
        "title": "If you clicked or shared data",
        "keywords": ["clicked", "compromised", "hacked", "stolen", "already", "what should i do", "incident"],
        "body": (
            "Act in this order:\n"
            "1. Disconnect the device from Wi-Fi or the network if you ran a file.\n"
            "2. From another device, change the password of the affected account, then change the email "
            "account password too.\n"
            "3. Revoke active sessions and app passwords in the account security settings.\n"
            "4. Turn on two-factor authentication.\n"
            "5. Tell your bank if you entered card data, and ask for a card freeze.\n"
            "6. Report the message to the platform and to your national cybercrime service.\n"
            "7. Watch for unusual logins and new forwarding rules in your mailbox."
        ),
    },
}


def local_answer(question: str) -> tuple[str, list[str]]:
    text = question.lower()
    scored: list[tuple[int, str]] = []
    for key, topic in TOPICS.items():
        score = sum(3 if kw in text else 0 for kw in topic["keywords"])
        score += sum(1 for word in re.findall(r"[a-z]{4,}", text) if word in topic["body"].lower())
        if score:
            scored.append((score, key))
    scored.sort(reverse=True)

    if not scored:
        intro = (
            "I can explain phishing, social engineering, password security, two-factor authentication, "
            "online scams, data privacy, safe browsing, malware and what to do after a suspicious click. "
            "Ask me about one of these, or paste a message and use the Phishing Detector for a scored analysis."
        )
        return intro, []

    top = scored[:2]
    parts = []
    sources = []
    for _score, key in top:
        topic = TOPICS[key]
        parts.append(f"**{topic['title']}**\n{topic['body']}")
        sources.append(topic["title"])
    if len(parts) > 1:
        parts.append("If you want, ask a follow-up about one of these topics.")
    return "\n\n".join(parts), sources
