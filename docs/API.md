# CyberShield AI — API documentation

Base URL: `http://127.0.0.1:8000` · Interactive docs: `/api/docs` · OpenAPI: `/api/openapi.json`

All responses are JSON. All `POST` and `PUT` routes are rate limited per client IP
(default 40 requests per minute). Read routes allow 240 per minute.

## System

### `GET /api/health`
```json
{ "status": "ok", "service": "CyberShield AI", "version": "1.0.0" }
```

### `GET /api/config`
Returns AI status, limits and the privacy contract. No secrets are exposed.

```json
{
  "app_name": "CyberShield AI",
  "version": "1.0.0",
  "ai": { "cloud_enabled": false, "provider": "local-knowledge-base", "model": null, "fallback": "local-knowledge-base" },
  "limits": { "max_upload_mb": 5, "requests_per_minute_write": 40, "requests_per_minute_read": 240 },
  "privacy": { "urls_fetched": false, "files_executed": false, "files_stored": false,
               "passwords_received": false, "raw_message_stored": false, "conversation_stored": false }
}
```

## Scans

Every scan returns the same `Assessment` object:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Public report id |
| `category` | `url \| message \| file` | Module |
| `label` | string | Redacted subject (host+path, channel+length, filename) |
| `risk_score` | 0–100 | Unified score |
| `severity` | `LOW \| MEDIUM \| HIGH \| CRITICAL` | Band for the score |
| `threat_category` | string | Dominant evidence theme |
| `summary` | string | Short explanation |
| `confidence` | 0–100 | Signal breadth, not probability |
| `indicators` | array | `id, label, group, weight, applied, detail` |
| `evidence` | array | Full ledger including capped signals |
| `recommendations` | string[] | Safe next steps |
| `methodology` | string[] | How the result was produced |
| `highlights` | array | Message phrases: `text, group, start, end` |
| `meta` | object | Module metadata (hash, host, entropy…) |
| `created_at` | ISO string | Storage time |

### `POST /api/scan/url`
```json
{ "url": "http://paypal-account-verify.secure-login.top/login?redirect=http://10.0.0.1/x" }
```
`url` 4–2048 chars. Scheme `https` is assumed if missing. No network request is made.

Errors: `422` invalid body, `429` rate limited.

### `POST /api/scan/message`
```json
{ "message": "URGENT: verify your password at http://x.top", "channel": "email" }
```
`message` 5–8000 chars, `channel` one of `email | sms | chat | other`.
HTML is stripped before analysis. Raw text is not stored.

### `POST /api/scan/file`
`multipart/form-data` with field `file`.
- Blocked extensions (`exe`, `scr`, `msi`, `bat`, `vbs`, `js`, `apk`…) → `415`.
- Size above `MAX_UPLOAD_MB` → `413`.
- Bytes are hashed and inspected in memory, then dropped.

Example:
```bash
curl -F "file=@report.pdf" http://127.0.0.1:8000/api/scan/file
```

### `GET /api/scans?category=&severity=&q=&limit=`
Newest first. `limit` 1–200 (default 50). `q` searches the stored label with a
parameterised case-insensitive match (1–120 chars, `%` and `_` escaped). Returns
`{ items, count }` where items omit `evidence`.

```bash
curl "http://127.0.0.1:8000/api/scans?q=paypal&severity=HIGH"
```

### `GET /api/scans/{id}`
Full assessment, including the evidence ledger. `404` if unknown.

### `DELETE /api/scans`
Deletes all stored scans. Returns `{ "status": "cleared" }`.

## Dashboard

### `GET /api/dashboard`
Built from stored scans only.
```json
{
  "total_scans": 12,
  "threats_detected": 5,
  "high_risk": 3,
  "average_score": 47,
  "severity_distribution": [{ "name": "LOW", "value": 7 }],
  "category_distribution": [{ "name": "url", "value": 8 }],
  "top_threats": [{ "name": "Credential harvesting / impersonation", "count": 3 }],
  "recent_scans": [],
  "timeline": [{ "date": "2026-12-10", "label": "Thu", "scans": 4, "threats": 2 }],
  "recommendations": [{ "text": "Do not click the links…", "count": 3 }],
  "generated_at": "2026-12-10T09:00:00+00:00"
}
```

## Personal Security Posture

### `GET /api/posture`
Returns six baseline controls with completion state and guidance.
```json
{ "items": [{ "key": "enable-2fa", "title": "Turn on two-factor authentication", "completed": false }],
  "completed": 0, "total": 6, "percent": 0, "next_focus": {}, "guidance": "Start with…" }
```

### `PUT /api/posture/{key}`
```json
{ "completed": true }
```
`404` for an unknown key.

## Cyber Risk Passport

### `GET /api/passport/{id}`
```json
{ "report": { "...assessment": "..." }, "markdown": "# CyberShield AI — Cyber Risk Passport\n…" }
```
Markdown never contains passwords, raw messages or uploaded bytes.

## Assistant

### `POST /api/assistant/chat`
```json
{
  "message": "How do I spot a phishing email?",
  "history": [{ "role": "user", "content": "Hi" }, { "role": "assistant", "content": "Hello" }]
}
```
Response:
```json
{ "reply": "…", "engine": "local-knowledge-base", "sources": ["Phishing"], "notice": "Rule-based knowledge base…" }
```
`engine` is `cloud-ai` only when a key is configured and `ALLOW_CLOUD_AI=true`.
Offensive requests are refused. Conversations are not stored. Messages are treated as
untrusted data; prompts that try to reveal the system prompt or change the assistant's
role receive a guard reply with `notice: "Prompt-injection guard applied."`.

## Errors

All errors use `{ "detail": "message", "code": "..." }`.

| Status | Meaning |
| --- | --- |
| 413 | Upload too large |
| 415 | File type blocked or not allowed |
| 422 | Validation error |
| 429 | Rate limit (see `Retry-After`) |
| 500 | Safe generic error; details are only in server logs |
