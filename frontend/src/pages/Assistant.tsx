import { useEffect, useRef, useState } from "react";
import { Bot, Cpu, Loader2, Send, ShieldCheck, Sparkles, User } from "lucide-react";
import { api } from "../lib/api";
import type { AppConfig, ChatTurn } from "../lib/types";
import { CHAT_STARTERS } from "../lib/samples";
import { cn, renderMarkdown, splitReply } from "../lib/utils";
import { ErrorBox, Notice, PageHeader, Panel } from "../components/ui";

const WELCOME: ChatTurn = {
  role: "assistant",
  content:
    "Hello. I am the CyberShield security assistant.\n\nAsk me about phishing, social engineering, passwords, two-factor authentication, scams, privacy or safe browsing. Answers are educational: for a suspicious link or message, use the detection modules to get a scored assessment.",
  engine: "local-knowledge-base",
};

export default function Assistant() {
  const [messages, setMessages] = useState<ChatTurn[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api.config().then(setConfig).catch(() => undefined);
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError("");
    setInput("");

    const history = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(history);
    setLoading(true);
    try {
      const reply = await api.chat(trimmed, messages.slice(-8));
      setMessages((current) => [
        ...current,
        { role: "assistant", content: reply.reply, engine: reply.engine, sources: reply.sources },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The assistant could not answer.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="animate-rise-in">
      <PageHeader
        eyebrow="Intelligence"
        title="Cybersecurity AI Assistant"
        description="Plain-language guidance, with the engine that produced each answer shown on the message."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200">
            {config?.ai.cloud_enabled ? <Sparkles className="h-3.5 w-3.5" /> : <Cpu className="h-3.5 w-3.5" />}
            {config ? (config.ai.cloud_enabled ? `Cloud AI · ${config.ai.model}` : "Local knowledge base") : "Checking engine"}
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Panel className="!p-0 overflow-hidden">
          <div ref={scrollRef} className="h-[min(60vh,560px)] min-h-[380px] overflow-y-auto p-4 sm:p-5">
            <div className="mx-auto max-w-2xl space-y-4">
              {messages.map((message, index) => (
                <div key={index} className={cn("flex gap-3", message.role === "user" && "flex-row-reverse")}>
                  <span
                    className={cn(
                      "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
                      message.role === "assistant"
                        ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-300"
                        : "border-white/10 bg-white/[0.05] text-slate-300",
                    )}
                  >
                    {message.role === "assistant" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  </span>
                  <div className={cn("min-w-0 max-w-[85%]", message.role === "user" && "text-right")}>
                    <div
                      className={cn(
                        "inline-block rounded-2xl border px-4 py-3 text-left text-[13px] leading-relaxed",
                        message.role === "assistant"
                          ? "border-white/[0.07] bg-white/[0.025] text-slate-300"
                          : "border-cyan-400/20 bg-cyan-400/10 text-cyan-50",
                      )}
                    >
                      {message.role === "assistant" ? (
                        <div className="space-y-2.5">
                          {splitReply(message.content).map((block, blockIndex) => (
                            <p
                              key={blockIndex}
                              className="whitespace-pre-wrap"
                              dangerouslySetInnerHTML={{ __html: renderMarkdown(block) }}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}
                    </div>
                    {message.role === "assistant" && message.engine && index > 0 && (
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] uppercase tracking-[0.12em] text-slate-600">
                        <Cpu className="h-2.5 w-2.5" />
                        {message.engine === "cloud-ai" ? "Cloud AI model" : "Rule-based knowledge base"}
                        {message.sources && message.sources.length > 0 && <span>· {message.sources.join(" / ")}</span>}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-3">
                  <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                    <Bot className="h-4 w-4" />
                  </span>
                  <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-[13px] text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" /> Preparing a grounded answer…
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && <div className="px-4 pb-3 sm:px-5"><ErrorBox message={error} onDismiss={() => setError("")} /></div>}

          <div className="border-t border-white/[0.06] p-3 sm:p-4">
            <div className="mx-auto flex max-w-2xl items-end gap-2">
              <label htmlFor="chat-input" className="sr-only">Ask a security question</label>
              <textarea
                id="chat-input"
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                placeholder="Ask about phishing, 2FA, passwords, scams…"
                className="input max-h-32 min-h-[46px] resize-none !py-3"
                maxLength={2000}
              />
              <button
                type="button"
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                className="btn-primary h-[46px] shrink-0 !px-4"
                aria-label="Send message"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
            <p className="mx-auto mt-2 max-w-2xl text-[10px] text-slate-600">
              Enter to send · Shift+Enter for a new line · conversations are not stored.
            </p>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h2 className="panel-title mb-3">Quick questions</h2>
            <div className="space-y-1.5">
              {CHAT_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => send(starter)}
                  disabled={loading}
                  className="w-full rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-left text-[11px] leading-snug text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.05] hover:text-white disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </Panel>

          <Panel>
            <h2 className="panel-title">Answer engine</h2>
            {config ? (
              <div className="mt-3 space-y-2 text-[11px]">
                <div className="flex items-center justify-between border-b border-white/[0.05] pb-2">
                  <span className="text-slate-500">Mode</span>
                  <span className="text-slate-200">{config.ai.cloud_enabled ? "Cloud AI" : "Local fallback"}</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.05] pb-2">
                  <span className="text-slate-500">Provider</span>
                  <span className="font-mono text-slate-300">{config.ai.provider}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Fallback</span>
                  <span className="text-slate-300">Rule-based</span>
                </div>
                <p className="pt-2 text-[10px] leading-relaxed text-slate-500">
                  Add an AI key in the backend environment to enable a model. Without a key, the deterministic
                  knowledge base answers and says so on each message.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">Loading engine configuration…</p>
            )}
          </Panel>

          <Panel className="!p-4">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Grounded by design
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              The assistant explains concepts. It does not invent scan results and cannot see your files or passwords.
            </p>
          </Panel>
        </div>
      </div>

      <div className="mt-4">
        <Notice tone="warning">
          Educational guidance only. For an active incident, contact your IT or security team and your bank. Do not share real passwords or one-time codes with any assistant or support agent.
        </Notice>
      </div>
    </div>
  );
}
