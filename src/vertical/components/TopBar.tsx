import React from "react";
import { PresenceState } from "../../types/home";
import { EstadoConexaoVertical } from "../haClient";
import { IconMoon } from "../../components/Icons";

interface TopBarProps {
  demo: boolean;
  authStatus: EstadoConexaoVertical;
  presence: PresenceState;
  discreto: boolean;
  isFullscreen: boolean;
  onToggleDiscreto: () => void;
  onToggleFullscreen: () => void;
}

export const LunaWordmark: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
    <svg
      viewBox="0 0 24 24"
      className="w-[18px] h-[18px] text-[#f2ede4] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M19.2 14.3A7.8 7.8 0 0 1 9.7 4.8a7.8 7.8 0 1 0 9.5 9.5Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <circle cx="17.2" cy="6.8" r="1.4" fill="currentColor" fillOpacity="0.55" />
    </svg>
    <span className="font-display text-[17px] font-medium tracking-[-0.02em] text-[#f2ede4] whitespace-nowrap">
      Luna
    </span>
  </span>
);

export const TopBar: React.FC<TopBarProps> = ({
  demo,
  authStatus,
  presence,
  discreto,
  isFullscreen,
  onToggleDiscreto,
  onToggleFullscreen,
}) => {
  const metadataParts: Array<{ key: string; full: string; compact?: string; tone?: string }> = [];
  if (demo) {
    metadataParts.push({
      key: "demo",
      full: "Modo demonstração",
      compact: "Demo",
      tone: "text-[#d9b47a]",
    });
  } else if (authStatus === "desconectado") {
    metadataParts.push({
      key: "offline",
      full: "Reconectando…",
      tone: "text-[#f25c54] font-medium",
    });
  }
  if (presence.estado !== "desconhecido") {
    metadataParts.push({
      key: "presence",
      full: presence.emCasa ? "Em casa" : "Fora",
    });
  }
  if (presence.solEstado === "dia") {
    metadataParts.push({ key: "sun", full: "Dia" });
  } else if (presence.solEstado === "noite") {
    metadataParts.push({ key: "sun", full: "Noite" });
  }
  if (presence.iphoneBateriaPct !== null) {
    metadataParts.push({
      key: "iphone",
      full: `iPhone ${presence.iphoneBateriaPct}%`,
      tone: "font-mono-tabular",
    });
  }

  return (
    <header className="luna-vertical-band flex items-center justify-between gap-3 pb-2 border-b border-[#f2ede4]/[0.07]">
      <div className="flex items-center gap-2.5 min-w-0">
        <LunaWordmark />
        {metadataParts.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 text-[12px] text-[#8f96a9] min-w-0">
            <span className="text-[#f2ede4]/20 shrink-0" aria-hidden="true">
              /
            </span>
            {metadataParts.map((part, idx) => (
              <React.Fragment key={part.key}>
                {idx > 0 && (
                  <span className="text-[#f2ede4]/25 shrink-0" aria-hidden="true">
                    ·
                  </span>
                )}
                <span className={`whitespace-nowrap shrink-0 ${part.tone || ""}`}>
                  {part.compact ? (
                    <>
                      <span className="md:hidden">{part.compact}</span>
                      <span className="hidden md:inline">{part.full}</span>
                    </>
                  ) : (
                    part.full
                  )}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleDiscreto}
          aria-pressed={discreto}
          title="Alternar Modo discreto / Madrugada (M)"
          className={`h-9 px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border ${
            discreto
              ? "bg-[#f2ede4] border-[#f2ede4] text-[#090b10]"
              : "bg-transparent hover:bg-[#141822] border-[#f2ede4]/10 text-[#b4bac9] hover:text-[#f2ede4]"
          }`}
        >
          <IconMoon className="w-3.5 h-3.5 shrink-0" />
          <span>{discreto ? "Madrugada" : "Modo discreto"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          title="Alternar tela cheia (F)"
          className={`h-9 px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
            isFullscreen
              ? "bg-[#1a1f2d] border-[#f2ede4]/35 text-[#f2ede4]"
              : "bg-transparent hover:bg-[#141822] border-[#f2ede4]/10 text-[#b4bac9] hover:text-[#f2ede4]"
          }`}
        >
          {isFullscreen ? "Sair tela cheia" : "Tela cheia"}
        </button>

        <a
          href="/config/dashboard"
          title="Configurações do Home Assistant"
          className="h-9 px-3 rounded-lg bg-transparent hover:bg-[#141822] border border-[#f2ede4]/10 text-[#9aa1b4] hover:text-[#f2ede4] text-[12px] font-medium transition-colors inline-flex items-center whitespace-nowrap shrink-0"
        >
          Ajustes
        </a>
      </div>
    </header>
  );
};
