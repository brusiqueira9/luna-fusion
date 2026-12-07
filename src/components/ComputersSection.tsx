import React from "react";
import { ComputerNode } from "../types/home";
import { IconChevronRight, IconDesktop, IconServer } from "./Icons";
import { TactileCard } from "./TactileCard";

interface ComputersSectionProps {
  computers: ComputerNode[];
  onSelectComputer: (computer: ComputerNode) => void;
  discreetMode?: boolean;
}

function buildSpline(values: number[], width: number, height: number): {
  line: string;
  area: string;
  lastPt: { x: number; y: number } | null;
} {
  if (values.length < 2) return { line: "", area: "", lastPt: null };
  const padY = 6;
  const maxVal = Math.max(60, ...values) + 8;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * width,
    y: padY + (1 - Math.max(0, v) / maxVal) * (height - padY * 2),
  }));

  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    line += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  return { line, area, lastPt: pts[pts.length - 1] ?? null };
}

export const ComputersSection: React.FC<ComputersSectionProps> = ({
  computers,
  onSelectComputer,
  discreetMode = false,
}) => {
  return (
    <section aria-labelledby="section-computers-heading" className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2
          id="section-computers-heading"
          className="font-display text-[19px] font-medium text-[#f2ede4] tracking-[-0.01em]"
        >
          Computadores
        </h2>
        <span className="text-[12px] text-[#7d8496]">
          Telemetria contínua e desligamento protegido
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {computers.map((node) => {
          const isOnline = node.status === "online";
          const cpuSpline = buildSpline(node.cpuHistory, 320, 68);
          const ramSpline = buildSpline(node.ramHistory, 320, 68);
          const gradId = `comp-grad-${node.id}`;

          return (
            <TactileCard
              key={node.id}
              tiltEnabled={!discreetMode}
              maxTilt={1.8}
              className="rounded-[22px] bg-[#13161f]/92 hover:bg-[#1a1e2a] transition-colors duration-200"
            >
              <button
                type="button"
                onClick={() => onSelectComputer(node)}
                className="relative z-10 w-full h-full p-6 text-left flex flex-col justify-between group cursor-pointer"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#1a1e2a] group-hover:bg-[#232838] text-[#d6d0c4] flex items-center justify-center shrink-0 transition-colors">
                      {node.id === "pc-principal" ? (
                        <IconDesktop className="w-5 h-5" />
                      ) : (
                        <IconServer className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-display text-[19px] font-medium text-[#f2ede4] leading-snug">
                        {node.name}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-[#8d94a7]">
                        {node.os} · {node.specs}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[12px] shrink-0">
                    {isOnline && (node.alertasTermicos?.length ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-[#e5a540]/18 text-[#f3cf8a] text-[11px] font-medium">
                        Atenção térmica
                      </span>
                    )}
                    <span
                      className={
                        isOnline
                          ? "text-[#a9c4ad]"
                          : node.status === "shutting-down"
                          ? "text-[#dfc08d]"
                          : "text-[#8d94a7]"
                      }
                    >
                      {isOnline
                        ? "Ativo"
                        : node.status === "shutting-down"
                        ? "Desligando"
                        : "Desligado"}
                    </span>
                    <IconChevronRight className="w-4 h-4 text-[#6d7488] group-hover:text-[#f2ede4] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>

                {/* Vector Spline Curve Chart with Legend & Reference Guides */}
                <div className="my-4">
                  <div className="flex items-center justify-between text-[10.5px] font-mono-tabular text-[#8d94a7] mb-1.5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-[2px] rounded-full bg-[#f2ede4]" aria-hidden="true" />
                        CPU
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 border-t border-dashed border-[#8d94a7]" aria-hidden="true" />
                        RAM
                      </span>
                    </div>
                    <span>0–100%</span>
                  </div>
                  <svg
                    viewBox="0 0 320 68"
                    preserveAspectRatio="none"
                    className="w-full h-[64px] block overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f2ede4" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#f2ede4" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1="34"
                      x2="320"
                      y2="34"
                      stroke="#222736"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <line
                      x1="0"
                      y1="67"
                      x2="320"
                      y2="67"
                      stroke="#222736"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    />
                    {/* Secondary RAM reference curve */}
                    <path
                      d={ramSpline.line}
                      fill="none"
                      stroke="#6b748b"
                      strokeWidth="1.4"
                      strokeDasharray="3 4"
                      vectorEffect="non-scaling-stroke"
                      opacity={isOnline ? 0.55 : 0.2}
                    />
                    {/* Primary CPU area + curve */}
                    <path
                      d={cpuSpline.area}
                      fill={`url(#${gradId})`}
                      opacity={isOnline ? 1 : 0.15}
                    />
                    <path
                      d={cpuSpline.line}
                      fill="none"
                      stroke="#f2ede4"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      opacity={isOnline ? 0.92 : 0.25}
                    />
                    {isOnline && cpuSpline.lastPt && (
                      <circle cx={cpuSpline.lastPt.x} cy={cpuSpline.lastPt.y} r="2.6" fill="#f2ede4" />
                    )}
                  </svg>
                </div>

                {/* Clean Tabular Metrics Strip */}
                <div className="grid grid-cols-4 gap-3 pt-2 border-t border-[#f2ede4]/6">
                  <div>
                    <p className="text-[11px] text-[#7d8496]">CPU</p>
                    <p className="mt-0.5 font-mono-tabular text-[16px] text-[#f2ede4]">
                      {isOnline ? `${node.cpu}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#7d8496]">RAM</p>
                    <p className="mt-0.5 font-mono-tabular text-[16px] text-[#f2ede4]">
                      {isOnline ? `${node.ram}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#7d8496]">{node.secondaryLabel}</p>
                    <p className="mt-0.5 font-mono-tabular text-[16px] text-[#f2ede4]">
                      {isOnline ? `${node.secondaryValue}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#7d8496]">Temp</p>
                    <p className="mt-0.5 font-mono-tabular text-[16px] text-[#f2ede4]">
                      {isOnline ? `${node.temp}°C` : "—"}
                    </p>
                  </div>
                </div>
              </button>
            </TactileCard>
          );
        })}
      </div>
    </section>
  );
};
