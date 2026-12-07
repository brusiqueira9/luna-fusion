import React, { useEffect, useMemo, useState } from "react";
import gsap from "gsap";
import { PresenceState, WeatherData } from "../types/home";
import { formatPtBrTemp, hexToRgbaCss } from "../utils/color";
import { VoiceStatus } from "../hooks/useLunaLive";
import "../kiosk/rosto-luna.css";
import { ligarCarinho } from "../kiosk/carinho.js";
import { LunaCore3D } from "./LunaCore3D";
import { TactileCard } from "./TactileCard";
import {
  IconChevronRight,
  IconMessage,
  IconMic,
  IconMicOff,
  WeatherCodeIcon,
} from "./Icons";

interface SidebarProps {
  houseSummary: string;
  weather: WeatherData;
  onOpenWeatherModal: () => void;
  lunaAccentHex: string;
  voiceStatus: VoiceStatus;
  voiceActive: boolean;
  voiceSpeaking: boolean;
  liveCaption: string;
  voiceError: string | null;
  audioLevelRef: React.MutableRefObject<number>;
  onToggleVoice: () => void;
  onClearVoiceError: () => void;
  onOpenChatDrawer: () => void;
  unreadChatCount: number;
  presence?: PresenceState;
  discreetMode?: boolean;
}

function buildHourlyCurvePath(temps: number[], width: number, height: number): {
  linePath: string;
  areaPath: string;
  points: Array<{ x: number; y: number }>;
} {
  if (temps.length < 2) {
    return { linePath: "", areaPath: "", points: [] };
  }
  const min = Math.min(...temps) - 1.2;
  const max = Math.max(...temps) + 1.2;
  const range = Math.max(1, max - min);
  const padX = 6;
  const padY = 8;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const pts = temps.map((t, idx) => ({
    x: padX + (idx / (temps.length - 1)) * innerW,
    y: padY + (1 - (t - min) / range) * innerH,
  }));

  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    line += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  return { linePath: line, areaPath: area, points: pts };
}

function formatDatePtBr(date: Date): string {
  const raw = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export const Sidebar: React.FC<SidebarProps> = ({
  houseSummary,
  weather,
  onOpenWeatherModal,
  lunaAccentHex,
  voiceStatus,
  voiceActive,
  voiceSpeaking,
  liveCaption,
  voiceError,
  audioLevelRef,
  onToggleVoice,
  onClearVoiceError,
  onOpenChatDrawer,
  unreadChatCount,
  presence,
  discreetMode = false,
}) => {
  const rostoRef = React.useRef<HTMLButtonElement>(null);
  const [petPulseKey, setPetPulseKey] = useState(0);
  useEffect(() => {
    if (rostoRef.current) return ligarCarinho(rostoRef.current);
  }, []);
  const [now, setNow] = useState<Date>(() => new Date());

  const handlePetLuna = () => {
    setPetPulseKey((k) => k + 1);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (rostoRef.current && !reduced) {
      gsap.fromTo(
        rostoRef.current,
        { scale: 0.92 },
        { scale: 1, duration: 0.55, ease: "elastic.out(1.1, 0.45)" }
      );
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const fullDate = useMemo(() => formatDatePtBr(now), [now]);

  const weatherCurve = useMemo(() => {
    const temps = weather.hourly.slice(0, 8).map((h) => h.temp);
    return buildHourlyCurvePath(temps, 260, 56);
  }, [weather.hourly]);

  const voiceButtonLabel =
    voiceStatus === "connecting"
      ? "Conectando voz..."
      : voiceStatus === "speaking"
      ? "Luna falando"
      : voiceStatus === "listening"
      ? "Ouvindo você"
      : "Falar com a Luna";

  return (
    <aside className="lateral-luna w-full lg:w-[336px] xl:w-[356px] shrink-0 bg-[#0d0f15]/92 flex flex-col justify-between px-7 py-7 lg:min-h-screen lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto z-20 border-r border-[#f2ede4]/5">
      {/* Top Identity + Giant Ultra-Thin Clock + Live Conversational Summary */}
      <div className="lateral-residencia space-y-6">
        <div className="flex items-center justify-between">
          <img
            src="/luna-painel/identidade/logos-svg/luna-logo.svg"
            alt="Luna Fusion"
            className="h-7 w-auto select-none"
          />
          <span className="text-xs text-[#7d8496]">Residência</span>
        </div>

        {/* Ultra-thin Digital Clock */}
        <div className="pt-1">
          <div className="lateral-relogio font-display font-extralight text-[72px] xl:text-[80px] leading-[0.92] tracking-[-0.04em] text-[#f2ede4] tabular-nums select-none">
            <span>{hours}</span>
            <span className="animate-colon opacity-45 mx-0.5">:</span>
            <span>{minutes}</span>
          </div>
          <p className="lateral-data mt-3 text-[15px] font-normal text-[#b7bccb] tracking-[0.01em]">
            {fullDate}
          </p>
        </div>

        {/* Conversational Living House Summary */}
        <p className="text-[14px] leading-[1.6] text-[#8d94a7] font-normal">
          {houseSummary}
        </p>

        {/* Presença Real & Ciclo Solar */}
        {presence && (presence.estado !== "desconhecido" || presence.solEstado !== "desconhecido" || presence.iphoneBateriaPct !== null) && (
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#b7bccb]">
            {presence.estado !== "desconhecido" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#13161f]/90 border border-[#f2ede4]/8">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    presence.emCasa ? "bg-[#32c98e]" : "bg-[#e5a540]"
                  }`}
                  aria-hidden="true"
                />
                <span>{presence.emCasa ? "Em casa" : "Fora"}</span>
              </span>
            )}
            {presence.solEstado !== "desconhecido" && (
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#13161f]/90 border border-[#f2ede4]/8 text-[#9aa1b4]"
                title={
                  presence.solEstado === "dia" && presence.proximoPorDoSol
                    ? `Pôr do sol ${presence.proximoPorDoSol}`
                    : presence.solEstado === "noite" && presence.proximoNascerDoSol
                    ? `Nascer do sol ${presence.proximoNascerDoSol}`
                    : undefined
                }
              >
                {presence.solEstado === "dia"
                  ? `Dia${presence.proximoPorDoSol ? ` · pôr ${presence.proximoPorDoSol}` : ""}`
                  : `Noite${presence.proximoNascerDoSol ? ` · nascer ${presence.proximoNascerDoSol}` : ""}`}
              </span>
            )}
            {presence.iphoneBateriaPct !== null && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#13161f]/90 border border-[#f2ede4]/8 font-mono-tabular text-[#9aa1b4]">
                iPhone {presence.iphoneBateriaPct}%{presence.iphoneCarregando ? " · carg." : ""}
              </span>
            )}
          </div>
        )}

        {/* Editorial Weather Widget — Santana da Vargem */}
        <TactileCard
          tiltEnabled={!discreetMode}
          maxTilt={1.5}
          className="rounded-2xl bg-[#13161f]/90 hover:bg-[#1a1e2a] transition-colors duration-200"
        >
          <button
            type="button"
            onClick={onOpenWeatherModal}
            className="lateral-clima relative z-10 w-full text-left p-4 group cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] text-[#9aa1b4]">
                  <span>{weather.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{weather.region}</span>
                </div>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-display font-light text-[34px] leading-none text-[#f2ede4] tabular-nums">
                    {formatPtBrTemp(weather.temperature)}
                  </span>
                  <span className="text-xs text-[#8d94a7]">{weather.conditionLabel}</span>
                </div>
              </div>
              <div className="text-[#c9c3b8] pt-0.5 flex items-center gap-1">
                <WeatherCodeIcon code={weather.weatherCode} className="w-5 h-5" />
                <IconChevronRight className="w-4 h-4 text-[#6d7488] group-hover:text-[#f2ede4] group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>

            {/* Hourly Temperature Vector Curve */}
            <div className="mt-3">
              <svg
                viewBox="0 0 260 56"
                className="lateral-curva w-full h-[52px] overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="weatherAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f2ede4" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#f2ede4" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {weatherCurve.areaPath && (
                  <path d={weatherCurve.areaPath} fill="url(#weatherAreaGrad)" />
                )}
                {weatherCurve.linePath && (
                  <path
                    d={weatherCurve.linePath}
                    fill="none"
                    stroke="#d9d2c5"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                )}
                {weatherCurve.points[2] && (
                  <circle
                    cx={weatherCurve.points[2].x}
                    cy={weatherCurve.points[2].y}
                    r="3.2"
                    fill="#f2ede4"
                  />
                )}
              </svg>
              <div className="flex items-center justify-between text-[11px] text-[#6d7488] tabular-nums mt-0.5">
                <span>{weather.hourly[0]?.time ?? "09:00"}</span>
                <span>
                  Máx {Math.round(weather.daily[0]?.max ?? 28)}° · Mín{" "}
                  {Math.round(weather.daily[0]?.min ?? 18)}°
                </span>
                <span>{weather.hourly[weather.hourly.length - 1]?.time ?? "23:00"}</span>
              </div>
            </div>
          </button>
        </TactileCard>
      </div>

      <TactileCard
        as="section"
        aria-label="Assistente Luna"
        tiltEnabled={!discreetMode}
        maxTilt={1.6}
        rimColor={hexToRgbaCss(lunaAccentHex, voiceActive ? 0.38 : 0.22)}
        className="mt-6 bg-[#13161f]/90 rounded-2xl p-4 flex flex-col"
      >
        <div className="relative z-10 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <button
              ref={rostoRef}
              type="button"
              onClick={handlePetLuna}
              aria-label="Fazer carinho na Luna"
              className="rosto-luna rosto-luna-identidade"
              data-expressao={
                voiceError || voiceStatus === "error"
                  ? "erro"
                  : voiceStatus === "connecting"
                  ? "conectando"
                  : voiceStatus === "listening"
                  ? "ouvindo"
                  : voiceStatus === "speaking"
                  ? "respondendo"
                  : "repouso"
              }
            />
            <div>
              <p className="text-[14px] font-medium text-[#f2ede4]">Luna</p>
              <p className="text-[12px] text-[#7f8699]">
                {voiceActive
                  ? voiceSpeaking
                    ? "Respondendo por voz"
                    : "Canal de voz ativo"
                  : discreetMode
                  ? "Modo discreto"
                  : "Assistente da casa"}
              </p>
            </div>
          </div>
          <span className="text-[11px] text-[#7f8699]">Gemini Live</span>
        </div>

        <div className="relative z-10 my-1">
          <LunaCore3D
            accentHex={lunaAccentHex}
            voiceActive={voiceActive}
            voiceSpeaking={voiceSpeaking}
            audioLevelRef={audioLevelRef}
            onClick={onToggleVoice}
            paused={Boolean(discreetMode) && !voiceActive}
            petPulseKey={petPulseKey}
          />
        </div>

        {/* Live Voice Caption or Error Notice */}
        {(liveCaption || voiceError) && (
          <div className="relative z-10 mb-3 px-2.5 py-2 rounded-xl bg-[#0d0f15] text-[12px] leading-relaxed">
            {voiceError ? (
              <div className="flex items-start justify-between gap-2 text-[#e09f87]">
                <span>{voiceError}</span>
                <button
                  type="button"
                  onClick={onClearVoiceError}
                  className="text-[#8d94a7] hover:text-[#f2ede4] text-[11px] shrink-0 cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <p className="text-[#d6d0c4] line-clamp-2">{liveCaption}</p>
            )}
          </div>
        )}

        {/* Voice CTA & Text Chat Drawer Trigger */}
        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex-1 flex items-center justify-center gap-2.5 h-11 px-4 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
              voiceActive
                ? "bg-[#f2ede4] text-[#11131a] shadow-[0_0_24px_rgba(242,237,228,0.2)]"
                : "bg-[#1a1e2a] hover:bg-[#232838] text-[#f2ede4]"
            }`}
          >
            {voiceActive ? (
              <>
                <span className="inline-flex items-center gap-[2.5px] h-3.5 shrink-0" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      className="w-[2.5px] h-full rounded-full bg-[#11131a] origin-bottom"
                      style={{
                        animation: `spectrum-bar ${0.55 + idx * 0.11}s ease-in-out ${idx * 0.08}s infinite`,
                      }}
                    />
                  ))}
                </span>
                <IconMicOff className="w-4 h-4 shrink-0 hidden" />
              </>
            ) : (
              <IconMic className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{voiceButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenChatDrawer}
            aria-label="Abrir conversa por texto com a Luna"
            title="Conversar por texto"
            className="h-11 px-3.5 rounded-xl bg-[#1a1e2a] hover:bg-[#232838] text-[#d6d0c4] hover:text-[#f2ede4] transition-colors duration-200 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <IconMessage className="w-4 h-4" />
            {unreadChatCount > 0 && (
              <span className="text-[11px] font-mono-tabular text-[#f2ede4]">
                {unreadChatCount}
              </span>
            )}
          </button>
        </div>
      </TactileCard>
    </aside>
  );
};
