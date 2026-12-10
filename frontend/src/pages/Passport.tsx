import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  ChevronRight,
  FileBadge2,
  FileText,
  GitCompareArrows,
  Loader2,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { api } from "../lib/api";
import type { Assessment } from "../lib/types";
import { categoryMeta, cn, downloadText, formatDate, severityColor } from "../lib/utils";
import { passportFilename, passportJson, printPassport } from "../lib/passport";
import {
  DownloadMenu,
  EmptyState,
  ErrorBox,
  GroupBadge,
  PageHeader,
  Panel,
  RecommendationList,
  SeverityPill,
  Skeleton,
} from "../components/ui";

export default function Passport() {
  const [params, setParams] = useSearchParams();
  const [scans, setScans] = useState<Assessment[]>([]);
  const [report, setReport] = useState<Assessment | null>(null);
  const [markdown, setMarkdown] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState("");
  const selected = params.get("scan");

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const result = await api.scans({ limit: 100 });
      setScans(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load scans.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selected) {
      setReport(null);
      return;
    }
    let active = true;
    setLoadingReport(true);
    setError("");
    api.passport(selected)
      .then((data) => {
        if (!active) return;
        setReport(data.report);
        setMarkdown(data.markdown);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load that report."))
      .finally(() => active && setLoadingReport(false));
    return () => {
      active = false;
    };
  }, [selected]);

  const choose = (id: string) => setParams({ scan: id });

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Portable evidence"
        title="Cyber Risk Passport"
        description="A downloadable record of one assessment: score, evidence, explanation and safe actions. Passwords and raw payloads are excluded by design."
        actions={
          report ? (
            <DownloadMenu
              onMarkdown={() => downloadText(passportFilename(report, "md"), markdown)}
              onJson={() => downloadText(passportFilename(report, "json"), passportJson(report), "application/json")}
              onPrint={() => printPassport(report)}
            />
          ) : undefined
        }
      />

      {error && <div className="mb-4"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel className="!p-3 lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="panel-title">Select a scan</p>
            <span className="font-mono text-[10px] text-slate-500">{scans.length}</span>
          </div>
          {loadingList ? (
            <div className="space-y-2 p-1">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : scans.length === 0 ? (
            <p className="p-4 text-xs leading-relaxed text-slate-500">
              No scans yet. Run a URL, message or file scan to create your first passport.
            </p>
          ) : (
            <div className="space-y-1 p-1">
              {scans.map((scan) => (
                <button
                  key={scan.id}
                  onClick={() => choose(scan.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2.5 text-left transition",
                    selected === scan.id
                      ? "border-cyan-400/30 bg-cyan-400/[0.07]"
                      : "border-transparent hover:border-white/10 hover:bg-white/[0.03]",
                  )}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg font-mono text-[11px] font-semibold"
                    style={{ backgroundColor: `${severityColor(scan.risk_score)}1a`, color: severityColor(scan.risk_score) }}
                  >
                    {scan.risk_score}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] text-slate-200">{scan.label}</span>
                    <span className="block text-[10px] text-slate-500">
                      {categoryMeta[scan.category]?.label} · {formatDate(scan.created_at).split(",")[0]}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                </button>
              ))}
            </div>
          )}
        </Panel>

        <div>
          {!selected ? (
            <EmptyState
              icon={<FileBadge2 className="h-5 w-5" />}
              title="Choose a scan to build the passport"
              description="The passport shows the exact evidence table that produced the score, plus methodology and limitations for a reviewer."
              action={<Link to="/history" className="btn-ghost !py-2">Open scan history</Link>}
            />
          ) : loadingReport ? (
            <Skeleton className="h-[560px]" />
          ) : report ? (
            <Panel className="!p-0 overflow-hidden">
              <div className="relative overflow-hidden border-b border-white/[0.07] bg-gradient-to-br from-cyan-400/[0.07] via-transparent to-violet-500/[0.08] p-5 sm:p-6">
                <div className="pointer-events-none absolute inset-0 bg-dots opacity-20" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-ink-950">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-semibold tracking-wide text-white">CYBERSHIELD AI</p>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Cyber Risk Passport</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl font-semibold" style={{ color: severityColor(report.risk_score) }}>
                      {report.risk_score}
                      <span className="text-sm text-slate-500">/100</span>
                    </p>
                    <div className="mt-1 flex justify-end"><SeverityPill severity={report.severity} /></div>
                  </div>
                </div>
                <p className="relative mt-4 break-all font-mono text-[11px] text-slate-400">{report.label}</p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-white/[0.06] p-5 sm:grid-cols-4 sm:p-6">
                {[
                  { label: "Report ID", value: report.id.slice(0, 12) },
                  { label: "Category", value: categoryMeta[report.category]?.label ?? report.category },
                  { label: "Confidence", value: `${report.confidence}%` },
                  { label: "Timestamp", value: formatDate(report.created_at) },
                ].map((item) => (
                  <div key={item.label} className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">{item.label}</p>
                    <p className="mt-1 truncate text-xs text-slate-200" title={item.value}>{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                <div>
                  <h3 className="panel-title">Threat classification</h3>
                  <p className="mt-1.5 text-sm font-medium text-white">{report.threat_category}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{report.summary}</p>
                </div>

                <div>
                  <h3 className="panel-title mb-3">Evidence ledger</h3>
                  <div className="overflow-hidden rounded-xl border border-white/[0.06]">
                    {report.indicators.filter((i) => i.applied > 0).length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">No weighted indicator matched.</p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white/[0.03] text-[9px] uppercase tracking-[0.14em] text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-medium">Indicator</th>
                            <th className="hidden px-3 py-2 font-medium sm:table-cell">Group</th>
                            <th className="px-3 py-2 text-right font-medium">Applied</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.indicators.filter((i) => i.applied > 0).map((item) => (
                            <tr key={item.id} className="border-t border-white/[0.05] align-top">
                              <td className="px-3 py-2.5">
                                <p className="font-medium text-slate-200">{item.label}</p>
                                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{item.detail}</p>
                              </td>
                              <td className="hidden px-3 py-2.5 sm:table-cell"><GroupBadge group={item.group} /></td>
                              <td className="px-3 py-2.5 text-right font-mono text-cyan-300">+{item.applied}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="panel-title mb-3">Recommended actions</h3>
                  <RecommendationList items={report.recommendations} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="panel-title mb-2">Methodology</h3>
                    <ul className="space-y-1.5">
                      {report.methodology.map((step, index) => (
                        <li key={index} className="flex gap-2 text-[11px] leading-relaxed text-slate-400">
                          <GitCompareArrows className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400/70" />
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-3.5">
                    <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200/80">
                      <BadgeCheck className="h-3 w-3" /> Scope and limitations
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
                      <li>Heuristic assessment, not a malware verdict.</li>
                      <li>URLs were never opened or resolved.</li>
                      <li>Files were never executed or stored.</li>
                      <li>Passwords are never transmitted.</li>
                      <li>Verify high-impact findings with a second source.</li>
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                  <p className="flex items-center gap-1.5 text-[10px] text-slate-500">
                    <FileText className="h-3 w-3" /> Markdown and JSON export include the full evidence ledger.
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => printPassport(report)} className="btn-ghost !py-2 !text-xs">
                      <Printer className="h-3.5 w-3.5" /> Print / PDF
                    </button>
                    <button
                      onClick={() => downloadText(passportFilename(report, "md"), markdown)}
                      className="btn-primary !py-2 !text-xs"
                    >
                      {loadingReport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileBadge2 className="h-3.5 w-3.5" />}
                      Download passport
                    </button>
                  </div>
                </div>
              </div>
            </Panel>
          ) : (
            <EmptyState
              icon={<FileBadge2 className="h-5 w-5" />}
              title="Report unavailable"
              description="This scan may have been deleted. Choose another scan from the list."
            />
          )}
        </div>
      </div>

      {report && (
        <p className="mt-4 flex items-center gap-2 text-[10px] text-slate-600">
          <ShieldCheck className="h-3 w-3" /> Passport HTML is escaped before printing, so stored labels cannot inject markup.
        </p>
      )}
    </div>
  );
}
