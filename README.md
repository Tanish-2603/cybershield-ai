# CYBERSHIELD AI

**Detect. Analyze. Prevent. Protect.**

An AI-assisted cybersecurity prototype for the *Open Innovation in Cybersecurity* theme.
CyberShield AI scores suspicious URLs, phishing messages and unsafe files with one
explainable risk engine, audits passwords locally, answers security questions, keeps a
real analytics dashboard and exports a portable Cyber Risk Passport.

The interface adds a procedural 3D shield, depth-aware cards and a data-driven threat
map. All of it is optional decoration: the core tools work without WebGL.

The audit trail and before/after measurements are in [`docs/AUDIT.md`](docs/AUDIT.md).

---

## Highlights

| Module | What actually runs |
| --- | --- |
| **URL Scanner** | Parses the URL as text: scheme/HTTPS, IP hosts, Punycode, subdomain depth, brand-vs-registrable-domain impersonation, high-abuse TLDs, shorteners, ports, encoding, `@` tricks, redirect parameters, risky download extensions. Never fetches the URL. |
| **Phishing Detector** | Rule-based linguistic analysis: urgency, threats, credential/OTP requests, financial lures, impersonation, rewards, secrecy, risky links, shouting. Returns the exact highlighted phrases. Raw text is not stored. |
| **Password Auditor** | Runs 100% in the browser: length, classes, unique characters, ~200-entry common-password list, sequences, repeats, leetspeak, dates, entropy, crack-time estimates, and a concrete improvement plan. **No network call exists in this module.** |
| **File Scanner** | Client-side type/size validation, SHA-256 in memory, magic-byte mismatch, double extensions, executable headers, entropy, ZIP macro/executable entries and unsafe paths. Files are never executed, extracted to disk, or stored. |
| **AI Assistant** | Advisory chat with an OpenAI-compatible model when configured, and a transparent rule-based knowledge base otherwise. Offensive requests are refused. Conversations are not persisted. |
| **Threat Dashboard** | Totals, severity mix, category mix, 7-day activity, an interactive threat link map, top threat themes and priority recommendations — all computed from stored scans. |
| **History & search** | Filter by module or severity and search stored labels. Parameterised queries with escaped wildcards. |
| **Cyber Risk Passport** | Markdown, JSON and print/PDF export of one scan with its evidence ledger, methodology and limitations. |
| **Personal Security Posture** | Six persisted controls with progress, personalised next focus, and data reset controls. |

### Unified Cyber Risk Intelligence Engine

One scorer for all modules. Detectors emit typed signals with a `group` and a `weight`.
Each group has a ceiling, so a theme cannot be double-counted. The capped evidence then
passes through a saturating curve:

```
applied(group) = min(weight, cap(group) − already_applied(group))
evidence       = Σ applied(all signals)
score          = round(100 × (1 − e^(−evidence / 62)))
severity       = LOW <25 · MEDIUM <50 · HIGH <75 · CRITICAL ≥75
confidence     = 62 + 6 × matched_groups   (capped at 95)
```

Every result includes the full evidence table, the exact methodology used, and a
statement of confidence limits. Scores are urgency signals, not probabilities.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["React + TypeScript (Vite)"]
        UI[Pages & shell]
        LOCAL[Password auditor<br/>local-only engine]
        HASH[Client validation<br/>type + size]
    end

    subgraph API["FastAPI"]
        RL[Rate limiter + security headers]
        CORS[Strict CORS]
        ROUTES[Routers<br/>scans · dashboard · posture<br/>passport · assistant]
        ENGINE[Unified Cyber Risk<br/>Intelligence Engine]
        URL[URL engine]
        MSG[Message engine]
        FILE[File engine]
        ASSIST[Assistant<br/>cloud AI + local KB]
    end

    subgraph DATA["Storage"]
        DB[(SQLite<br/>scans · posture_items)]
    end

    BROWSER[(Uploaded bytes<br/>memory only)]

    UI -->|JSON / multipart| CORS --> RL --> ROUTES
    LOCAL --> UI
    HASH --> BROWSER
    ROUTES --> URL & MSG & FILE & ASSIST
    URL --> ENGINE
    MSG --> ENGINE
    FILE --> ENGINE
    ROUTES --> DB
    ASSIST -->|optional HTTPS| LLM[OpenAI-compatible API]
```

**Stack:** React 18 · TypeScript · Vite 6 · Tailwind CSS 3 · Lucide React · Recharts ·
Three.js + React Three Fiber (lazy hero only) · FastAPI · Pydantic 2 · SQLAlchemy 2 ·
SQLite (swap the `DATABASE_URL` for Postgres) · Vitest · pytest.

---

## Quick start

Requirements: **Node 20+**, **Python 3.11+**.

### 1. Backend

```bash
cd backend
python -m venv .venv            # optional but recommended
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt

cp .env.example .env            # optional; defaults work
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API: <http://127.0.0.1:8000/api/health>
- Swagger: <http://127.0.0.1:8000/api/docs>
- SQLite file: `backend/cybershield.db` (created on first start)

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>.

The frontend calls `http://127.0.0.1:8000` by default. To change it, create
`frontend/.env` with:

```bash
VITE_API_URL=http://127.0.0.1:8000
```

### 3. Tests and build

```bash
cd backend && python -m pytest -q     # 30 API and engine tests
cd frontend && npm test               # 9 local-engine tests
cd frontend && npm run build          # typecheck + production bundle
```

### 4. Audit evidence

[`docs/AUDIT.md`](docs/AUDIT.md) records the baseline, the feature verification matrix,
the regression controls and the before/after measurements.

---

## Configuration

Copy `backend/.env.example` to `backend/.env`. Never commit `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./cybershield.db` | Any SQLAlchemy URL |
| `CORS_ORIGINS` | local Vite origins | Exact allowlist, no wildcards |
| `MAX_UPLOAD_MB` | `5` | Upload ceiling |
| `RATE_LIMIT_WRITE` | `40` | Write requests per minute per IP |
| `RATE_LIMIT_READ` | `240` | Read requests per minute per IP |
| `ALLOW_CLOUD_AI` | `false` | Must be `true` to use a key |
| `AI_API_KEY` | empty | Server-side only |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible endpoint |
| `AI_MODEL` | `gpt-4o-mini` | Model name |

**AI is optional.** With no key, the assistant answers from a deterministic knowledge
base and labels each answer `Rule-based knowledge base`. It never fakes model output.

---

## Security controls

**Application**
- Pydantic length/type limits; whitespace and control characters rejected in URLs.
- Search terms are parameterised and their `%`/`_` wildcards are escaped.
- Assistant messages are treated as untrusted data; instruction-override attempts get a guard reply.
- Parameterised SQLAlchemy queries only — no string-built SQL.
- React escapes all rendered output; the printable passport escapes stored labels;
  markdown replies are escaped before inline formatting.
- Safe error handling: validation and HTTP errors return `{detail, code}`; unexpected
  errors are logged server-side and return a generic message without a stack trace.
- Strict CORS allowlist; credentials disabled; only the methods and headers used.
- Security headers on every response: `nosniff`, `DENY` framing, `no-referrer`,
  restrictive CSP on API responses, `Permissions-Policy`, `Cache-Control: no-store`.
- Sliding-window rate limit per IP for reads and writes, with `Retry-After`.

**Privacy**
- URL analysis is pure text parsing. No DNS, HTTP, screenshot or reputation lookup.
  This removes SSRF by design.
- Uploads: extension blocklist, allowlist, size ceiling, magic-byte inspection, declared
  MIME comparison, in-memory hashing, then the bytes are dropped. ZIP entries are listed,
  never extracted.
- Passwords: the auditor module imports no API client. Values are not stored or logged.
- Messages: only channel, length, indicators and up to 60 highlight phrases are stored.
- Chat: stateless; no conversation table exists.
- No cookies, analytics, third-party scripts or localStorage identifiers.
- `.env` is git-ignored; no key is hardcoded and keys never reach the browser.

---

## Futuristic interface and performance

- **3D hero** — procedural extruded shield, two orbit rings, 260-point field and pointer
  parallax. Lazy-loaded, idle-mounted, only on screens ≥768 px with WebGL, and paused
  when off screen. Reduced-motion users get a static render; other devices get a CSS
  shield with orbiting rings.
- **Threat link map** — SVG nodes and animated edges built from stored category and
  severity counts. Hover or focus a node to read its count.
- **Depth cards** — pointer tilt with a soft glare on dashboard statistics. Disabled for
  touch input and reduced-motion users.
- **Loading** — route-level code splitting with a labelled fallback; scan results reveal
  indicators in a short stagger after the real API response.
- **Contrast and keyboard** — skip link, visible focus rings, live announcement of the
  finished assessment, AA-level caption contrast.

Measured with `npm run build`:

| Asset | Before | After |
| --- | --- | --- |
| Entry JS | 765.9 kB (214.5 kB gzip) | **206.3 kB (68.0 kB gzip)** |
| Dashboard chunk | in entry | 458.3 kB (123.3 kB gzip) |
| 3D scene chunk | — | 827.9 kB (223.0 kB gzip), lazy |

No Lighthouse run was possible in this environment, so no Core Web Vitals number is
claimed. First paint no longer downloads Recharts or Three.js.

## Demonstration script (≈4 minutes)

1. **Dashboard** — show the empty baseline, then keep it open for the summary.
2. **URL Scanner** → *Load phishing demo URL* → run. Point out the brand impersonation,
   missing HTTPS, `.top` TLD and nested redirect, then the evidence weights and the
   saturating total. Note that the link was never opened.
3. **Phishing Detector** → *Load phishing demo* → run. Show the highlighted pressure
   phrases, the credential request and the safe actions.
4. **Password Auditor** → click *Weak demo*, then *Strong demo*. Show that the bar and
   crack times change while the network panel stays empty.
5. **File Scanner** → *Use safe demo file* → inspect. Copy the SHA-256. Explain that only
   metadata is stored and findings are heuristic.
6. **Assistant** → ask "What should I do if I already clicked a suspicious link?" Show the
   engine badge and the refusal behaviour for offensive prompts.
7. **Dashboard** → totals and charts now reflect the real scans.
8. **Cyber Risk Passport** → open the URL scan, export Markdown, print the PDF.
9. **Settings & Privacy** → show the AI mode, storage table and the delete controls.

**Demo scenarios shipped in the app**

| # | Scenario | Where |
| --- | --- | --- |
| 1 | PayPal lookalike URL with redirect | URL Scanner → demo cards |
| 2 | Fake bank email and fake delivery SMS | Phishing Detector → demo cards |
| 3 | Weak / medium / strong sample passwords | Password Auditor → demo cards |
| 4 | Safe text file with a stable hash | File Scanner → "Use safe demo file" |
| 5 | Five education questions | Assistant → quick questions |

All samples are labelled **Demo** and contain no live malicious resources.

---

## Project structure

```
The-Forage-Project/
├── backend/
│   ├── app/
│   │   ├── main.py            # app factory, CORS, handlers, routers
│   │   ├── config.py          # env-driven settings
│   │   ├── db.py              # engine, session, init
│   │   ├── models.py          # Scan, PostureItem
│   │   ├── schemas.py         # Pydantic contracts
│   │   ├── security.py        # sanitising, rate limiter, headers
│   │   ├── store.py           # assessment → database
│   │   ├── assistant.py       # cloud AI + fallback
│   │   ├── knowledge.py       # reviewed education content
│   │   ├── engines/           # unified scorer + URL/message/file engines
│   │   └── routers/           # scans, dashboard, posture, passport, assistant
│   ├── tests/                 # 26 API and engine tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/        # shell, UI kit, charts, threat map, tilt, 3D scene
│   │   │   └── three/         # lazy React Three Fiber hero scene
│   │   ├── lib/               # API client, types, local password engine, samples, tests
│   │   └── pages/             # 11 pages
│   └── package.json
├── docs/API.md                # full endpoint reference
├── docs/AUDIT.md              # baseline, verification matrix, results
├── .env.example
└── README.md
```

---

## API summary

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Liveness |
| GET | `/api/config` | AI status, limits, privacy contract |
| POST | `/api/scan/url` | Analyse a URL |
| POST | `/api/scan/message` | Analyse an email/SMS/chat message |
| POST | `/api/scan/file` | Inspect an upload |
| GET | `/api/scans` | History with filters |
| GET | `/api/scans/{id}` | One assessment with evidence |
| DELETE | `/api/scans` | Delete all scans |
| GET | `/api/dashboard` | Aggregated analytics |
| GET | `/api/posture` | Posture checklist |
| PUT | `/api/posture/{key}` | Toggle a control |
| GET | `/api/passport/{id}` | Report + markdown |
| POST | `/api/assistant/chat` | Educational answer |

Full details, payloads and error codes: [`docs/API.md`](docs/API.md).

---

## Known limitations

- **No live intelligence.** No DNS, WHOIS, TLS, reputation or sandbox lookups. This is a
  deliberate SSRF-safe choice, but a real product must add them out of band.
- **Heuristics are not antivirus.** File findings are warnings; no signature database is
  used. A LOW result does not prove a file is clean.
- **Phrase matching is finite.** Novel or non-English social engineering can be missed.
  A low message score means "no known pattern matched".
- **Finite brand list.** A lookalike of an unlisted brand can be missed.
- **Entropy is ambiguous.** Compressed and encrypted benign data can look suspicious.
- **Passwords use a local subset** of common passwords, not a full breach corpus.
- **Confidence is not a probability.** It reflects how many signal groups matched.
- **Single-user prototype.** There is no authentication; the SQLite file and checklist are
  global to one deployment. Do not expose it publicly without auth, Postgres and Redis.
- **AI mode is opt-in.** Without a key the assistant uses a reviewed rule base, so its
  scope is intentionally bounded.
- **No URL certificate check.** HTTPS presence is text-level only.
- **3D needs WebGL.** Narrow screens and blocked GPUs use the CSS fallback; the tools are
  unaffected. Tested in Chromium only.
- **Frontend tests cover local logic**, not every rendered page; UI journeys were checked
  manually in the browser.

---

## License and intent

Built as an educational hackathon prototype. Use it to learn and demonstrate defensive
security. Always verify high-impact findings with a second, independent source.
