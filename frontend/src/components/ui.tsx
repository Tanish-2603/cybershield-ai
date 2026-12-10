import { useId, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { Assessment, Indicator, Severity } from "../lib/types";
import { categoryMeta, cn, formatDate, severityColor, severityStyles } from "../lib/utils";
import { useState } from "react";

export function Panel({
  children,
  className,
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return <div className={cn("glass p-5 sm:p-6", hover && "glass-hover", className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300/80">
          <span className="h-px w-6 bg-cyan-300/50" />
          {eyebrow}
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function SeverityPill({ severity, className }: { severity: Severity; className?: string }) {
  const style = severityStyles[severity] ?? severityStyles.LOW;
  return (
    <span className={cn("chip", style.bg, style.border, style.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {severity}
    </span>
  );
}

export function ScoreGauge({
  score,
  severity,
  size = 232,
  caption,
}: {
  score: number;
  severity: Severity;
  size?: number;
  caption?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const radius = 88;
  const circumference = Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const color = severityColor(score);

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 220 132" className="w-full" role="img" aria-label={`Risk score ${score} out of 100, ${severity}`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity="0.55" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <path
          d="M 22 116 A 88 88 0 0 1 198 116"
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M 22 116 A 88 88 0 0 1 198 116"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={`${circumference * progress} ${circumference}`}
          style={{ transition: "stroke-dasharray 900ms cubic-bezier(0.22,1,0.36,1)", filter: `drop-shadow(0 0 8px ${color}55)` }}
        />
        <text x="110" y="92" textAnchor="middle" className="fill-white" style={{ fontSize: 44, fontWeight: 600, fontFamily: "Space Grotesk, sans-serif" }}>
          {score}
        </text>
        <text x="110" y="112" textAnchor="middle" style={{ fontSize: 10, letterSpacing: 3, fill: "#94a3b8", fontFamily: "Inter, sans-serif" }}>
          RISK / 100
        </text>
      </svg>
      <div className="mt-1 flex flex-col items-center gap-1.5">
        <SeverityPill severity={severity} />
        {caption && <p className="text-center text-[11px] text-slate-500">{caption}</p>}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "cyan",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: "cyan" | "violet" | "rose" | "emerald" | "amber";
}) {
  const accents: Record<string, string> = {
    cyan: "from-cyan-400/20 to-cyan-400/0 text-cyan-300",
    violet: "from-violet-400/20 to-violet-400/0 text-violet-300",
    rose: "from-rose-400/20 to-rose-400/0 text-rose-300",
    emerald: "from-emerald-400/20 to-emerald-400/0 text-emerald-300",
    amber: "from-amber-400/20 to-amber-400/0 text-amber-300",
  };
  return (
    <div className="glass glass-hover relative h-full overflow-hidden p-5">
      <div className={cn("pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br blur-2xl", accents[accent])} />
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
        <span className={cn("rounded-lg border border-white/10 bg-white/[0.04] p-1.5", accents[accent].split(" ").pop())}>{icon}</span>
      </div>
      <p className="mt-4 font-display text-3xl font-semibold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-14 text-center">
      <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-cyan-300">{icon}</div>
      <h3 className="font-display text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBox({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss error" className="text-rose-300/70 hover:text-rose-200">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "warning" }) {
  const tones = {
    info: "border-cyan-400/20 bg-cyan-400/[0.06] text-cyan-100/90",
    success: "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-100/90",
    warning: "border-amber-400/25 bg-amber-400/[0.06] text-amber-100/90",
  };
  const Icon = tone === "warning" ? AlertTriangle : tone === "success" ? Check : Info;
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed", tones[tone])}>
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-300" role="status" aria-live="polite">
      <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />
      {label}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-white/[0.05]", className)} />;
}

export function GroupBadge({ group }: { group: string }) {
  const colors: Record<string, string> = {
    domain: "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
    transport: "border-sky-400/25 bg-sky-400/10 text-sky-200",
    obfuscation: "border-violet-400/25 bg-violet-400/10 text-violet-200",
    structure: "border-slate-400/25 bg-slate-400/10 text-slate-300",
    content: "border-rose-400/25 bg-rose-400/10 text-rose-200",
    link: "border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-200",
    pressure: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    financial: "border-orange-400/25 bg-orange-400/10 text-orange-200",
    identity: "border-violet-400/25 bg-violet-400/10 text-violet-200",
    hygiene: "border-slate-400/25 bg-slate-400/10 text-slate-300",
  };
  return (
    <span className={cn("rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", colors[group] ?? colors.structure)}>
      {group}
    </span>
  );
}

export function IndicatorList({ indicators }: { indicators: Indicator[] }) {
  const [showAll, setShowAll] = useState(false);
  const applied = indicators.filter((item) => item.applied > 0);
  const capped = indicators.filter((item) => item.applied === 0);
  const shown = showAll ? indicators : applied;

  if (indicators.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4 text-sm text-emerald-100/90">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4" /> No weighted indicator matched
        </div>
        <p className="mt-1 text-xs text-emerald-100/70">
          That is a low-risk signal, not proof of safety. Continue normal caution.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {shown.map((item, index) => (
        <div
          key={`${item.id}-${index}`}
          className="group animate-rise-in rounded-xl border border-white/[0.06] bg-ink-900/50 p-3.5 transition hover:border-white/[0.12]"
          style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <GroupBadge group={item.group} />
            <p className="flex-1 text-sm font-medium text-slate-100">{item.label}</p>
            <span className={cn("font-mono text-[11px]", item.applied > 0 ? "text-cyan-300" : "text-slate-500 line-through")}>
              +{item.applied}
              <span className="text-slate-600"> / {item.weight}</span>
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.detail}</p>
          {item.weight > 0 && (
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400/70 to-violet-400/80 transition-all duration-700"
                style={{ width: `${Math.min(100, (item.applied / Math.max(item.weight, 1)) * 100)}%` }}
              />
            </div>
          )}
        </div>
      ))}
      {capped.length > 0 && (
        <button
          onClick={() => setShowAll((value) => !value)}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/[0.06] py-2 text-[11px] text-slate-400 transition hover:text-slate-200"
        >
          {showAll ? "Hide" : "Show"} {capped.length} capped signal{capped.length === 1 ? "" : "s"}
          <ChevronDown className={cn("h-3 w-3 transition", showAll && "rotate-180")} />
        </button>
      )}
    </div>
  );
}

export function RecommendationList({ items }: { items: string[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 24)}`} className="flex gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-cyan-400/15 font-mono text-[10px] font-semibold text-cyan-300">
            {index + 1}
          </span>
          <p className="text-[13px] leading-relaxed text-slate-300">{item}</p>
        </li>
      ))}
    </ol>
  );
}

export function MetaRows({ meta }: { meta: Record<string, unknown> }) {
  const entries = Object.entries(meta).filter(([key]) => !["notes"].includes(key));
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <div key={key} className="min-w-0 border-b border-white/[0.05] pb-2">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {key.replace(/_/g, " ")}
          </dt>
          <dd className="mt-0.5 break-words text-xs text-slate-300">
            {typeof value === "object"
              ? Array.isArray(value)
                ? value.length
                  ? value.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(", ")
                  : "none"
                : JSON.stringify(value)
              : String(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
      type="button"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function DemoButton({ onClick, label = "Load demo" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-300 transition hover:text-violet-200">
      <Sparkles className="h-3 w-3" />
      {label}
    </button>
  );
}

export function DownloadMenu({
  onMarkdown,
  onJson,
  onPrint,
}: {
  onMarkdown: () => void;
  onJson: () => void;
  onPrint: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} className="btn-primary" aria-expanded={open}>
        <Download className="h-4 w-4" /> Export report <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-white/10 bg-ink-800 p-1.5 shadow-panel">
            {[
              { label: "Markdown (.md)", action: onMarkdown },
              { label: "JSON (.json)", action: onJson },
              { label: "Print / Save PDF", action: onPrint },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.action();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                <ArrowRight className="h-3 w-3 text-cyan-300" /> {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function ResultHeader({ result, onDownload }: { result: Assessment; onDownload?: ReactNode }) {
  const meta = categoryMeta[result.category] ?? { label: result.category, accent: "text-cyan-300" };
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("chip border-white/10 bg-white/[0.05]", meta.accent)}>{meta.label} scan</span>
          <SeverityPill severity={result.severity} />
          <span className="text-[11px] text-slate-500">{formatDate(result.created_at)}</span>
        </div>
        <p className="mt-2 break-all font-mono text-xs text-slate-400">{result.label}</p>
      </div>
      {onDownload}
    </div>
  );
}
