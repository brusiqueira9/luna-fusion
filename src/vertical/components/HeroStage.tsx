import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { WeatherData } from "../../types/home";
import { VoiceStatus } from "../../hooks/useLunaLive";
import { formatPtBrTemp, hexToRgbaCss } from "../../utils/color";
import { buildCurvePath } from "../verticalLogic";
import { TactileCard } from "../../components/TactileCard";
import {
  IconChevronRight,
  IconMessage,
  IconMic,
  IconMicOff,
  WeatherCodeIcon,
} from "../../components/Icons";
import { ligarCarinho } from "../../kiosk/carinho.js";

const REACTION_LABELS: Record<string, string> = {
  curiosa: "Curiosa",
  piscadela: "Piscadela",
  surpresa: "Surpresa",
  radiante: "Radiante",
  travessa: "Travessa",
  apaixonada: "Carinho recebido",
  encantada: "Encantada",
  serena: "Serena",
  beijinho: "Beijinho",
  espantada: "Espantada",
  tonta: "Tonta",
  emburrada: "Emburrada",
  gargalhada: "Rindo com você",
};

interface HeroStageProps {
  hours: string;
  minutes: string;
  seconds: string;
  fullDate: string;
  houseSummary: string;
  weather: WeatherData;
  activeLightHex: string;
  lightIsOn: boolean;
  discreto: boolean;
  voiceStatus: VoiceStatus;
  voiceActive: boolean;
  voiceSpeaking: boolean;
  liveCaption: string;
  voiceError: string | null;
  audioLevelRef: React.MutableRefObject<number>;
  unreadChatCount: number;
  onOpenWeather: () => void;
  onToggleVoice: () => void;
  onClearVoiceError: () => void;
  onOpenChat: () => void;
  onPetLuna: () => void;
}

export const HeroStage: React.FC<HeroStageProps> = ({
  hours,
  minutes,
  seconds,
  fullDate,
  houseSummary,
  weather,
  activeLightHex,
  lightIsOn,
  discreto,
  voiceStatus,
  voiceActive,
  voiceSpeaking,
  liveCaption,
  voiceError,
  audioLevelRef,
  unreadChatCount,
  onOpenWeather,
  onToggleVoice,
  onClearVoiceError,
  onOpenChat,
  onPetLuna,
}) => {
  const rostoRef = useRef<HTMLButtonElement | null>(null);
  const [reactionLabel, setReactionLabel] = useState<string | null>(null);
  const [waveLevels, setWaveLevels] = useState<number[]>([0.28, 0.46, 0.72, 0.9, 0.65, 0.42, 0.3]);

  // Wire carinho.js SVG face once and observe data-reacao changes for subtle editorial feedback
  useEffect(() => {
    const el = rostoRef.current;
    if (!el) return;
    const cleanup = ligarCarinho(el);

    const observer = new MutationObserver(() => {
      const code = el.dataset.reacao;
      setReactionLabel(code ? REACTION_LABELS[code] || "Carinho" : null);
    });
    observer.observe(el, { attributes: true, attributeFilter: ["data-reacao"] });

    return () => {
      observer.disconnect();
      cleanup();
    };
  }, []);

  // Animate acoustic waveform bars cleanly only while voice is active
  useEffect(() => {
    if (!voiceActive) return;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      const rms = Math.max(0.18, Math.min(1, audioLevelRef.current || (voiceSpeaking ? 0.62 : 0.38)));
      const next = [0, 1, 2, 3, 4, 5, 6].map((idx) => {
        const centerWeight = 1 - Math.abs(idx - 3) * 0.16;
        const osc = 0.52 + 0.48 * Math.sin(frame * 0.65 + idx * 1.15);
        return Math.max(0.16, Math.min(1, rms * centerWeight * osc * 1.25));
      });
      setWaveLevels(next);
    }, 95);
    return () => window.clearInterval(id);
  }, [audioLevelRef, voiceActive, voiceSpeaking]);

  const weatherCurve = useMemo(() => {
    const temps = weather.hourly.slice(0, 8).map((h) => h.temp);
    return buildCurvePath(temps, 180, 32, 4);
  }, [weather.hourly]);

  const faceExpression =
    voiceError || voiceStatus === "error"
      ? "erro"
      : voiceStatus === "connecting"
      ? "conectando"
      : voiceStatus === "listening"
      ? "ouvindo"
      : voiceStatus === "speaking"
      ? "respondendo"
      : "repouso";

  const lunaStatusLabel = reactionLabel
    ? reactionLabel
    : voiceStatus === "connecting"
    ? "Conectando canal de voz…"
    : voiceStatus === "speaking"
    ? "Respondendo"
    : voiceStatus === "listening"
    ? "Ouvindo você"
    : voiceStatus === "error"
    ? "Atenção na voz"
    : discreto
    ? "Modo madrugada"
    : "Toque ou faça carinho";

  const voiceButtonLabel =
    voiceStatus === "connecting"
      ? "Conectando…"
      : voiceStatus === "speaking"
      ? "Encerrar voz"
      : voiceStatus === "listening"
      ? "Parar de ouvir"
      : "Falar";

  const handleFaceClick = () => {
    onPetLuna();
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (rostoRef.current && !reduced) {
      gsap.fromTo(
        rostoRef.current,
        { scale: 0.94 },
        { scale: 1, duration: 0.48, ease: "elastic.out(1.15, 0.5)" }
      );
    }
  };

  const auraTint = lightIsOn ? activeLightHex : "#9aa6bf";

  return (
    <section
      aria-label="Tempo, clima e presença da Luna"
      data-voice-stage={voiceActive ? "expanded" : "ambient"}
      className="luna-vertical-band grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch"
    >
      {/* Left Plate: Monumental StandBy Clock + Weather (compacts slightly during active voice) */}
      <TactileCard
        tiltEnabled={!discreto}
        maxTilt={1.2}
        className={`${
          voiceActive ? "sm:col-span-5" : "sm:col-span-7"
        } v-surface v-card-pad rounded-[20px] flex flex-col justify-between min-h-0 overflow-hidden transition-[grid-column] duration-200`}
      >
        <div className="relative z-10 min-w-0">
          <div className="flex items-baseline gap-2.5">
            <div
              className={`${
                voiceActive ? "v-clock-compact" : "v-clock"
              } font-display font-extralight leading-[0.88] tracking-[-0.045em] text-[#f5f1e8] tabular-nums select-none`}
            >
              <span>{hours}</span>
              <span className="animate-colon opacity-40 mx-[1px]">:</span>
              <span>{minutes}</span>
            </div>
            <span className="font-mono-tabular text-[13px] font-normal text-[#7f879b] tracking-[0.04em] select-none">
              {seconds}
            </span>
          </div>

          <p className="mt-2.5 text-[14px] md:text-[16px] font-medium text-[#d4cec3] tracking-[-0.01em] truncate">
            {fullDate}
          </p>

          {!voiceActive && (
            <p className="mt-1.5 text-[12.5px] md:text-[13.5px] leading-[1.45] text-[#9299ad] line-clamp-2">
              {houseSummary}
            </p>
          )}
        </div>

        {/* Hairline Weather Strip (no nested box-in-box) */}
        <button
          type="button"
          onClick={onOpenWeather}
          aria-label={`Abrir previsão do tempo para ${weather.city}, ${formatPtBrTemp(weather.temperature)}`}
          className="relative z-10 mt-3 pt-3 border-t border-[#f2ede4]/[0.08] w-full text-left flex items-center justify-between gap-3 group cursor-pointer hover:border-[#f2ede4]/20 transition-colors"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11.5px] text-[#8f96a9]">
              <span className="truncate">{weather.city}</span>
              <span aria-hidden="true">·</span>
              <span>{weather.region}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-display font-light text-[26px] md:text-[30px] leading-none text-[#f2ede4] tabular-nums shrink-0">
                {formatPtBrTemp(weather.temperature)}
              </span>
              {!voiceActive && (
                <span className="text-[11px] font-mono-tabular text-[#7c8499] whitespace-nowrap">
                  Máx {Math.round(weather.daily[0]?.max ?? 28)}° · Mín{" "}
                  {Math.round(weather.daily[0]?.min ?? 18)}°
                </span>
              )}
            </div>
            <p className="mt-1 text-[12px] text-[#a6adc0] leading-tight truncate">
              {weather.conditionLabel}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!voiceActive && (
              <div className="hidden sm:flex flex-col items-end gap-1">
                <svg
                  viewBox="0 0 180 32"
                  className="w-[104px] h-[32px] overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="v-weather-curve-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f2ede4" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#f2ede4" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {weatherCurve.area && (
                    <path d={weatherCurve.area} fill="url(#v-weather-curve-grad)" />
                  )}
                  {weatherCurve.line && (
                    <path
                      d={weatherCurve.line}
                      fill="none"
                      stroke="#d9d2c5"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                {weather.hourly.length > 1 && (
                  <span className="text-[10px] font-mono-tabular text-[#7c8499] leading-none">
                    {weather.hourly[0]?.time}–{weather.hourly[weather.hourly.length - 1]?.time}
                  </span>
                )}
              </div>
            )}
            <WeatherCodeIcon code={weather.weatherCode} className="w-5 h-5 text-[#d4cec3]" />
            <IconChevronRight className="w-4 h-4 text-[#7c8499] group-hover:text-[#f2ede4] group-hover:translate-x-0.5 transition-all" />
          </div>
        </button>
      </TactileCard>

      {/* Right Plate: Luna Living Visor & Conversation Stage */}
      <TactileCard
        as="section"
        aria-label="Assistente Luna"
        tiltEnabled={!discreto}
        maxTilt={1.3}
        rimColor={hexToRgbaCss(auraTint, voiceActive ? 0.42 : 0.24)}
        className={`${
          voiceActive ? "sm:col-span-7" : "sm:col-span-5"
        } v-surface v-card-pad rounded-[20px] flex flex-col justify-between min-h-0 overflow-hidden`}
      >
        {/* Top quiet identity line (zero-pill) */}
        <div className="relative z-10 flex items-center justify-between gap-2 text-[12px]">
          <span className="font-display font-medium text-[#f2ede4] tracking-[-0.01em]">
            {voiceActive ? "Palco de Conversa" : "Presença"}
          </span>
          <span
            className={`text-[11.5px] truncate ${
              voiceActive
                ? "text-[#f2ede4]"
                : reactionLabel
                ? "text-[#e9c893]"
                : "text-[#8d94a7]"
            }`}
          >
            {lunaStatusLabel}
          </span>
        </div>

        {/* Protagonist Expressive Luna Visor */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center my-1.5">
          <div
            className="v-visor-stage relative w-full flex items-center justify-center rounded-2xl overflow-hidden"
            style={{
              background: discreto && !voiceActive
                ? "radial-gradient(circle at 50% 48%, rgba(242,237,228,0.035), rgba(6,7,10,0.96) 72%)"
                : `radial-gradient(ellipse at 50% 45%, ${hexToRgbaCss(
                    auraTint,
                    voiceActive ? 0.22 : 0.12
                  )}, rgba(9, 11, 16, 0.92) 72%)`,
              boxShadow: voiceActive
                ? `inset 0 0 0 1px ${hexToRgbaCss(auraTint, 0.32)}`
                : "inset 0 0 0 1px rgba(242, 237, 228, 0.06)",
            }}
          >
            <button
              ref={rostoRef}
              type="button"
              onClick={handleFaceClick}
              aria-label="Fazer carinho na Luna"
              title="Toque, dê toque duplo ou deslize para fazer carinho na Luna"
              className="rosto-luna v-luna-hero-face text-[#f4f0e7]"
              data-expressao={faceExpression}
              data-descanso={discreto && !voiceActive ? "" : undefined}
            />

            {/* Reactive acoustic wave strip when voice is live */}
            {voiceActive && (
              <div
                aria-hidden="true"
                className="absolute bottom-2.5 inset-x-0 flex items-end justify-center gap-1.5 h-5 pointer-events-none"
              >
                {waveLevels.map((lvl, idx) => (
                  <span
                    key={idx}
                    className="w-[3px] rounded-full bg-[#f2ede4]/85 transition-transform duration-100 origin-bottom"
                    style={{
                      height: "18px",
                      transform: `scaleY(${lvl.toFixed(2)})`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Transcript / Error Strip */}
        {(liveCaption || voiceError) && (
          <div className="relative z-10 mb-2 py-1.5 px-2.5 rounded-lg bg-[#080a0f]/90 border border-[#f2ede4]/[0.07] text-[12px] leading-snug">
            {voiceError ? (
              <div className="flex items-center justify-between gap-2 text-[#f0a599]">
                <span className="truncate">{voiceError}</span>
                <button
                  type="button"
                  onClick={onClearVoiceError}
                  className="text-[#9aa1b4] hover:text-[#f2ede4] text-[11px] font-medium shrink-0 cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <p className="text-[#e6e1d7] line-clamp-2">{liveCaption}</p>
            )}
          </div>
        )}

        {/* Primary Voice + Chat Controls */}
        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={voiceActive}
            title={voiceActive ? "Encerrar voz com a Luna (V)" : "Falar com a Luna (V)"}
            className={`flex-1 h-10 px-3.5 rounded-xl text-[13px] font-medium flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap min-w-0 ${
              voiceActive
                ? "bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#0b0d12]"
                : "bg-[#181c28] hover:bg-[#222838] text-[#f2ede4] border border-[#f2ede4]/10"
            }`}
          >
            {voiceActive ? (
              <IconMicOff className="w-4 h-4 shrink-0" />
            ) : (
              <IconMic className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{voiceButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Abrir conversa por texto com a Luna"
            title="Conversar por texto (C)"
            className="h-10 px-3.5 rounded-xl bg-[#141822] hover:bg-[#1e2433] border border-[#f2ede4]/10 text-[#d8d3c8] hover:text-[#f2ede4] text-[13px] font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <IconMessage className="w-4 h-4 shrink-0" />
            <span>Chat</span>
            {unreadChatCount > 0 && (
              <span className="ml-0.5 font-mono-tabular text-[11px] text-[#f2ede4]">
                ({unreadChatCount})
              </span>
            )}
          </button>
        </div>
      </TactileCard>
    </section>
  );
};
