import { useCallback, useEffect, useState } from "react";
import {
  BrainCircuit,
  Database,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { api } from "../lib/api";
import type { AppConfig, PostureData } from "../lib/types";
import { cn } from "../lib/utils";
import { ErrorBox, Notice, PageHeader, Panel, Skeleton } from "../components/ui";

export default function Settings() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [posture, setPosture] = useState<PostureData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmHistory, setConfirmHistory] = useState(false);
  const [confirmPosture, setConfirmPosture] = useState(false);

  const load = useCallback(async () => {
    try {
      const [configData, postureData] = await Promise.all([api.config(), api.posture()]);
      setConfig(configData);
      setPosture(postureData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settings.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const clearHistory = async () => {
    setBusy("history");
    setError("");
    try {
      await api.clearScans();
      setConfirmHistory(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear scan history.");
    } finally {
      setBusy(null);
    }
  };

  const resetPosture = async () => {
    if (!posture) return;
    setBusy("posture");
    setError("");
    try {
      for (const item of posture.items.filter((i) => i.completed)) {
        await api.setPosture(item.key, false);
      }
      setPosture(await api.posture());
      setConfirmPosture(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the checklist.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Control plane"
        title="Settings & Privacy"
        description="Check the engine configuration, review what is stored, and delete local data."
        actions={
          <button onClick={load} className="btn-ghost !py-2">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      {error && <div className="mb-4"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <BrainCircuit className="h-4 w-4 text-violet-300" /> AI assistant engine
          </h2>
          {config ? (
            <>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                <div>
                  <p className="text-xs font-medium text-slate-200">
                    {config.ai.cloud_enabled ? "Cloud AI enabled" : "Local knowledge base only"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {config.ai.cloud_enabled
                      ? `Provider ${config.ai.provider} · model ${config.ai.model}`
                      : "No external call is made. Answers come from a reviewed rule-based knowledge base."}
                  </p>
                </div>
                <span
                  className={cn(
                    "h-2.5 w-2.5 shrink-0 rounded-full",
                    config.ai.cloud_enabled ? "bg-emerald-400" : "bg-slate-600",
                  )}
                />
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  <KeyRound className="h-3 w-3" /> Enable a model (optional)
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  Set these variables in <code className="rounded bg-white/[0.06] px-1 font-mono text-[10px]">backend/.env</code>,
                  then restart the API. Keys stay server-side and are never sent to the browser.
                </p>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-black/40 p-2.5 font-mono text-[10px] leading-relaxed text-cyan-200/80">{`AI_API_KEY=your_key_here
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
ALLOW_CLOUD_AI=true`}</pre>
                <p className="mt-2 text-[10px] text-slate-500">
                  Any OpenAI-compatible endpoint works. Without a key, the fallback is used and labelled on every answer.
                </p>
              </div>
            </>
          ) : (
            <Skeleton className="mt-3 h-40" />
          )}
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Server className="h-4 w-4 text-cyan-300" /> Runtime limits
          </h2>
          {config ? (
            <div className="mt-3 space-y-2">
              {[
                ["Engine version", config.version],
                ["Upload limit", `${config.limits.max_upload_mb} MB per file`],
                ["Write rate limit", `${config.limits.requests_per_minute_write} requests / minute / IP`],
                ["Read rate limit", `${config.limits.requests_per_minute_read} requests / minute / IP`],
                ["API docs", `${api.base}/api/docs`],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.05] pb-2 text-[11px]">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-mono text-[10px] text-slate-300">{value}</span>
                </div>
              ))}
              <p className="pt-1 text-[10px] leading-relaxed text-slate-500">
                Rate limits are enforced by an in-memory sliding window. For production, move the limiter to Redis.
              </p>
            </div>
          ) : (
            <Skeleton className="mt-3 h-40" />
          )}
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Lock className="h-4 w-4 text-emerald-400" /> What is stored
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.06]">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-white/[0.03] text-[9px] uppercase tracking-[0.14em] text-slate-500">
                <tr><th className="px-3 py-2 font-medium">Data</th><th className="px-3 py-2 font-medium">Handling</th></tr>
              </thead>
              <tbody>
                {[
                  ["URL", "Host and path label + indicators. Query values abbreviated. Never fetched."],
                  ["Message", "Channel, length, indicators and up to 60 highlight phrases. Not the full text."],
                  ["File", "Name, size, SHA-256, detected type and findings. Bytes deleted after hashing."],
                  ["Password", "Never received. Analysis runs in this browser tab only."],
                  ["Chat", "Not stored. The API answers and forgets the request."],
                  ["Posture", "Six checklist booleans in SQLite."],
                ].map(([data, handling]) => (
                  <tr key={data} className="border-t border-white/[0.05] align-top">
                    <td className="px-3 py-2.5 font-medium text-slate-200">{data}</td>
                    <td className="px-3 py-2.5 leading-relaxed text-slate-400">{handling}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <Notice tone="success">
              No cookies, no analytics, no localStorage identifiers, no third-party scripts. The only persistence is the local SQLite database.
            </Notice>
          </div>
        </Panel>

        <Panel>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Database className="h-4 w-4 text-amber-300" /> Data controls
          </h2>
          <p className="mt-1 text-xs text-slate-500">Delete data immediately. Deletions are not reversible.</p>

          <div className="mt-4 space-y-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-200">Scan history</p>
                  <p className="text-[11px] text-slate-500">Removes all stored assessments and passports.</p>
                </div>
                {confirmHistory ? (
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmHistory(false)} className="btn-ghost !py-1.5 !px-2.5 !text-[11px]">Cancel</button>
                    <button onClick={clearHistory} disabled={busy === "history"} className="btn-danger !py-1.5 !px-2.5 !text-[11px]">
                      {busy === "history" && <Loader2 className="h-3 w-3 animate-spin" />} Confirm
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmHistory(true)} className="btn-danger !py-1.5 !px-2.5 !text-[11px]">
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-200">Posture checklist</p>
                  <p className="text-[11px] text-slate-500">
                    {posture ? `${posture.completed} of ${posture.total} items complete.` : "Loading…"}
                  </p>
                </div>
                {confirmPosture ? (
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmPosture(false)} className="btn-ghost !py-1.5 !px-2.5 !text-[11px]">Cancel</button>
                    <button onClick={resetPosture} disabled={busy === "posture"} className="btn-danger !py-1.5 !px-2.5 !text-[11px]">
                      {busy === "posture" && <Loader2 className="h-3 w-3 animate-spin" />} Confirm
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmPosture(true)} className="btn-ghost !py-1.5 !px-2.5 !text-[11px]">Reset</button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              <ShieldCheck className="h-3 w-3" /> Application security
            </p>
            <ul className="mt-2 grid gap-1.5 text-[10px] leading-relaxed text-slate-500">
              <li>· Parameterised SQLAlchemy queries; no string-built SQL.</li>
              <li>· Strict CORS allowlist and security headers on every API response.</li>
              <li>· Rate limiting per IP on read and write endpoints.</li>
              <li>· Pydantic input limits; control characters rejected.</li>
              <li>· Uploads validated by type and size, then hashed in memory.</li>
              <li>· Error responses never include stack traces or secrets.</li>
              <li>· React escapes output; the passport HTML escapes stored labels.</li>
            </ul>
          </div>
        </Panel>
      </div>

      <div className="mt-4">
        <Notice tone="warning">
          This is a prototype. Do not use it as the only control for a real security decision, and do not deploy it with the
          default SQLite file on a public host without extra hardening.
        </Notice>
      </div>
    </div>
  );
}
