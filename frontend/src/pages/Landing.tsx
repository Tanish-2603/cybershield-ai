import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  EyeOff,
  FileSearch,
  Fingerprint,
  KeyRound,
  Link2,
  Lock,
  MailWarning,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import HeroVisual from "../components/HeroVisual";

const MODULES = [
  {
    icon: Link2,
    title: "URL Scanner",
    text: "Expose lookalike domains, Punycode tricks, shorteners and hidden redirects without opening the link.",
    to: "/url-scanner",
    accent: "from-cyan-400/20 to-cyan-400/0 text-cyan-300",
  },
  {
    icon: MailWarning,
    title: "Phishing Detector",
    text: "Score urgency, credential harvesting and payment fraud, with the exact phrases that triggered it.",
    to: "/phishing",
    accent: "from-violet-400/20 to-violet-400/0 text-violet-300",
  },
  {
    icon: KeyRound,
    title: "Password Auditor",
    text: "Local-only strength analysis with entropy, crack-time estimates and concrete fixes. Nothing is sent.",
    to: "/password",
    accent: "from-emerald-400/20 to-emerald-400/0 text-emerald-300",
  },
  {
    icon: FileSearch,
    title: "File Scanner",
    text: "SHA-256 hashing, type mismatch detection and archive inspection. Files are never executed.",
    to: "/file-scanner",
    accent: "from-sky-400/20 to-sky-400/0 text-sky-300",
  },
  {
    icon: Bot,
    title: "AI Security Assistant",
    text: "Plain-language answers about phishing, 2FA and privacy, with a transparent local fallback.",
    to: "/assistant",
    accent: "from-fuchsia-400/20 to-fuchsia-400/0 text-fuchsia-300",
  },
  {
    icon: Activity,
    title: "Threat Dashboard",
    text: "Live totals, severity distribution, a link map and activity timelines built from your own scans.",
    to: "/dashboard",
    accent: "from-amber-400/20 to-amber-400/0 text-amber-300",
  },
];

const PILLARS = [
  { icon: EyeOff, title: "Never opens links", text: "Submitted URLs are parsed as text only. No DNS, no HTTP request, no screenshot." },
  { icon: Lock, title: "No silent execution", text: "Uploaded files stay in memory, are hashed, and are deleted at the end of the request." },
  { icon: Fingerprint, title: "Passwords stay local", text: "The auditor runs fully in your browser. No value is ever transmitted or logged." },
  { icon: Cpu, title: "Explainable by design", text: "Every point of risk is traceable to a named indicator with a visible weight." },
];

function AssessmentPreview() {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-cyan-400/10 via-transparent to-violet-500/15 blur-2xl" />
      <div className="glass relative overflow-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            <Activity className="h-3.5 w-3.5 text-cyan-300" /> Risk assessment
          </div>
          <span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-200">
            Demo preview
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-rose-400/20 bg-rose-500/[0.06] p-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-rose-200/70">Severity · critical</p>
            <p className="mt-1 font-display text-5xl font-semibold text-white">87</p>
            <p className="text-[11px] text-slate-400">Credential phishing infrastructure</p>
          </div>
          <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0" aria-hidden>
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
            <circle
              cx="50" cy="50" r="42" fill="none" stroke="#fb7185" strokeWidth="8" strokeLinecap="round"
              strokeDasharray="264" strokeDashoffset="34" transform="rotate(-90 50 50)"
            />
          </svg>
        </div>

        <div className="mt-4 space-y-2">
          {[
            { label: "Brand impersonation in subdomain", weight: "+26", group: "domain" },
            { label: "Credential-harvesting keywords", weight: "+14", group: "identity" },
            { label: "No HTTPS encryption", weight: "+18", group: "transport" },
            { label: "Nested redirect parameter", weight: "+12", group: "obfuscation" },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-ink-900/60 px-3 py-2.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" />
              <span className="flex-1 truncate text-xs text-slate-300">{row.label}</span>
              <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] uppercase text-slate-400">
                {row.group}
              </span>
              <span className="font-mono text-[11px] text-cyan-300">{row.weight}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-lg bg-cyan-400/[0.06] px-3 py-2 text-[11px] text-cyan-100/80">
          <EyeOff className="h-3.5 w-3.5 shrink-0" /> The link was analysed as text and never opened.
        </div>
      </div>

      <div className="glass absolute -bottom-12 left-2 hidden w-56 items-center gap-3 p-4 sm:flex animate-drift">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs font-semibold text-white">Safe next step</p>
          <p className="text-[11px] leading-snug text-slate-400">Use the official app instead of the link.</p>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  useEffect(() => {
    document.title = "CyberShield AI — Detect. Analyze. Prevent. Protect.";
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div className="pointer-events-none fixed inset-0 bg-grid-faint [background-size:64px_64px] opacity-40" />
      <div className="pointer-events-none fixed left-1/2 top-[-18rem] h-[36rem] w-[52rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none fixed right-[-10rem] top-24 h-[28rem] w-[28rem] rounded-full bg-violet-500/10 blur-[120px]" />

      <header className="relative z-20 mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-ink-950 shadow-glow">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-base font-semibold tracking-tight text-white">
              CYBERSHIELD<span className="text-cyan-300"> AI</span>
            </span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.24em] text-slate-400">
              Detect · Analyze · Prevent · Protect
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex" aria-label="Landing sections">
          <a href="#modules" className="transition hover:text-white">Modules</a>
          <a href="#engine" className="transition hover:text-white">Risk engine</a>
          <a href="#trust" className="transition hover:text-white">Trust model</a>
          <Link to="/methodology" className="transition hover:text-white">Methodology</Link>
        </nav>
        <Link to="/dashboard" className="btn-primary !py-2 text-xs sm:text-sm">
          Launch console <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <main id="main-content">
        <section className="relative z-10 mx-auto grid w-full max-w-7xl gap-10 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pt-14">
          <div className="animate-rise-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/[0.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" /> Open innovation · Cybersecurity
            </span>
            <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
              See the attack
              <span className="block text-gradient">before it lands.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate-400 sm:text-base">
              CyberShield AI turns a suspicious link, message or file into an explainable risk score.
              Every finding is named, weighted and matched with a safe next step — with no link ever opened
              and no file ever executed.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/dashboard" className="btn-primary !px-6 !py-3">
                <ScanLine className="h-4 w-4" /> Start a scan
              </Link>
              <Link to="/methodology" className="btn-ghost !px-5 !py-3">
                How scoring works <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/[0.07] pt-6">
              {[
                { value: "4", label: "Detection modules" },
                { value: "0", label: "URLs fetched" },
                { value: "100%", label: "Local passwords" },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="font-display text-2xl font-semibold text-white">{item.value}</dt>
                  <dd className="mt-1 text-[11px] uppercase tracking-[0.14em] text-slate-400">{item.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-rise-in [animation-delay:120ms]">
            <HeroVisual />
          </div>
        </section>

        <section id="demo" className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-6 sm:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-[0.92fr_1.08fr]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300/80">Inside a scan</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                A verdict you can audit.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                The score is not a label from a black box. Each indicator shows its theme, its weight
                and how much of that weight the group cap allowed. Reviewers can follow the arithmetic.
              </p>
              <ul className="mt-5 space-y-2.5">
                {[
                  ["Group caps stop double counting", "One theme contributes up to its ceiling only."],
                  ["Bounded curve keeps scores honest", "100 × (1 − e^(−evidence / 62))."],
                  ["Evidence travels with the report", "The passport exports the same ledger."],
                ].map(([title, text]) => (
                  <li key={title} className="flex gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <Link to="/methodology" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                Full methodology <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <AssessmentPreview />
          </div>
        </section>

        <section id="modules" className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300/80">The console</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">Six modules, one risk engine</h2>
            </div>
            <p className="max-w-md text-sm text-slate-400">
              Each detector contributes typed signals to a shared scorer. The same evidence table you see
              in a scan is what produces the score.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module) => (
              <Link key={module.title} to={module.to} className="glass glass-hover group relative overflow-hidden p-5">
                <div className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br blur-2xl ${module.accent}`} />
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
                  <module.icon className={`h-5 w-5 ${module.accent.split(" ").pop()}`} />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-white">{module.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-400">{module.text}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 opacity-70 transition group-hover:opacity-100">
                  Open module <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="engine" className="relative z-10 border-y border-white/[0.06] bg-white/[0.012]">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-300/80">Unified Cyber Risk Intelligence Engine</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">
                Explainable scores, not a black box.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Indicators are placed into evidence groups. Each group has a ceiling, so twenty variations
                of the same warning cannot double-count. The remaining evidence passes through a
                saturating curve, which keeps scores proportional and honest.
              </p>
              <Link to="/methodology" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200">
                Read the full methodology <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { step: "01", title: "Signal", text: "Named indicator with a weight and a theme group." },
                { step: "02", title: "Group cap", text: "Each theme contributes up to its ceiling only." },
                { step: "03", title: "Curve", text: "100 × (1 − e^(−evidence / 62)) — bounded and smooth." },
                { step: "04", title: "Verdict", text: "Score, severity, evidence and safe actions." },
              ].map((item) => (
                <div key={item.step} className="rounded-xl border border-white/[0.07] bg-ink-900/50 p-4">
                  <span className="font-mono text-[10px] text-cyan-400/70">{item.step}</span>
                  <p className="mt-1 font-display text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="trust" className="relative z-10 mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className="glass p-5">
                <pillar.icon className="h-5 w-5 text-cyan-300" />
                <h3 className="mt-3 font-display text-sm font-semibold text-white">{pillar.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{pillar.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] via-ink-900 to-violet-500/[0.1] p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
            <h2 className="max-w-2xl font-display text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              Run a real assessment in under ten seconds.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              Load a labelled demo scenario, or use your own input. Every module returns a scored,
              traceable result that you can export as a Cyber Risk Passport.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/url-scanner" className="btn-primary !px-5 !py-3">
                Scan a suspicious URL <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/phishing" className="btn-ghost !px-5 !py-3">
                Test a phishing message
              </Link>
            </div>
            <p className="mt-8 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Prototype for demonstration and education. Always verify critical findings with a second source.
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06] py-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-5 text-[11px] text-slate-400 sm:flex-row sm:px-8">
          <p>CyberShield AI · Detect. Analyze. Prevent. Protect.</p>
          <div className="flex items-center gap-5">
            <Link to="/methodology" className="hover:text-slate-200">Methodology</Link>
            <Link to="/settings" className="hover:text-slate-200">Privacy</Link>
            <Link to="/dashboard" className="hover:text-slate-200">Console</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
