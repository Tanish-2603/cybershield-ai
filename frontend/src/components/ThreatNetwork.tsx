import { useId, useMemo, useState } from "react";
import type { Category, Severity } from "../lib/types";
import { severityStyles } from "../lib/utils";

interface ThreatNetworkProps {
  total: number;
  categories: { name: Category; value: number }[];
  severities: { name: Severity; value: number }[];
}

interface Node {
  id: string;
  label: string;
  value: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  ring: boolean;
}

/**
 * Data-driven link map. Every node size and edge is derived from the stored
 * scans passed in; nothing is synthetic. With no scans it shows an empty state.
 */
export default function ThreatNetwork({ total, categories, severities }: ThreatNetworkProps) {
  const [active, setActive] = useState<string | null>(null);
  const gradientId = useId().replace(/:/g, "");
  const width = 560;
  const height = 300;
  const center = { x: width / 2, y: height / 2 };

  const nodes = useMemo<Node[]>(() => {
    const list: Node[] = [
      {
        id: "engine",
        label: "Risk engine",
        value: total,
        x: center.x,
        y: center.y,
        radius: 34,
        color: "#22d3ee",
        ring: true,
      },
    ];

    const catColors: Record<string, string> = {
      url: "#67e8f9",
      message: "#c4b5fd",
      file: "#7dd3fc",
    };
    const catPositions: Record<string, { x: number; y: number }> = {
      url: { x: 92, y: 84 },
      message: { x: 470, y: 92 },
      file: { x: 92, y: 222 },
    };

    categories.forEach((category) => {
      const position = catPositions[category.name];
      if (!position) return;
      list.push({
        id: `cat-${category.name}`,
        label: category.name === "url" ? "URL" : category.name === "message" ? "Message" : "File",
        value: category.value,
        x: position.x,
        y: position.y,
        radius: 12 + Math.min(18, category.value * 2.5),
        color: catColors[category.name] ?? "#67e8f9",
        ring: false,
      });
    });

    const sevPositions = [
      { x: 430, y: 222 },
      { x: 330, y: 262 },
      { x: 232, y: 262 },
      { x: 140, y: 150 },
    ];
    severities.forEach((severity, index) => {
      const position = sevPositions[index];
      if (!position) return;
      list.push({
        id: `sev-${severity.name}`,
        label: severity.name,
        value: severity.value,
        x: position.x,
        y: position.y,
        radius: 8 + Math.min(14, severity.value * 2),
        color: severityStyles[severity.name].hex,
        ring: false,
      });
    });

    return list;
  }, [categories, severities, total, center.x, center.y]);

  const activeNode = nodes.find((node) => node.id === active) ?? null;
  const links = nodes.filter((node) => node.id !== "engine");

  if (total === 0) {
    return (
      <div className="relative flex h-[300px] flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-white/10">
        <div className="absolute inset-0 bg-dots opacity-20" />
        <div className="relative grid h-16 w-16 place-items-center rounded-full border border-cyan-400/20 bg-cyan-400/5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
        </div>
        <p className="relative text-xs font-medium text-slate-400">The network is empty</p>
        <p className="relative max-w-xs text-center text-[11px] text-slate-500">
          Run a scan to map real findings by module and severity.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[300px] w-full"
        role="img"
        aria-label={`Threat map from ${total} stored scans: ${categories
          .map((category) => `${category.name} ${category.value}`)
          .join(", ")}`}
      >
        <defs>
          <radialGradient id={`${gradientId}-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${gradientId}-edge`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        <g opacity="0.35" stroke="rgba(148,163,184,0.12)">
          {[70, 130, 190].map((radius) => (
            <circle key={radius} cx={center.x} cy={center.y} r={radius} fill="none" />
          ))}
        </g>
        <circle cx={center.x} cy={center.y} r={110} fill={`url(#${gradientId}-core)`} />

        {links.map((node) => {
          const weight = Math.min(1, 0.25 + node.value / Math.max(total, 1));
          const isActive = active === node.id;
          return (
            <line
              key={`edge-${node.id}`}
              x1={center.x}
              y1={center.y}
              x2={node.x}
              y2={node.y}
              stroke={`url(#${gradientId}-edge)`}
              strokeWidth={isActive ? 2 : 1}
              strokeOpacity={isActive ? 0.95 : 0.35 + weight * 0.3}
              strokeDasharray="4 6"
              className="motion-safe:animate-dash"
            />
          );
        })}

        {nodes.map((node) => {
          const isActive = active === node.id;
          return (
            <g
              key={node.id}
              tabIndex={0}
              role="listitem"
              aria-label={`${node.label}: ${node.value} scan${node.value === 1 ? "" : "s"}`}
              onMouseEnter={() => setActive(node.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(node.id)}
              onBlur={() => setActive(null)}
              className="cursor-default outline-none"
            >
              {node.ring && (
                <circle cx={node.x} cy={node.y} r={node.radius + 12} fill="none" stroke={node.color} strokeOpacity={0.14} />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.radius + (isActive ? 3 : 0)}
                fill={node.color}
                fillOpacity={isActive ? 0.32 : 0.16}
                stroke={node.color}
                strokeOpacity={isActive ? 0.9 : 0.55}
                strokeWidth={1.4}
                style={{ transition: "all 220ms ease" }}
              />
              <circle cx={node.x} cy={node.y} r={2.5} fill={node.color} />
              <text
                x={node.x}
                y={node.y + node.radius + 14}
                textAnchor="middle"
                className="fill-slate-300"
                style={{ fontSize: 10, letterSpacing: 0.6 }}
              >
                {node.label} · {node.value}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute left-0 top-0 rounded-lg border border-white/10 bg-ink-900/90 px-3 py-2 backdrop-blur-md">
        <p className="text-[9px] uppercase tracking-[0.16em] text-slate-500">
          {activeNode ? activeNode.label : "Selected"}
        </p>
        <p className="font-display text-sm font-semibold text-white">
          {activeNode ? activeNode.value : total}
          <span className="ml-1 text-[10px] font-normal text-slate-500">
            {activeNode ? "scans" : "total scans"}
          </span>
        </p>
      </div>
    </div>
  );
}
