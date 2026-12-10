export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Category = "url" | "message" | "file";

export interface Indicator {
  id: string;
  label: string;
  group: string;
  weight: number;
  applied: number;
  detail: string;
}

export interface Evidence extends Indicator {
  signal: string;
}

export interface Highlight {
  text: string;
  category: string;
  group: string;
  start: number;
  end: number;
}

export interface Assessment {
  id: string;
  category: Category;
  label: string;
  risk_score: number;
  severity: Severity;
  threat_category: string;
  summary: string;
  confidence: number;
  indicators: Indicator[];
  evidence?: Evidence[];
  recommendations: string[];
  methodology: string[];
  highlights?: Highlight[];
  meta: Record<string, unknown>;
  created_at: string;
}

export interface DashboardData {
  total_scans: number;
  threats_detected: number;
  high_risk: number;
  average_score: number;
  severity_distribution: { name: Severity; value: number }[];
  category_distribution: { name: Category; value: number }[];
  top_threats: { name: string; count: number }[];
  recent_scans: Assessment[];
  timeline: { date: string; label: string; scans: number; threats: number }[];
  recommendations: { text: string; count: number }[];
  generated_at: string;
}

export interface PostureItem {
  key: string;
  title: string;
  description: string;
  category: string;
  effort: string;
  completed: boolean;
}

export interface PostureData {
  items: PostureItem[];
  completed: number;
  total: number;
  percent: number;
  next_focus: PostureItem | null;
  guidance: string;
}

export interface AppConfig {
  app_name: string;
  version: string;
  ai: { cloud_enabled: boolean; provider: string; model: string | null; fallback: string };
  limits: {
    max_upload_mb: number;
    requests_per_minute_write: number;
    requests_per_minute_read: number;
  };
  privacy: Record<string, boolean>;
}

export interface ChatReply {
  reply: string;
  engine: "cloud-ai" | "local-knowledge-base";
  sources: string[];
  notice: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  engine?: ChatReply["engine"];
  sources?: string[];
}
