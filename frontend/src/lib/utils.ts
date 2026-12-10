import type { Severity } from "./types";

export function cn(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(" ");
}

export const severityStyles: Record<Severity, { text: string; border: string; bg: string; dot: string; hex: string }> = {
  LOW: {
    text: "text-emerald-300",
    border: "border-emerald-400/30",
    bg: "bg-emerald-400/10",
    dot: "bg-emerald-400",
    hex: "#34d399",
  },
  MEDIUM: {
    text: "text-amber-300",
    border: "border-amber-400/30",
    bg: "bg-amber-400/10",
    dot: "bg-amber-400",
    hex: "#fbbf24",
  },
  HIGH: {
    text: "text-orange-300",
    border: "border-orange-400/30",
    bg: "bg-orange-400/10",
    dot: "bg-orange-400",
    hex: "#fb923c",
  },
  CRITICAL: {
    text: "text-rose-300",
    border: "border-rose-400/30",
    bg: "bg-rose-400/10",
    dot: "bg-rose-400",
    hex: "#fb7185",
  },
};

export function severityColor(score: number): string {
  if (score < 25) return "#34d399";
  if (score < 50) return "#fbbf24";
  if (score < 75) return "#fb923c";
  return "#fb7185";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return "—";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

export const categoryMeta: Record<string, { label: string; accent: string }> = {
  url: { label: "URL", accent: "text-cyan-300" },
  message: { label: "Message", accent: "text-violet-300" },
  file: { label: "File", accent: "text-sky-300" },
};

export function downloadText(filename: string, content: string, mime = "text/markdown") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function renderMarkdown(text: string): string {
  // Small, safe renderer: escape first, then apply inline marks.
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-slate-100">$1</strong>')
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, '<code class="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px]">$1</code>');
}

export function splitReply(text: string): string[] {
  return text.split(/\n{2,}/).filter((block) => block.trim().length > 0);
}
