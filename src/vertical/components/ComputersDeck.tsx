import React from "react";
import { ComputerNode } from "../../types/home";
import { buildCurvePath } from "../verticalLogic";
import { TactileCard } from "../../components/TactileCard";
import { IconChevronRight, IconDesktop, IconServer } from "../../components/Icons";

interface ComputersDeckProps {
  computers: ComputerNode[];
  discreto: boolean;
  onSelectComputer: (id: ComputerNode["id"]) => void;
  onWakeComputer: (id: ComputerNode["id"]) => void;
}

export const ComputersDeck: React.FC<ComputersDeckProps> = ({
  computers,
  discreto,
  onSelectComputer,
  onWakeComputer,
}) => {
  const pcPrincipalOffline =
    computers.find((c) => c.id === "pc-principal")?.status === "offline";

  return (
    <section
      aria-labelledby="v-computers-heading"
      className="luna-vertical-band flex flex-col gap-2 min-h-0"
    >
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h2
          id="v-computers-heading"
          className="font-display text-[16px] font-medium text-[#f2ede4] tracking-[-0.01em]"
        >
          Computadores
        </h2>

        <div className="flex items-center gap-2.5 shrink-0">
          {pcPrincipalOffline && (
            <button
              type="button"
              onClick={() => onWakeComputer("pc-principal")}
              className="h-7 px-2.5 rounded-lg bg-[#191f2d] hover:bg-[#232b3e] border border-[#f2ede4]/18 text-[#f2ede4] text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Acordar PC (WoL)
            </button>
          )}
          <span className="text-[12px] text-[#8d94a7] hidden sm:inline">
            Telemetria e energia
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
        {computers.map((node) => {
          const isOnline = node.status === "online";
          const isShuttingDown = node.status === "shutting-down";
          const cpuSpline = buildCurvePath(node.cpuHistory, 320, 52, 4, 100);
          const ramSpline = buildCurvePath(node.ramHistory, 320, 52, 4, 100);
          const gradId = `v-comp-grad-${node.id}`;
          const lastCpuPt = cpuSpline.points[cpuSpline.points.length - 1];

          const statusText = isOnline
            ? "Ativo"
            : isShuttingDown
            ? "Desligando"
            : node.uptime === "Consultando…"
            ? "Consultando…"
            : "Offline";

          const metrics = [
            { label: "CPU", value: isOnline ? `${node.cpu}%` : "—", pct: isOnline ? node.cpu : 0 },
            { label: "RAM", value: isOnline ? `${node.ram}%` : "—", pct: isOnline ? node.ram : 0 },
            {
              label: node.secondaryLabel,
              value: isOnline ? `${node.secondaryValue}%` : "—",
              pct: isOnline ? node.secondaryValue : 0,
            },
            {
              label: "Temp",
              value: isOnline ? `${node.temp}°C` : "—",
              pct: isOnline ? Math.min(100, Math.round((node.temp / 95) * 100)) : 0,
              warm: isOnline && node.temp >= 78,
            },
          ];

          return (
            <TactileCard
              key={node.id}
              tiltEnabled={!discreto}
              maxTilt={1.2}
              className="v-surface v-comp-card rounded-[20px] hover:bg-[#151925] transition-colors min-h-0 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onSelectComputer(node.id)}
                className="relative z-10 w-full h-full v-card-pad text-left flex flex-col justify-between gap-2 group cursor-pointer"
              >
                {/* Header */}
                <div className="shrink-0 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#181c28] group-hover:bg-[#222838] text-[#d6d0c4] flex items-center justify-center shrink-0 transition-colors">
                      {node.id === "pc-principal" ? (
                        <IconDesktop className="w-4 h-4" />
                      ) : (
                        <IconServer className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-[15.5px] font-medium text-[#f2ede4] leading-tight truncate">
                        {node.name}
                      </h3>
                      <p
                        className="mt-0.5 text-[11px] text-[#8a92a6] truncate"
                        title={`${node.os} · ${node.specs}`}
                      >
                        {node.specs}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11.5px] shrink-0">
                    {isOnline && (node.alertasTermicos?.length ?? 0) > 0 && (
                      <span className="text-[#e8a64b] font-medium">Térmico ·</span>
                    )}
                    <span
                      className={
                        isOnline
                          ? "text-[#3ad18a] font-medium"
                          : isShuttingDown
                          ? "text-[#f25c54] font-medium"
                          : "text-[#8a92a6]"
                      }
                    >
                      {statusText}
                    </span>
                    <IconChevronRight className="w-3.5 h-3.5 text-[#7c8499] group-hover:text-[#f2ede4] transition-colors" />
                  </div>
                </div>

                {/* Dual-Trace Oscilloscope Chart */}
                <div className="flex-1 min-h-0 flex flex-col justify-center">
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#7c8499] mb-1">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-[1.5px] bg-[#f2ede4]" aria-hidden="true" />
                        CPU
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 border-t border-dashed border-[#8d94a7]" aria-hidden="true" />
                        RAM
                      </span>
                    </div>
                    <span>{node.uptime}</span>
                  </div>

                  <svg
                    viewBox="0 0 320 52"
                    preserveAspectRatio="none"
                    className="w-full v-comp-chart overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f2ede4" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#f2ede4" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1="26"
                      x2="320"
                      y2="26"
                      stroke="#222838"
                      strokeWidth="1"
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <line
                      x1="0"
                      y1="51"
                      x2="320"
                      y2="51"
                      stroke="#222838"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    />
                    {ramSpline.line && (
                      <path
                        d={ramSpline.line}
                        fill="none"
                        stroke="#8a92a6"
                        strokeWidth="1.35"
                        strokeDasharray="3 4"
                        vectorEffect="non-scaling-stroke"
                        opacity={isOnline ? 0.65 : 0.2}
                      />
                    )}
                    {cpuSpline.area && (
                      <path
                        d={cpuSpline.area}
                        fill={`url(#${gradId})`}
                        opacity={isOnline ? 1 : 0.15}
                      />
                    )}
                    {cpuSpline.line && (
                      <path
                        d={cpuSpline.line}
                        fill="none"
                        stroke="#f2ede4"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        opacity={isOnline ? 0.92 : 0.25}
                      />
                    )}
                    {isOnline && lastCpuPt && (
                      <circle cx={lastCpuPt.x} cy={lastCpuPt.y} r="2.5" fill="#f2ede4" />
                    )}
                  </svg>
                </div>

                {/* 4-Column Tabular Readout Rail with Precision Load Bars */}
                <div className="shrink-0 grid grid-cols-4 gap-2.5 pt-2 border-t border-[#f2ede4]/[0.07]">
                  {metrics.map((m) => (
                    <div key={m.label} className="min-w-0">
                      <p className="text-[10.5px] leading-tight text-[#848c9f] truncate">
                        {m.label}
                      </p>
                      <p
                        className={`mt-0.5 font-mono-tabular text-[13.5px] leading-snug ${
                          m.warm ? "text-[#e8a64b]" : "text-[#f2ede4]"
                        }`}
                      >
                        {m.value}
                      </p>
                      <div className="mt-1 h-[2px] w-full bg-[#f2ede4]/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            m.warm ? "bg-[#e8a64b]" : "bg-[#f2ede4]/70"
                          }`}
                          style={{ width: `${Math.max(0, Math.min(100, m.pct))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </button>
            </TactileCard>
          );
        })}
      </div>
    </section>
  );
};
