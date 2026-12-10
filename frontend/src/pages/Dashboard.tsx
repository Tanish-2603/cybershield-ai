import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  FileSearch,
  Gauge,
  Link2,
  MailWarning,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import type { DashboardData, PostureData } from "../lib/types";
import { categoryMeta, cn, relativeTime, severityStyles } from "../lib/utils";
import {
  EmptyState,
  ErrorBox,
  PageHeader,
  Panel,
  SeverityPill,
  Skeleton,
  StatCard,
} from "../components/ui";
import { ActivityArea, CategoryBars, SeverityDonut } from "../components/charts";
import PostureCard from "../components/PostureCard";
import ThreatNetwork from "../components/ThreatNetwork";
import TiltCard from "../components/TiltCard";

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [posture, setPosture] = useState<PostureData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboard, postureData] = await Promise.all([api.dashboard(), api.posture()]);
      setData(dashboard);
      setPosture(postureData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Security operations"
        title="Threat Intelligence Dashboard"
        description="Every number here is calculated from your stored scans. No sample statistics, no invented detections."
        actions={
          <>
            <button onClick={load} className="btn-ghost !py-2" disabled={loading}>
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /> Refresh
            </button>
            <Link to="/url-scanner" className="btn-primary !py-2">
              <ScanLine className="h-4 w-4" /> New scan
            </Link>
          </>
        }
      />

      {error && (
        <div className="mb-5">
          <ErrorBox message={error} onDismiss={() => setError("")} />
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
          </div>
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-80 lg:col-span-8" />
            <Skeleton className="h-80 lg:col-span-4" />
          </div>
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <TiltCard><StatCard label="Total scans" value={data.total_scans} hint="Across all four modules" icon={<Activity className="h-4 w-4" />} /></TiltCard>
            <TiltCard intensity={5}>
              <StatCard
                label="Threats detected"
                value={data.threats_detected}
                hint="Score 50 or higher"
                icon={<ShieldAlert className="h-4 w-4" />}
                accent="rose"
              />
            </TiltCard>
            <TiltCard intensity={5}>
              <StatCard
                label="High-risk findings"
                value={data.high_risk}
                hint="HIGH or CRITICAL severity"
                icon={<Gauge className="h-4 w-4" />}
                accent="amber"
              />
            </TiltCard>
            <TiltCard intensity={5}>
              <StatCard
                label="Average risk score"
                value={data.total_scans ? `${data.average_score}/100` : "—"}
                hint="Mean of stored assessments"
                icon={<Sparkles className="h-4 w-4" />}
                accent="violet"
              />
            </TiltCard>
          </div>

          {data.total_scans === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={<ScanLine className="h-5 w-5" />}
                title="No scans yet — the dashboard is ready"
                description="Run your first assessment. Demo inputs are labelled and safe to use, so you can see the full pipeline in seconds."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link to="/url-scanner" className="btn-primary !py-2"><Link2 className="h-4 w-4" /> Scan a URL</Link>
                    <Link to="/phishing" className="btn-ghost !py-2"><MailWarning className="h-4 w-4" /> Test a message</Link>
                    <Link to="/file-scanner" className="btn-ghost !py-2"><FileSearch className="h-4 w-4" /> Inspect a file</Link>
                  </div>
                }
              />
            </div>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-12">
              <Panel className="lg:col-span-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="panel-title">Activity timeline</h2>
                    <p className="mt-1 text-xs text-slate-500">Last 7 days · scans and threat-level findings</p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-cyan-400" /> Scans</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-400" /> Threats</span>
                  </div>
                </div>
                <ActivityArea data={data.timeline} />
              </Panel>

              <Panel className="lg:col-span-4">
                <h2 className="panel-title">Severity distribution</h2>
                <p className="mt-1 text-xs text-slate-500">All stored assessments</p>
                <SeverityDonut data={data.severity_distribution} />
                <div className="grid grid-cols-2 gap-2">
                  {data.severity_distribution.map((item) => (
                    <div key={item.name} className="flex items-center justify-between rounded-lg border border-white/[0.05] px-2.5 py-1.5">
                      <span className={cn("text-[10px] font-semibold uppercase tracking-wider", severityStyles[item.name].text)}>
                        {item.name}
                      </span>
                      <span className="font-mono text-xs text-slate-300">{item.value}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-8">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="panel-title">Threat link map</h2>
                  <p className="mt-1 text-xs text-slate-500">Each node is a stored result. Hover or focus a node to inspect it.</p>
                </div>
                <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                  Live data
                </span>
              </div>
              <ThreatNetwork
                total={data.total_scans}
                categories={data.category_distribution}
                severities={data.severity_distribution}
              />
            </Panel>

            <Panel className="lg:col-span-4">
              <h2 className="panel-title">Reading the map</h2>
              <p className="mt-1 text-xs text-slate-500">Node size equals scan count. Colour equals severity for the outer nodes.</p>
              <div className="mt-4 space-y-2">
                {data.category_distribution.map((category) => (
                  <div key={category.name} className="flex items-center justify-between rounded-lg border border-white/[0.05] px-3 py-2">
                    <span className="text-[11px] text-slate-300">{categoryMeta[category.name]?.label ?? category.name}</span>
                    <span className="font-mono text-[11px] text-slate-400">{category.value} scans</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Severity split</p>
                <div className="mt-2 space-y-1.5">
                  {data.severity_distribution.map((severity) => {
                    const share = data.total_scans ? Math.round((severity.value / data.total_scans) * 100) : 0;
                    return (
                      <div key={severity.name} className="flex items-center gap-2">
                        <span className={cn("w-16 text-[9px] font-semibold uppercase tracking-wider", severityStyles[severity.name].text)}>
                          {severity.name}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: severityStyles[severity.name].hex }} />
                        </div>
                        <span className="w-8 text-right font-mono text-[10px] text-slate-500">{share}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-slate-500">
                Built only from your saved assessments. No reputation feed or third-party score is mixed in.
              </p>
            </Panel>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="panel-title">Recent assessments</h2>
                  <p className="mt-1 text-xs text-slate-500">Newest first</p>
                </div>
                <Link to="/history" className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200">
                  Full history <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {data.recent_scans.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-slate-500">
                  No recent scans.
                </p>
              ) : (
                <div className="-mx-2 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-2 pb-2 font-medium">Target</th>
                        <th className="px-2 pb-2 font-medium">Type</th>
                        <th className="px-2 pb-2 font-medium">Score</th>
                        <th className="px-2 pb-2 font-medium">Severity</th>
                        <th className="px-2 pb-2 text-right font-medium">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_scans.map((scan) => (
                        <tr key={scan.id} className="group border-t border-white/[0.05] transition hover:bg-white/[0.02]">
                          <td className="max-w-[240px] px-2 py-3">
                            <Link to={`/passport?scan=${scan.id}`} className="block truncate text-xs text-slate-200 group-hover:text-cyan-200" title={scan.label}>
                              {scan.label}
                            </Link>
                            <span className="block truncate text-[10px] text-slate-500">{scan.threat_category}</span>
                          </td>
                          <td className="px-2 py-3">
                            <span className={cn("text-[10px] font-semibold uppercase tracking-wider", categoryMeta[scan.category]?.accent)}>
                              {categoryMeta[scan.category]?.label ?? scan.category}
                            </span>
                          </td>
                          <td className="px-2 py-3 font-mono text-xs text-slate-300">{scan.risk_score}</td>
                          <td className="px-2 py-3"><SeverityPill severity={scan.severity} /></td>
                          <td className="px-2 py-3 text-right text-[11px] text-slate-500">{relativeTime(scan.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel className="lg:col-span-4">
              {posture ? <PostureCard data={posture} onUpdate={setPosture} compact /> : <Skeleton className="h-64" />}
            </Panel>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-4">
              <h2 className="panel-title">Top threat categories</h2>
              <p className="mt-1 text-xs text-slate-500">Findings at medium risk or above</p>
              <div className="mt-4 space-y-2">
                {data.top_threats.length === 0 ? (
                  <p className="text-xs text-slate-500">No medium-or-higher threat category yet.</p>
                ) : (
                  data.top_threats.map((threat, index) => (
                    <div key={threat.name} className="flex items-start gap-2.5 rounded-lg border border-white/[0.05] p-2.5">
                      <span className="mt-0.5 font-mono text-[10px] text-slate-600">0{index + 1}</span>
                      <p className="flex-1 text-[11px] leading-snug text-slate-300">{threat.name}</p>
                      <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">{threat.count}</span>
                    </div>
                  ))
                )}
              </div>
            </Panel>

            <Panel className="lg:col-span-4">
              <h2 className="panel-title">Scan mix</h2>
              <p className="mt-1 text-xs text-slate-500">Assessments by module</p>
              <CategoryBars data={data.category_distribution} />
            </Panel>

            <Panel className="lg:col-span-4">
              <h2 className="panel-title">Priority recommendations</h2>
              <p className="mt-1 text-xs text-slate-500">From your most recent findings</p>
              <div className="mt-4 space-y-2">
                {data.recommendations.length === 0 ? (
                  <p className="text-xs text-slate-500">Recommendations appear after your first scan.</p>
                ) : (
                  data.recommendations.slice(0, 4).map((rec) => (
                    <div key={rec.text} className="flex items-start gap-2 rounded-lg bg-white/[0.02] p-2.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                      <p className="text-[11px] leading-relaxed text-slate-300">{rec.text}</p>
                    </div>
                  ))
                )}
              </div>
            </Panel>
          </div>

          <p className="mt-4 flex items-center gap-2 text-[10px] text-slate-600">
            <Activity className="h-3 w-3" /> Analytics generated {relativeTime(data.generated_at)} from the local SQLite store.
          </p>
        </>
      ) : null}
    </div>
  );
}
