import { useMemo, useState } from "react";
import { Link2, Loader2, MailWarning, RotateCcw, Send, Smartphone } from "lucide-react";
import { api } from "../lib/api";
import type { Assessment, Highlight } from "../lib/types";
import { MESSAGE_SAMPLES } from "../lib/samples";
import { cn } from "../lib/utils";
import { DemoButton, ErrorBox, Notice, PageHeader, Panel } from "../components/ui";
import ScanResult from "../components/ScanResult";

type Channel = "email" | "sms" | "chat";

const CHANNELS: { value: Channel; label: string; icon: typeof Send }[] = [
  { value: "email", label: "Email", icon: Send },
  { value: "sms", label: "SMS", icon: Smartphone },
  { value: "chat", label: "Chat", icon: MailWarning },
];

const GROUP_STYLE: Record<string, string> = {
  pressure: "bg-amber-400/20 text-amber-100 decoration-amber-400/60",
  identity: "bg-violet-400/20 text-violet-100 decoration-violet-400/60",
  financial: "bg-orange-400/20 text-orange-100 decoration-orange-400/60",
  link: "bg-fuchsia-400/20 text-fuchsia-100 decoration-fuchsia-400/60",
  content: "bg-rose-400/20 text-rose-100 decoration-rose-400/60",
  hygiene: "bg-slate-400/20 text-slate-100 decoration-slate-400/60",
};

function HighlightedMessage({ text, highlights }: { text: string; highlights: Highlight[] }) {
  const segments = useMemo(() => {
    const sorted = [...highlights]
      .filter((h) => h.start >= 0 && h.end <= text.length && h.end > h.start)
      .sort((a, b) => a.start - b.start);
    const parts: { text: string; group?: string; key: string }[] = [];
    let cursor = 0;
    for (const highlight of sorted) {
      if (highlight.start < cursor) continue;
      if (highlight.start > cursor) {
        parts.push({ text: text.slice(cursor, highlight.start), key: `plain-${cursor}` });
      }
      parts.push({
        text: text.slice(highlight.start, highlight.end),
        group: highlight.group,
        key: `h-${highlight.start}-${highlight.end}`,
      });
      cursor = highlight.end;
    }
    if (cursor < text.length) parts.push({ text: text.slice(cursor), key: `tail-${cursor}` });
    return parts;
  }, [text, highlights]);

  return (
    <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.06] bg-ink-950/60 p-4 text-[13px] leading-relaxed text-slate-300">
      {segments.map((part) =>
        part.group ? (
          <mark
            key={part.key}
            className={cn("rounded px-0.5 underline decoration-2 underline-offset-2", GROUP_STYLE[part.group] ?? GROUP_STYLE.hygiene)}
            title={part.group}
          >
            {part.text}
          </mark>
        ) : (
          <span key={part.key}>{part.text}</span>
        ),
      )}
    </p>
  );
}

export default function PhishingDetector() {
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState<Channel>("email");
  const [scannedText, setScannedText] = useState("");
  const [result, setResult] = useState<Assessment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (message.trim().length < 5) {
      setError("Paste at least 5 characters so the analysis has something to read.");
      return;
    }
    if (message.length > 8000) {
      setError("The message is longer than the 8000-character limit.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const assessment = await api.scanMessage(message, channel);
      setScannedText(message);
      setResult(assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The message could not be analysed.");
    } finally {
      setLoading(false);
    }
  };

  const loadSample = (index: number) => {
    const sample = MESSAGE_SAMPLES[index];
    setMessage(sample.value);
    setChannel(sample.channel);
    setResult(null);
    setError("");
  };

  const reset = () => {
    setMessage("");
    setResult(null);
    setScannedText("");
    setError("");
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Detection module"
        title="Phishing Email & Message Detector"
        description="Find urgency pressure, credential harvesting, payment fraud and impersonation, with the exact phrases highlighted."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
            <Link2 className="h-3.5 w-3.5" /> Raw text is not stored
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel>
          <form onSubmit={submit} noValidate>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="message-input" className="label !mb-0">Suspicious message</label>
              <div className="flex rounded-lg border border-white/10 p-0.5">
                {CHANNELS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setChannel(item.value)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition",
                      channel === item.value ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-slate-200",
                    )}
                    aria-pressed={channel === item.value}
                  >
                    <item.icon className="h-3 w-3" /> {item.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="message-input"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={9}
              className="input resize-y !leading-relaxed"
              placeholder="Paste the full email, SMS or chat message here. Include links exactly as you received them."
              maxLength={8000}
              aria-invalid={Boolean(error)}
              aria-describedby="message-meta"
            />

            <div id="message-meta" className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className={cn("font-mono text-[10px]", message.length > 7800 ? "text-amber-300" : "text-slate-500")}>
                {message.length} / 8000 characters
              </span>
              <DemoButton onClick={() => loadSample(0)} label="Load phishing demo" />
            </div>

            {error && <div className="mt-3"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailWarning className="h-4 w-4" />}
                {loading ? "Analyzing message" : "Analyze message"}
              </button>
              {(message || result) && !loading && (
                <button type="button" onClick={reset} className="btn-ghost">
                  <RotateCcw className="h-4 w-4" /> Clear
                </button>
              )}
            </div>
          </form>

          <div className="mt-5 border-t border-white/[0.06] pt-4">
            <p className="label">Demonstration scenarios</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {MESSAGE_SAMPLES.map((sample, index) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => loadSample(index)}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-left transition hover:border-white/[0.16]"
                >
                  <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-300">Demo</span>
                  <span className="mt-1 block text-xs font-medium text-slate-200">{sample.label}</span>
                  <span className="mt-1 block text-[10px] text-slate-500">Channel: {sample.channel}</span>
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h2 className="panel-title">Highlight legend</h2>
            <div className="mt-3 space-y-2">
              {Object.entries(GROUP_STYLE).map(([group, style]) => (
                <div key={group} className="flex items-center gap-2">
                  <span className={cn("h-4 w-4 rounded", style.split(" ").slice(0, 2).join(" "))} />
                  <span className="text-[11px] capitalize text-slate-400">{group}</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Notice>
                Analysis is rule-based on phrases and link structure. It can miss novel wording, so treat a low score as "no known pattern", not as a green light.
              </Notice>
            </div>
          </Panel>

          <Panel>
            <h2 className="panel-title">What we look for</h2>
            <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
              <li>· Artificial deadlines and threats of closure</li>
              <li>· Requests for passwords, codes or card data</li>
              <li>· Wire, gift-card or crypto payment requests</li>
              <li>· Brand and authority impersonation</li>
              <li>· Shortened, unencrypted or IP-based links</li>
              <li>· Generic greetings and secrecy requests</li>
            </ul>
          </Panel>
        </div>
      </div>

      {result && (
        <div className="mt-5">
          <ScanResult
            result={result}
            extra={
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="panel-title">Highlighted message</h3>
                  <span className="text-[10px] text-slate-500">{(result.highlights ?? []).length} phrases marked</span>
                </div>
                {scannedText ? (
                  <HighlightedMessage text={scannedText} highlights={result.highlights ?? []} />
                ) : (
                  <p className="text-xs text-slate-500">Reload the scan to see highlights.</p>
                )}
                <p className="mt-2 text-[10px] text-slate-500">
                  Highlights show matched phrases. Hover a phrase to see its evidence group.
                </p>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}
