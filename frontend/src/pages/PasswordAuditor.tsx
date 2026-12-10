import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { analyzePassword, STRENGTH_SAMPLES } from "../lib/password";
import { cn } from "../lib/utils";
import { Notice, PageHeader, Panel, Skeleton } from "../components/ui";

function strengthColor(score: number): string {
  if (score < 30) return "#fb7185";
  if (score < 50) return "#fb923c";
  if (score < 70) return "#fbbf24";
  if (score < 85) return "#34d399";
  return "#22d3ee";
}

export default function PasswordAuditor() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);

  const analysis = useMemo(() => analyzePassword(password), [password]);
  const color = strengthColor(analysis.score);
  const segments = 5;
  const filled = Math.ceil((analysis.score / 100) * segments);

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Detection module"
        title="Password Security Auditor"
        description="Measure length, variety, patterns and entropy. Everything runs in this browser tab."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
            <Lock className="h-3.5 w-3.5" /> 100% local · no network call
          </span>
        }
      />

      <div className="mb-4">
        <Notice tone="success">
          <strong className="font-semibold">Privacy guarantee.</strong> This module has no API client import. The value you type is never stored, logged, sent or included in a report. Close the tab and it is gone.
        </Notice>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Panel>
            <label htmlFor="password-input" className="label">Password to test</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="password-input"
                type={visible ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setTouched(true);
                }}
                onFocus={() => setTouched(true)}
                placeholder="Type or paste a password"
                className="input !pl-10 !pr-12 font-mono tracking-wide"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={256}
                aria-describedby="password-strength"
              />
              <button
                type="button"
                onClick={() => setVisible((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:text-slate-200"
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div id="password-strength" className="mt-4" aria-live="polite">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Strength</span>
                <span className="font-display text-sm font-semibold" style={{ color }}>
                  {password ? analysis.strength : "Waiting for input"}
                </span>
              </div>
              <div className="mt-2 flex gap-1.5">
                {Array.from({ length: segments }).map((_, index) => (
                  <div
                    key={index}
                    className="h-2 flex-1 rounded-full transition-all duration-500"
                    style={{ backgroundColor: password && index < filled ? color : "rgba(148,163,184,0.12)" }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{password ? analysis.verdict : "Nothing typed yet. This field stays on your device."}</span>
                <span className="font-mono">{password ? `${analysis.score}/100` : "—"}</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Length", value: mOrDash(touched, analysis.length), icon: KeyRound },
                { label: "Entropy", value: touched && password ? `${analysis.entropyBits} bits` : "—", icon: Fingerprint },
                { label: "Charset", value: touched && password ? `${analysis.charsetSize}` : "—", icon: Sparkles },
                { label: "Unique", value: touched && password ? `${analysis.uniqueChars}` : "—", icon: ShieldCheck },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    <item.icon className="h-3 w-3" /> {item.label}
                  </p>
                  <p className="mt-1 font-mono text-sm text-slate-200">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <p className="label">Demonstration passwords</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {STRENGTH_SAMPLES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setPassword(sample.value);
                      setVisible(true);
                      setTouched(true);
                    }}
                    className={cn(
                      "rounded-xl border p-3 text-left transition",
                      password === sample.value
                        ? "border-cyan-400/35 bg-cyan-400/[0.07]"
                        : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16]",
                    )}
                  >
                    <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-300">Demo</span>
                    <span className="mt-1 block text-xs font-medium text-slate-200">{sample.label}</span>
                    <span className="mt-1 block text-[10px] text-slate-500">{sample.note}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-slate-500">
                These demo strings are published examples, not real credentials. Never type a real password into a demo machine.
              </p>
            </div>
          </Panel>

          {password ? (
            <Panel>
              <h2 className="panel-title mb-3">Improvement plan</h2>
              <ul className="space-y-2">
                {analysis.suggestions.map((suggestion) => (
                  <li key={suggestion} className="flex gap-2.5 rounded-lg border border-cyan-400/15 bg-cyan-400/[0.04] p-3">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    <p className="text-[12px] leading-relaxed text-slate-300">{suggestion}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : (
            <Panel>
              <div className="space-y-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <p className="text-center text-[11px] text-slate-500">Analysis output appears here as you type.</p>
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-4">
          <Panel>
            <h2 className="panel-title mb-3">Estimated crack time</h2>
            {password ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-white/[0.06] bg-ink-900/50 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-slate-500">
                    <Clock className="h-3 w-3" /> Online throttled attack
                  </p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-100">{analysis.crackTimes.online}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">10 guesses per second</p>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-ink-900/50 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-slate-500">
                    <Clock className="h-3 w-3" /> Offline GPU attack
                  </p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-100">{analysis.crackTimes.offline}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">10 billion guesses per second</p>
                </div>
                <p className="text-[10px] leading-relaxed text-slate-500">
                  Estimates use entropy and known-pattern penalties. Real attackers also use breach lists, so treat these as optimistic.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Crack-time estimates appear after you type.</p>
            )}
          </Panel>

          <Panel>
            <h2 className="panel-title mb-3">Security checks</h2>
            <ul className="space-y-1.5">
              {analysis.checks.map((check) => (
                <li key={check.label} className="flex items-start gap-2.5 rounded-lg px-1 py-1.5">
                  {check.passed ? (
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-400/15">
                      <Check className="h-2.5 w-2.5 text-emerald-400" />
                    </span>
                  ) : (
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-rose-400/15">
                      <X className="h-2.5 w-2.5 text-rose-400" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className={cn("text-[11px]", check.passed ? "text-slate-300" : "text-slate-400")}>{check.label}</p>
                    {!check.passed && <p className="text-[10px] text-slate-500">{check.hint}</p>}
                  </div>
                </li>
              ))}
            </ul>
            {password && analysis.hasCommonPattern && (
              <p className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] p-2.5 text-[10px] leading-relaxed text-rose-200/80">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> A known pattern was detected. Pattern-aware attacks recover these quickly.
              </p>
            )}
          </Panel>

          <Panel className="!p-4">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> What is checked
            </p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-500">
              <li>· Length, character classes and unique characters</li>
              <li>· Common password list (local, ~200 entries)</li>
              <li>· Keyboard and alphabet sequences</li>
              <li>· Repeats, leetspeak and date patterns</li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function mOrDash(touched: boolean, value: number): string {
  return touched ? String(value) : "—";
}
