import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileSearch,
  FileText,
  Loader2,
  ShieldAlert,
  UploadCloud,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import type { AppConfig, Assessment } from "../lib/types";
import { DEMO_FILE_CONTENT } from "../lib/samples";
import { cn } from "../lib/utils";
import { CopyButton, ErrorBox, Notice, PageHeader, Panel } from "../components/ui";
import ScanResult from "../components/ScanResult";

const ALLOWED = ["pdf", "png", "jpg", "jpeg", "gif", "webp", "txt", "csv", "json", "md", "docx", "xlsx", "pptx", "zip", "log"];
const BLOCKED = ["exe", "scr", "msi", "bat", "cmd", "vbs", "js", "ps1", "hta", "apk", "jar", "dll", "sh"];

function extensionOf(name: string): string {
  return name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
}

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FileScanner() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Assessment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const maxMb = config?.limits.max_upload_mb ?? 5;

  useEffect(() => {
    api.config().then(setConfig).catch(() => undefined);
  }, []);

  const pick = (candidate: File | undefined) => {
    setError("");
    setResult(null);
    if (!candidate) return;
    const ext = extensionOf(candidate.name);

    if (candidate.size === 0) {
      setError("This file is empty (0 bytes). Choose a file with content.");
      return;
    }
    if (candidate.size > maxMb * 1024 * 1024) {
      setError(`This file is ${humanSize(candidate.size)}. The demo limit is ${maxMb} MB.`);
      return;
    }
    if (BLOCKED.includes(ext)) {
      setError(`.${ext} files are blocked by policy and cannot be uploaded. Nothing was executed or stored.`);
      return;
    }
    if (ext && !ALLOWED.includes(ext)) {
      setError(`.${ext} is outside the demo allowlist. Allowed types: ${ALLOWED.join(", ")}.`);
      return;
    }
    setFile(candidate);
  };

  const scan = async () => {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const assessment = await api.scanFile(file);
      setResult(assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The file could not be inspected.");
    } finally {
      setLoading(false);
    }
  };

  const loadDemo = () => {
    const demo = new File([DEMO_FILE_CONTENT], "security-awareness-demo.txt", { type: "text/plain" });
    setFile(demo);
    setResult(null);
    setError("");
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Detection module"
        title="Secure File Scanner"
        description="Hash a file, validate its declared type and inspect its structure. The upload is held in memory only and never executed."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
            <EyeOff className="h-3.5 w-3.5" /> Memory-only inspection
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pick(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition",
              dragging ? "border-cyan-400/60 bg-cyan-400/[0.06]" : "border-white/15 bg-white/[0.015]",
            )}
          >
            <input
              ref={inputRef}
              id="file-input"
              type="file"
              className="sr-only"
              accept={ALLOWED.map((ext) => `.${ext}`).join(",")}
              onChange={(event) => pick(event.target.files?.[0])}
            />
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-cyan-300">
              <UploadCloud className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-100">Drop a file here, or choose one</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Max {maxMb} MB. Documents, images, archives and text files are accepted. Executables are blocked.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => inputRef.current?.click()} className="btn-ghost !py-2 !text-xs">
                <FileSearch className="h-3.5 w-3.5" /> Choose file
              </button>
              <button type="button" onClick={loadDemo} className="btn-ghost !py-2 !text-xs">
                <FileText className="h-3.5 w-3.5" /> Use safe demo file
              </button>
            </div>
          </div>

          {file && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-cyan-400/10 text-cyan-300">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-200">{file.name}</p>
                <p className="text-[10px] text-slate-500">
                  {humanSize(file.size)} · {file.type || "type not declared"} · never executed
                </p>
              </div>
              <button onClick={reset} className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-rose-300" aria-label="Remove file">
                <X className="h-3.5 w-3.5" />
              </button>
              <button onClick={scan} className="btn-primary !py-2 !text-xs" disabled={loading}>
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                {loading ? "Inspecting" : "Inspect file"}
              </button>
            </div>
          )}

          {error && <div className="mt-4"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

          <div className="mt-5 border-t border-white/[0.06] pt-4">
            <p className="label">Allowed extensions</p>
            <div className="flex flex-wrap gap-1.5">
              {ALLOWED.map((ext) => (
                <span key={ext} className="rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {ext}
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h2 className="panel-title">How the inspection works</h2>
            <ol className="mt-3 space-y-3">
              {[
                ["Validate", "Extension, size and declared type are checked before upload."],
                ["Hash", "SHA-256 is computed from the bytes in memory."],
                ["Inspect", "Magic bytes, entropy and archive entries are examined."],
                ["Report", "Findings are labelled heuristic, never 'confirmed malware'."],
              ].map(([title, text], index) => (
                <li key={title} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded bg-cyan-400/15 font-mono text-[9px] text-cyan-300">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-4">
              <Notice tone="warning">
                No antivirus signature database is used. A LOW score does not prove a file is clean.
              </Notice>
            </div>
          </Panel>

          <Panel className="!p-4">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Data handling
            </p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-500">
              <li>· Bytes are read in memory and freed after hashing.</li>
              <li>· Only metadata, hash and indicators are stored.</li>
              <li>· No archive is extracted to disk.</li>
              <li>· Uploaded content is never served back.</li>
            </ul>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] text-amber-200/60">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
              ZIP entries are listed, not extracted, to avoid path-traversal risk.
            </p>
          </Panel>
        </div>
      </div>

      {result && (
        <div className="mt-5">
          <ScanResult
            result={result}
            extra={
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">SHA-256 digest</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-cyan-200/90">{String(result.meta.sha256 ?? "—")}</p>
                </div>
                <CopyButton text={String(result.meta.sha256 ?? "")} label="Copy hash" />
              </div>
            }
          />
          <p className="mt-3 flex items-center gap-2 text-[10px] text-slate-500">
            <ShieldAlert className="h-3 w-3" /> Detection type: {String(result.meta.detection_type ?? "heuristic")}. This is not a malware confirmation.
          </p>
        </div>
      )}
    </div>
  );
}
