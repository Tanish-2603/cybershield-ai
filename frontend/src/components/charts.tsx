import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Category, Severity } from "../lib/types";
import { severityStyles } from "../lib/utils";

const tooltipStyle = {
  backgroundColor: "#0b1120",
  border: "1px solid rgba(148,163,184,0.18)",
  borderRadius: 12,
  fontSize: 12,
  color: "#e2e8f0",
  boxShadow: "0 20px 40px -20px rgba(0,0,0,0.9)",
};

export function SeverityDonut({ data }: { data: { name: Severity; value: number }[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) {
    return (
      <div className="flex h-[210px] flex-col items-center justify-center gap-2 text-center">
        <div className="h-24 w-24 rounded-full border-[10px] border-white/[0.06]" />
        <p className="text-xs text-slate-500">No scans yet</p>
      </div>
    );
  }
  return (
    <div className="relative h-[210px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data.filter((item) => item.value > 0)}
            dataKey="value"
            nameKey="name"
            innerRadius={62}
            outerRadius={88}
            paddingAngle={3}
            stroke="none"
          >
            {data
              .filter((item) => item.value > 0)
              .map((item) => (
                <Cell key={item.name} fill={severityStyles[item.name].hex} />
              ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-semibold text-white">{total}</span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500">findings</span>
      </div>
    </div>
  );
}

export function ActivityArea({ data }: { data: { label: string; scans: number; threats: number }[] }) {
  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="scansFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="threatsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
          <XAxis dataKey="label" stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} width={40} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "rgba(34,211,238,0.25)" }} />
          <Area type="monotone" dataKey="scans" name="Scans" stroke="#22d3ee" strokeWidth={2} fill="url(#scansFill)" />
          <Area type="monotone" dataKey="threats" name="Threats" stroke="#a78bfa" strokeWidth={2} fill="url(#threatsFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBars({ data }: { data: { name: Category; value: number }[] }) {
  const colors: Record<string, string> = { url: "#22d3ee", message: "#a78bfa", file: "#38bdf8" };
  return (
    <div className="h-[180px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -28, bottom: 0 }} barSize={38}>
          <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
          <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} width={40} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
          <Bar dataKey="value" name="Scans" radius={[6, 6, 0, 0]}>
            {data.map((item) => (
              <Cell key={item.name} fill={colors[item.name]} fillOpacity={0.8} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreTrend({ data }: { data: { label: string; scans: number }[] }) {
  return (
    <div className="h-[120px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barSize={14}>
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
          <Bar dataKey="scans" name="Scans" fill="#22d3ee" radius={[4, 4, 0, 0]} fillOpacity={0.5} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
