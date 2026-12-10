import { useState } from "react";
import { CheckCircle2, Circle, ShieldCheck, Target } from "lucide-react";
import type { PostureData } from "../lib/types";
import { api } from "../lib/api";
import { cn } from "../lib/utils";

export default function PostureCard({
  data,
  onUpdate,
  compact = false,
}: {
  data: PostureData;
  onUpdate: (next: PostureData) => void;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const toggle = async (key: string, completed: boolean) => {
    setBusy(key);
    setError("");
    try {
      const next = await api.setPosture(key, completed);
      onUpdate(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the checklist.");
    } finally {
      setBusy(null);
    }
  };

  const items = compact ? data.items.slice(0, 4) : data.items;

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-cyan-300" /> Personal Security Posture
          </h2>
          <p className="mt-1 text-xs text-slate-400">{data.completed} of {data.total} baseline controls complete</p>
        </div>
        <div className="relative grid h-14 w-14 shrink-0 place-items-center">
          <svg viewBox="0 0 44 44" className="h-14 w-14 -rotate-90" aria-hidden>
            <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="4" />
            <circle
              cx="22" cy="22" r="18" fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round"
              strokeDasharray={`${(data.percent / 100) * 113.1} 113.1`}
              style={{ transition: "stroke-dasharray 600ms ease" }}
            />
          </svg>
          <span className="absolute font-mono text-[11px] font-semibold text-cyan-200">{data.percent}%</span>
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={busy === item.key}
            onClick={() => toggle(item.key, !item.completed)}
            className={cn(
              "flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition",
              item.completed
                ? "border-emerald-400/20 bg-emerald-400/[0.05]"
                : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.14]",
              busy === item.key && "opacity-60",
            )}
            aria-pressed={item.completed}
          >
            {item.completed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
            )}
            <span className="min-w-0 flex-1">
              <span className={cn("block text-xs font-medium", item.completed ? "text-emerald-100/80 line-through" : "text-slate-200")}>
                {item.title}
              </span>
              {!compact && <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{item.description}</span>}
            </span>
            <span className="shrink-0 rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] uppercase text-slate-500">
              {item.effort}
            </span>
          </button>
        ))}
      </div>

      {error && <p className="mt-2 text-[11px] text-rose-300">{error}</p>}

      <div className="mt-4 rounded-lg border border-violet-400/15 bg-violet-400/[0.05] p-3">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200/80">
          <Target className="h-3 w-3" /> Next focus
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{data.guidance}</p>
      </div>
    </div>
  );
}
