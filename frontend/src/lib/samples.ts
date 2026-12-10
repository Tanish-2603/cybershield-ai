/** Clearly labelled demonstration inputs. None of these are live malicious resources. */

export const URL_SAMPLES = [
  {
    label: "Credential phishing lookalike",
    value: "http://paypal-account-verify.secure-login.top/session/confirm?redirect=http://192.168.4.20/collect",
    note: "Fake brand subdomain, no HTTPS, high-abuse TLD, nested redirect.",
  },
  {
    label: "Shortened lure",
    value: "https://bit.ly/3xQz-demo",
    note: "The true destination is hidden behind a shortener.",
  },
  {
    label: "Legitimate baseline",
    value: "https://www.microsoft.com/en-us/security",
    note: "Known registrable domain over HTTPS.",
  },
];

export const MESSAGE_SAMPLES = [
  {
    label: "Fake bank alert (email)",
    value:
      "Dear customer,\n\nURGENT: unusual activity was detected on your account. Your account will be suspended within 24 hours unless you verify your identity now.\n\nConfirm your password, card number and the one-time code we sent, then update your payment details at http://secure-bank-verify.top/login.\n\nDo not tell anyone about this notice. Failure to comply will result in permanent closure.\n\nBank Security Team",
    channel: "email" as const,
  },
  {
    label: "Fake delivery fee (SMS)",
    value:
      "Your parcel is held at customs. A small processing fee of $1.99 is required today. Pay now: https://bit.ly/delivery-fee-demo . Reply STOP to cancel.",
    channel: "sms" as const,
  },
  {
    label: "Benign baseline (chat)",
    value:
      "Hi Sam, the design review moved to Thursday at 10:00. I added the new mockups to the shared folder. Let me know if that time still works for you.",
    channel: "chat" as const,
  },
];

export const CHAT_STARTERS = [
  "How do I spot a phishing email?",
  "Is SMS two-factor authentication safe?",
  "What should I do if I already clicked a suspicious link?",
  "How can I create a strong password I can remember?",
  "How do gift card scams work?",
];

export const DEMO_FILE_CONTENT = `CYBERSHIELD AI - SAFE DEMONSTRATION FILE
=========================================
This file contains no executable code. It exists only to demonstrate
SHA-256 hashing, metadata inspection and heuristic analysis.

Scenario: a harmless text report from a security awareness session.
Generated: demo build 1.0
`;

export const METHODOLOGY_STEPS = [
  {
    title: "Signal extraction",
    body: "Each module turns the input into typed signals: what was found, which theme it belongs to, and how much weight it deserves.",
  },
  {
    title: "Group caps",
    body: "Signals share evidence groups (domain, pressure, identity, content…). Each group can contribute only up to its cap, so repeated wordings cannot inflate a score.",
  },
  {
    title: "Saturating score",
    body: "The capped evidence passes through 100 × (1 − e^(−evidence / 62)). More findings still raise the score, but never without limit.",
  },
  {
    title: "Severity bands",
    body: "0–24 LOW, 25–49 MEDIUM, 50–74 HIGH, 75–100 CRITICAL. Bands describe urgency, not certainty.",
  },
  {
    title: "Confidence",
    body: "Confidence reflects how many independent signal groups matched. It is not a probability that the target is malicious.",
  },
];
