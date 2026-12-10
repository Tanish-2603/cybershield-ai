import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Filter, Loader2, RefreshCw, Search, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import type { Assessment, Category, Severity } from "../lib/types";
import { categoryMeta, cn, formatDate, severityStyles } from "../lib/utils";
import { EmptyState, ErrorBox, PageHeader, Panel, SeverityPill, Skeleton } from "../components/ui";

const CATEGORIES: (Category | "all")[] = ["all", "url", "message", "file"];
const SEVERITIES: (Severity | "all")[] = ["all", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function History() {
  const [items, setItems] = useState<Assessment[]>([]);
  const [category, setCategory] = useState<Category | "all">("all");
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.scans({ category, severity, limit: 200, q: search });
      setItems(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load scan history.");
    } finally {
      setLoading(false);
    }
  }, [category, severity, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const clearAll = async () => {
    setClearing(true);
    try {
      await api.clearScans();
      setConfirmClear(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear history.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Audit trail"
        title="Scan History"
        description="A privacy-preserving record of every assessment. Labels and indicators are stored; raw messages and file bytes are not."
        actions={
          <>
            <button onClick={load} className="btn-ghost !py-2" disabled={loading}>
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> Refresh
            </button>
            <button onClick={() => setConfirmClear(true)} className="btn-danger !py-2" disabled={items.length === 0}>
              <Trash2 className="h-4 w-4" /> Clear history
            </button>
          </>
        }
      />

      {error && <div className="mb-4"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

      {confirmClear && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-rose-100">Delete all stored scans?</p>
            <p className="text-xs text-rose-200/70">This cannot be undone. Your posture checklist is kept.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setConfirmClear(false)} className="btn-ghost !py-2 !text-xs">Cancel</button>
            <button onClick={clearAll} disabled={clearing} className="btn-danger !py-2 !text-xs">
              {clearing && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Delete permanently
            </button>
          </div>
        </div>
      )}

      <Panel className="!p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Filters
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search target or threat…"
                aria-label="Search scan history"
                maxLength={120}
                className="input !w-56 !py-1.5 !pl-8 !text-[11px]"
              />
            </div>
            <div className="flex rounded-lg border border-white/10 p-0.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[11px] font-medium capitalize transition",
                    category === item ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-slate-200",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="flex rounded-lg border border-white/10 p-0.5">
              {SEVERITIES.map((item) => (
                <button
                  key={item}
                  onClick={() => setSeverity(item)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition",
                    severity === item ? "bg-violet-400/15 text-violet-200" : "text-slate-400 hover:text-slate-200",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <div className="mt-4">
        {loading && items.length === 0 ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Filter className="h-5 w-5" />}
            title="No scans match these filters"
            description={search ? `No record matches “${search}”. Change the search or clear the filters.` : "Change the filters, or run a new assessment to fill the history."}
            action={<Link to="/url-scanner" className="btn-primary !py-2">Run a scan</Link>}
          />
        ) : (
          <Panel className="!p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-white/[0.02]">
                  <tr className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
                    <th className="px-4 py-3 font-medium">Target</th>
                    <th className="px-4 py-3 font-medium">Module</th>
                    <th className="px-4 py-3 font-medium">Risk</th>
                    <th className="px-4 py-3 font-medium">Severity</th>
                    <th className="px-4 py-3 font-medium">Indicators</th>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 text-right font-medium">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((scan) => (
                    <tr key={scan.id} className="border-t border-white/[0.05] transition hover:bg-white/[0.02]">
                      <td className="max-w-[280px] px-4 py-3">
                        <p className="truncate text-xs text-slate-200" title={scan.label}>{scan.label}</p>
                        <p className="truncate text-[10px] text-slate-500">{scan.threat_category}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("text-[10px] font-semibold uppercase tracking-wider", categoryMeta[scan.category]?.accent)}>
                          {categoryMeta[scan.category]?.label ?? scan.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1 w-14 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${scan.risk_score}%`, backgroundColor: severityStyles[scan.severity].hex }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-300">{scan.risk_score}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><SeverityPill severity={scan.severity} /></td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                        {scan.indicators.filter((item) => item.applied > 0).length}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">{formatDate(scan.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/passport?scan=${scan.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200"
                        >
                          Open <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3 text-[11px] text-slate-500">
              <span>{items.length} record{items.length === 1 ? "" : "s"} shown</span>
              <span>Newest first · stored in SQLite</span>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
