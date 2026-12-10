import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Gauge, ListChecks, ShieldAlert } from "lucide-react";
import type { Assessment } from "../lib/types";
import { categoryMeta, cn, formatDate } from "../lib/utils";
import {
  IndicatorList,
  MetaRows,
  Panel,
  RecommendationList,
  ScoreGauge,
  SeverityPill,
} from "./ui";

export default function ScanResult({ result, extra }: { result: Assessment; extra?: ReactNode }) {
  const meta = categoryMeta[result.category] ?? { label: result.category, accent: "text-cyan-300" };
  const applied = result.indicators.filter((item) => item.applied > 0);

  return (
    <div className="space-y-4">
      <div aria-live="polite" className="sr-only">
        Analysis complete. {result.severity} severity, risk score {result.risk_score} out of 100.
        {applied.length} weighted indicators. {result.recommendations.length} recommended actions.
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("chip border-white/10 bg-white/[0.05]", meta.accent)}>{meta.label} scan</span>
          <SeverityPill severity={result.severity} />
          <span className="text-[11px] text-slate-500">{formatDate(result.created_at)}</span>
        </div>
        <Link
          to={`/passport?scan=${result.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200"
        >
          Open Risk Passport <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      <Panel className="!p-0 overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.05] bg-ink-900/40 p-4">
            <ScoreGauge
              score={result.risk_score}
              severity={result.severity}
              caption={`${applied.length} weighted indicator${applied.length === 1 ? "" : "s"}`}
            />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Threat classification</p>
            <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-white">{result.threat_category}</h2>
            <p className="mt-2 break-all font-mono text-[11px] text-slate-500">{result.label}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">{result.summary}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <Gauge className="h-3 w-3" /> Confidence
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-white">{result.confidence}%</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" style={{ width: `${result.confidence}%` }} />
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <ListChecks className="h-3 w-3" /> Signals
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-white">{applied.length}</p>
                <p className="mt-1 text-[10px] text-slate-500">applied after group caps</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <ShieldAlert className="h-3 w-3" /> Action
                </p>
                <p className="mt-1 text-xs font-semibold text-white">
                  {result.severity === "LOW" ? "Stay cautious" : result.severity === "MEDIUM" ? "Verify first" : "Do not engage"}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">see recommendations below</p>
              </div>
            </div>
          </div>
        </div>
        {extra && <div className="border-t border-white/[0.06] px-5 py-5 sm:px-6">{extra}</div>}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="panel-title">Detected indicators</h3>
            <span className="font-mono text-[10px] text-slate-500">{result.indicators.length} checked</span>
          </div>
          <IndicatorList indicators={result.indicators} />
        </Panel>

        <Panel>
          <h3 className="panel-title mb-3">Recommended safety actions</h3>
          <RecommendationList items={result.recommendations} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h3 className="panel-title mb-3">Inspection metadata</h3>
          <MetaRows meta={result.meta} />
          {Array.isArray(result.meta.notes) && result.meta.notes.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-lg bg-white/[0.02] p-3">
              {(result.meta.notes as string[]).map((note) => (
                <li key={note} className="text-[11px] leading-relaxed text-slate-500">· {note}</li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <h3 className="panel-title mb-3">Analysis methodology</h3>
          <ol className="space-y-2">
            {result.methodology.map((step, index) => (
              <li key={index} className="flex gap-2.5 text-[11px] leading-relaxed text-slate-400">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-white/[0.05] font-mono text-[9px] text-cyan-300">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-3 py-2 text-[10px] leading-relaxed text-amber-200/70">
            Confidence reflects signal breadth, not a probability of malice. Use a second source before high-impact decisions.
          </p>
        </Panel>
      </div>
    </div>
  );
}
