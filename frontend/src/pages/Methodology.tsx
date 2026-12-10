import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  EyeOff,
  Fingerprint,
  Gauge,
  Layers,
  Lock,
  ScanLine,
  ShieldAlert,
  Sigma,
} from "lucide-react";
import { METHODOLOGY_STEPS } from "../lib/samples";
import { ErrorBox, PageHeader, Panel } from "../components/ui";
import { useState } from "react";

const GROUPS = [
  { name: "domain", cap: 34, note: "Host structure, brand lookalikes, TLDs, Punycode" },
  { name: "identity", cap: 28, note: "Credential requests, authority impersonation" },
  { name: "pressure", cap: 26, note: "Urgency, threats, rewards, secrecy" },
  { name: "content", cap: 26, note: "Executables, macros, disguised files" },
  { name: "obfuscation", cap: 24, note: "Encoding, @ tricks, nested redirects" },
  { name: "financial", cap: 24, note: "Wire, gift card, crypto and billing requests" },
  { name: "link", cap: 22, note: "Shorteners and risky destinations" },
  { name: "transport", cap: 20, note: "HTTP without encryption, odd ports" },
  { name: "structure", cap: 18, note: "Length, unusual path shape, dots" },
  { name: "hygiene", cap: 16, note: "Shouting, punctuation, uncommon extensions" },
];

const BANDS = [
  { range: "0 – 24", name: "LOW", color: "text-emerald-300", note: "No strong signal. Continue normal caution." },
  { range: "25 – 49", name: "MEDIUM", color: "text-amber-300", note: "Verify before you act. Do not enter data yet." },
  { range: "50 – 74", name: "HIGH", color: "text-orange-300", note: "Treat as hostile until proven otherwise." },
  { range: "75 – 100", name: "CRITICAL", color: "text-rose-300", note: "Do not engage. Report and delete." },
];

export default function Methodology() {
  const [showFormula, setShowFormula] = useState(false);

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Transparency"
        title="Security Methodology"
        description="How the Unified Cyber Risk Intelligence Engine turns named indicators into one explainable score — and where its limits are."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Sigma className="h-4 w-4 text-cyan-300" /> The scoring pipeline
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            A detector never returns a verdict directly. It emits typed signals, and the engine handles the
            arithmetic. This keeps every module comparable and every score reproducible from its evidence table.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {METHODOLOGY_STEPS.map((step, index) => (
              <div key={step.title} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-cyan-400/10 font-mono text-[10px] text-cyan-300">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="font-display text-sm font-semibold text-white">{step.title}</p>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{step.body}</p>
              </div>
            ))}
          </div>

          <button onClick={() => setShowFormula((value) => !value)} className="mt-4 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200">
            {showFormula ? "Hide" : "Show"} the exact formula
          </button>
          {showFormula && (
            <div className="mt-3 space-y-3 rounded-xl border border-cyan-400/20 bg-ink-950/70 p-4 font-mono text-[11px] leading-relaxed text-cyan-100/90">
              <p>
                applied(group) = min(weight, cap(group) − already_applied(group))
              </p>
              <p>evidence = Σ applied(all signals)</p>
              <p>score = round(100 × (1 − e^(−evidence / 62)))</p>
              <p className="text-slate-500">// severity = band(score); confidence = 62 + 6 × matched_groups</p>
            </div>
          )}

          <div className="mt-5">
            <ErrorBox message="A score is an urgency signal, not a probability. Two different tools can disagree without either being broken." />
          </div>
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Gauge className="h-4 w-4 text-violet-300" /> Severity bands
          </h2>
          <div className="mt-4 space-y-2">
            {BANDS.map((band) => (
              <div key={band.name} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold uppercase tracking-[0.14em] ${band.color}`}>{band.name}</span>
                  <span className="font-mono text-[10px] text-slate-500">{band.range}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{band.note}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Layers className="h-4 w-4 text-cyan-300" /> Evidence groups and caps
          </h2>
          <p className="mt-1 text-xs text-slate-500">One theme can never contribute more than its ceiling.</p>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.06]">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-white/[0.03] text-[9px] uppercase tracking-[0.14em] text-slate-500">
                <tr><th className="px-3 py-2 font-medium">Group</th><th className="px-3 py-2 font-medium">Cap</th><th className="px-3 py-2 font-medium">Typical signals</th></tr>
              </thead>
              <tbody>
                {GROUPS.map((group) => (
                  <tr key={group.name} className="border-t border-white/[0.05]">
                    <td className="px-3 py-2 font-mono text-cyan-200/80">{group.name}</td>
                    <td className="px-3 py-2 font-mono text-slate-300">{group.cap}</td>
                    <td className="px-3 py-2 text-slate-400">{group.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <ScanLine className="h-4 w-4 text-violet-300" /> Per-module checks
          </h2>
          <div className="mt-3 space-y-3">
            {[
              {
                title: "URL Scanner",
                checks: "Scheme and HTTPS presence, host labels, IP hosts, Punycode, brand vs registrable domain, shorteners, high-abuse TLDs, hyphens and digits, ports, percent-encoding, @ tricks, redirect parameters, risky download extensions, local hosts.",
              },
              {
                title: "Phishing Detector",
                checks: "Urgency and threat phrases, credential and OTP requests, payment and gift-card language, brand/authority impersonation, prize lures, secrecy requests, risky links, shouting and punctuation pressure.",
              },
              {
                title: "File Scanner",
                checks: "Extension allowlist, SHA-256, declared type, magic-byte mismatch, double extensions, executable headers, entropy, ZIP macro and executable entries, unsafe archive paths, empty or oversized files.",
              },
              {
                title: "Password Auditor",
                checks: "Length, classes, unique characters, local common-password list, sequences, repeats, leetspeak, dates, entropy and estimated crack times. Runs entirely in the browser.",
              },
            ].map((module) => (
              <div key={module.title} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-xs font-semibold text-slate-200">{module.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{module.checks}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <ShieldAlert className="h-4 w-4 text-amber-300" /> Known limitations
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              "No live reputation, WHOIS, DNS or certificate data — the URL is never fetched.",
              "No antivirus signatures or sandbox: file findings are heuristic warnings.",
              "Rule-based phrase matching can miss novel wording and non-English messages.",
              "Brand list is finite; a lookalike of an unlisted brand can be missed.",
              "Entropy cannot tell compressed data from encrypted malicious payloads.",
              "Common-password list is a local subset, not a full breach corpus.",
              "Confidence measures signal breadth, not the probability of malice.",
              "No account system: data is per deployment, not per user.",
            ].map((limit) => (
              <li key={limit} className="flex gap-2 text-[11px] leading-relaxed text-slate-400">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-amber-400/70" />
                {limit}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Lock className="h-4 w-4 text-emerald-400" /> Privacy controls
          </h2>
          <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
            <li className="flex gap-2"><EyeOff className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" /> URLs parsed as text only.</li>
            <li className="flex gap-2"><Fingerprint className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" /> Files hashed in memory, never stored.</li>
            <li className="flex gap-2"><Lock className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" /> Passwords never leave the browser.</li>
            <li className="flex gap-2"><BookOpen className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" /> Messages stored as a label plus indicators, not raw text.</li>
          </ul>
          <Link to="/settings" className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200">
            Data controls <ArrowRight className="h-3 w-3" />
          </Link>
        </Panel>
      </div>
    </div>
  );
}
