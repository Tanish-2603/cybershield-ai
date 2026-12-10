import { useRef, useState } from "react";
import { EyeOff, Link2, Loader2, RotateCcw, ScanLine, Search, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import type { Assessment } from "../lib/types";
import { URL_SAMPLES } from "../lib/samples";
import { cn } from "../lib/utils";
import { DemoButton, ErrorBox, Notice, PageHeader, Panel } from "../components/ui";
import ScanResult from "../components/ScanResult";

const STAGES = ["Validate input", "Parse host structure", "Score indicators", "Explain evidence"];

export default function UrlScanner() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<Assessment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  const startStages = () => {
    setStage(0);
    timers.current = STAGES.map((_, index) =>
      window.setTimeout(() => setStage(index), 220 + index * 420),
    );
  };

  const stopStages = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const value = url.trim();

    if (!value) {
      setError("Enter a URL to analyse.");
      inputRef.current?.focus();
      return;
    }
    if (/\s/.test(value)) {
      setError("A URL cannot contain spaces. Remove them and try again.");
      return;
    }
    if (value.length > 2048) {
      setError("This URL is longer than the 2048-character limit.");
      return;
    }

    setLoading(true);
    setResult(null);
    startStages();
    try {
      const assessment = await api.scanUrl(value);
      setResult(assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The URL could not be analysed.");
    } finally {
      stopStages();
      setLoading(false);
    }
  };

  const reset = () => {
    setUrl("");
    setResult(null);
    setError("");
    inputRef.current?.focus();
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Detection module"
        title="AI-Powered URL Scanner"
        description="Inspect a link for lookalike domains, Punycode, shorteners, redirects and payload delivery — purely from its text."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
            <EyeOff className="h-3.5 w-3.5" /> Never visits the link
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel>
          <form onSubmit={submit} noValidate>
            <label htmlFor="url-input" className="label">Suspicious URL</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="url-input"
                  ref={inputRef}
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://example.com/login"
                  className="input !pl-10 font-mono !text-[13px]"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={2048}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "url-error" : undefined}
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 sm:!px-6" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {loading ? "Analyzing" : "Analyze URL"}
              </button>
              {(result || url) && !loading && (
                <button type="button" onClick={reset} className="btn-ghost shrink-0 !px-3" aria-label="Reset form">
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">Accepted: any http(s) URL or bare domain. Max 2048 characters.</p>
              <DemoButton
                onClick={() => setUrl(URL_SAMPLES[0].value)}
                label="Load phishing demo URL"
              />
            </div>

            {error && <div id="url-error" className="mt-4"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}
          </form>

          <div className="mt-5 border-t border-white/[0.06] pt-4">
            <p className="label">Demonstration scenarios</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {URL_SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setUrl(sample.value);
                    setError("");
                  }}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    url === sample.value
                      ? "border-cyan-400/35 bg-cyan-400/[0.07]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16]",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-300">
                    Demo
                  </span>
                  <span className="mt-1 block text-xs font-medium text-slate-200">{sample.label}</span>
                  <span className="mt-1 block text-[10px] leading-relaxed text-slate-500">{sample.note}</span>
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h2 className="panel-title">Safety model</h2>
            <ul className="mt-3 space-y-3">
              {[
                ["No network request", "The engine never resolves, fetches or screenshots the host."],
                ["No credentials needed", "You paste text; the tool does no authentication."],
                ["Explainable output", "Every point of risk maps to a named indicator."],
              ].map(([title, text]) => (
                <li key={title} className="flex gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Notice tone="warning">
                HTTPS alone does not prove a site is safe. Certificate and reputation checks are outside this prototype.
              </Notice>
            </div>
          </Panel>

          {loading && (
            <Panel>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                <ScanLine className="h-3.5 w-3.5 animate-pulse" /> Engine running
              </div>
              <ol className="mt-3 space-y-2">
                {STAGES.map((label, index) => (
                  <li key={label} className="flex items-center gap-2 text-[11px]">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        index < stage ? "bg-emerald-400" : index === stage ? "bg-cyan-300 animate-pulse" : "bg-slate-700",
                      )}
                    />
                    <span className={index <= stage ? "text-slate-300" : "text-slate-600"}>{label}</span>
                  </li>
                ))}
              </ol>
              <div className="relative mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="absolute inset-y-0 w-1/3 animate-[shimmer_1.6s_linear_infinite] bg-gradient-to-r from-transparent via-cyan-400 to-transparent" style={{ backgroundSize: "200% 100%" }} />
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="scan-radar h-12 w-12 shrink-0" />
                <p className="text-[10px] leading-relaxed text-slate-400">
                  The engine parses and scores the text. The result appears as soon as the API replies.
                </p>
              </div>
            </Panel>
          )}
        </div>
      </div>

      {result && (
        <div className="mt-5">
          <ScanResult result={result} />
        </div>
      )}
    </div>
  );
}
