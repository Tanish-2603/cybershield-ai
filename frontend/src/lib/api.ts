import type {
  AppConfig,
  Assessment,
  Category,
  ChatReply,
  ChatTurn,
  DashboardData,
  PostureData,
  Severity,
} from "./types";

const BASE = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(
      "Cannot reach the CyberShield engine. Start the backend on port 8000 and try again.",
      0,
    );
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const detail =
      body && typeof body === "object" && "detail" in body
        ? String((body as { detail: unknown }).detail)
        : `Request failed with status ${response.status}.`;
    throw new ApiError(detail, response.status);
  }
  return body as T;
}

const json = (payload: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

export const api = {
  base: BASE,
  health: () => request<{ status: string; version: string }>("/api/health"),
  config: () => request<AppConfig>("/api/config"),

  scanUrl: (url: string) => request<Assessment>("/api/scan/url", json({ url })),
  scanMessage: (message: string, channel: string) =>
    request<Assessment>("/api/scan/message", json({ message, channel })),

  scanFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Assessment>("/api/scan/file", { method: "POST", body: form });
  },

  scans: (params: { category?: Category | "all"; severity?: Severity | "all"; limit?: number; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.category && params.category !== "all") query.set("category", params.category);
    if (params.severity && params.severity !== "all") query.set("severity", params.severity);
    if (params.q && params.q.trim()) query.set("q", params.q.trim().slice(0, 120));
    query.set("limit", String(params.limit ?? 50));
    return request<{ items: Assessment[]; count: number }>(`/api/scans?${query.toString()}`);
  },

  scan: (id: string) => request<Assessment>(`/api/scans/${id}`),
  clearScans: () => request<{ status: string }>("/api/scans", { method: "DELETE" }),

  dashboard: () => request<DashboardData>("/api/dashboard"),
  posture: () => request<PostureData>("/api/posture"),
  setPosture: (key: string, completed: boolean) =>
    request<PostureData>(`/api/posture/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    }),

  passport: (id: string) => request<{ report: Assessment; markdown: string }>(`/api/passport/${id}`),
  chat: (message: string, history: ChatTurn[]) =>
    request<ChatReply>(
      "/api/assistant/chat",
      json({
        message,
        history: history
          .filter((turn) => turn.content.trim().length > 0)
          .slice(-8)
          .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 2000) })),
      }),
    ),
};
