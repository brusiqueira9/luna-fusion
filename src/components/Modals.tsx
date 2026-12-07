import React, { useEffect, useState, useRef } from "react";
import {
  AgendaCreateInput,
  AgendaItem,
  AlertMetric,
  AlertRuleItem,
  AuditEventItem,
  BackupHaStatus,
  BedroomLightState,
  CatalogSearchItem,
  ComputerNode,
  DockerStackItem,
  LunaMemoryItem,
  MediaItem,
  MediaPreparationResponse,
  MemoryCategory,
  WeatherData,
} from "../types/home";
import { FAVORITE_LIGHT_SWATCHES } from "../data/initialState";
import { formatDuration, formatPtBrTemp, hsToHex, kelvinToHex } from "../utils/color";
import {
  IconCheck,
  IconClose,
  IconFilm,
  IconPlay,
  IconPlus,
  IconPower,
  IconRefresh,
  IconSearch,
  IconShield,
  IconSun,
  IconTrash,
  IconTv,
  WeatherCodeIcon,
} from "./Icons";

// Shared Architectural Modal Frame (solid elevated obsidian, zero backdrop-blur over WebGL)
const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, maxWidthClass = "max-w-[600px]", children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08090d]/85 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} rounded-[24px] glass-overlay bg-[#11141d] border border-[#f2ede4]/10 text-[#ece8df] overflow-hidden shadow-2xl my-auto`}
      >
        <div className="px-6 py-5 flex items-start justify-between gap-4 bg-[#151924]">
          <div>
            <h2 className="font-display text-[20px] font-medium text-[#f2ede4] leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-[13px] text-[#8d94a7]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="w-10 h-10 rounded-xl bg-[#1c2130] hover:bg-[#262d40] text-[#d6d0c4] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <IconClose className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[78vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 1. Weather 7-Day Modal (Open-Meteo · Santana da Vargem)
 * ============================================================================ */
export const WeatherModal: React.FC<{
  weather: WeatherData;
  onClose: () => void;
}> = ({ weather, onClose }) => {
  return (
    <ModalShell
      title={`${weather.city}, ${weather.region}`}
      subtitle={`Previsão de 7 dias · Fonte ${weather.source}`}
      onClose={onClose}
      maxWidthClass="max-w-[640px]"
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#161a25] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#1f2433] text-[#f2ede4] flex items-center justify-center">
              <WeatherCodeIcon code={weather.weatherCode} className="w-6 h-6" />
            </div>
            <div>
              <p className="font-display font-light text-[40px] leading-none text-[#f2ede4] tabular-nums">
                {formatPtBrTemp(weather.temperature)}
              </p>
              <p className="mt-1 text-[13px] text-[#9aa1b4]">
                {weather.conditionLabel} · Sensação {formatPtBrTemp(weather.apparentTemperature)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-[13px]">
            <div>
              <p className="text-[#7d8496]">Umidade</p>
              <p className="mt-0.5 font-mono-tabular text-[#f2ede4]">{weather.humidity}%</p>
            </div>
            <div>
              <p className="text-[#7d8496]">Vento</p>
              <p className="mt-0.5 font-mono-tabular text-[#f2ede4]">
                {weather.windSpeed.toFixed(1).replace(".", ",")} km/h
              </p>
            </div>
          </div>
        </div>

        {/* Hourly Strip */}
        <div>
          <p className="text-[13px] text-[#8d94a7] mb-3">Evolução horária</p>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {weather.hourly.slice(0, 8).map((h, i) => (
              <div
                key={`${h.time}-${i}`}
                className="rounded-xl bg-[#161a25] py-3 px-2 flex flex-col items-center gap-2"
              >
                <span className="text-[11px] font-mono-tabular text-[#8d94a7]">{h.time}</span>
                <WeatherCodeIcon code={h.code} className="w-4 h-4 text-[#d6d0c4]" />
                <span className="text-[13px] font-mono-tabular text-[#f2ede4]">
                  {Math.round(h.temp)}°
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 7-Day Forecast List */}
        <div>
          <p className="text-[13px] text-[#8d94a7] mb-3">Próximos 7 dias</p>
          <div className="space-y-2">
            {weather.daily.map((day) => (
              <div
                key={day.date}
                className="rounded-xl bg-[#161a25] px-4 py-3 flex items-center justify-between gap-4"
              >
                <div className="w-28 text-[14px] text-[#f2ede4] font-medium">
                  {day.dayLabel}
                </div>
                <div className="flex items-center gap-2 text-[12px] text-[#8d94a7]">
                  <WeatherCodeIcon code={day.code} className="w-4 h-4 text-[#d6d0c4]" />
                  <span className="font-mono-tabular w-16">Chuva {day.rainChance}%</span>
                </div>
                <div className="flex items-center gap-3 font-mono-tabular text-[13px]">
                  <span className="text-[#7d8496]">{Math.round(day.min)}°</span>
                  <div className="w-20 h-1.5 rounded-full bg-[#242938] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#f2ede4]"
                      style={{
                        width: `${Math.min(100, Math.max(25, ((day.max - 15) / 20) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[#f2ede4]">{Math.round(day.max)}°</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 2. Bedroom Light Modal (Apple Home / Kiosk Tablet parity)
 * ============================================================================ */
type LightModalMode = "brilho" | "cor" | "kelvin";

export const LightDetailModal: React.FC<{
  light: BedroomLightState;
  onToggleLight: () => void;
  onScrubBrightness: (brightness: number, commit?: boolean) => void;
  onSetKelvin: (kelvin: number) => void;
  onSetRgbColor: (rgb: [number, number, number], label?: string) => void;
  onSetHsColor: (hue: number, saturation: number) => void;
  onClose: () => void;
}> = ({
  light,
  onToggleLight,
  onScrubBrightness,
  onSetKelvin,
  onSetRgbColor,
  onSetHsColor,
  onClose,
}) => {
  const [mode, setMode] = useState<LightModalMode>("brilho");
  const [draftHue, setDraftHue] = useState<number>(light.hue);
  const [draftSat, setDraftSat] = useState<number>(light.saturation);
  const [draftKelvin, setDraftKelvin] = useState<number>(light.kelvin);
  const [isDraggingPillar, setIsDraggingPillar] = useState(false);

  const backdropDownRef = useRef(false);
  const pillarRef = useRef<HTMLDivElement | null>(null);
  const pillarDragRef = useRef<{ active: boolean; pointerId: number; lastPct: number }>({
    active: false,
    pointerId: -1,
    lastPct: light.isOn ? light.brightness : 0,
  });
  const isDraggingControlRef = useRef(false);
  const hueRef = useRef(light.hue);
  const satRef = useRef(light.saturation);
  const kelvinRef = useRef(light.kelvin);
  const cleanupWindowListenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    return () => {
      cleanupWindowListenersRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!isDraggingControlRef.current) {
      setDraftHue(light.hue);
      setDraftSat(light.saturation);
      setDraftKelvin(light.kelvin);
      hueRef.current = light.hue;
      satRef.current = light.saturation;
      kelvinRef.current = light.kelvin;
    }
  }, [light.hue, light.saturation, light.kelvin]);

  const effectivePercent = light.isOn ? light.brightness : 0;
  const fillColor = !light.isOn
    ? "#1f2433"
    : light.colorMode === "color"
    ? light.colorHex
    : kelvinToHex(light.kelvin);

  const computePillarPercent = (clientY: number): number => {
    const el = pillarRef.current;
    if (!el) return effectivePercent;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / Math.max(1, rect.height);
    return Math.max(0, Math.min(100, Math.round(ratio * 100)));
  };

  const handlePillarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pct = computePillarPercent(e.clientY);
    pillarDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastPct: pct,
    };
    setIsDraggingPillar(true);
    onScrubBrightness(pct, false);
  };

  const handlePillarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = pillarDragRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    const pct = computePillarPercent(e.clientY);
    ds.lastPct = pct;
    onScrubBrightness(pct, false);
  };

  const handlePillarPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = pillarDragRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalPct = ds.lastPct;
    ds.active = false;
    setIsDraggingPillar(false);
    onScrubBrightness(finalPct, true);
  };

  const handlePillarKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      next = Math.min(100, effectivePercent + 5);
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      next = Math.max(0, effectivePercent - 5);
    } else if (e.key === "PageUp") {
      next = Math.min(100, effectivePercent + 10);
    } else if (e.key === "PageDown") {
      next = Math.max(0, effectivePercent - 10);
    } else if (e.key === "Home") {
      next = 0;
    } else if (e.key === "End") {
      next = 100;
    }
    if (next !== null) {
      e.preventDefault();
      onScrubBrightness(next, true);
    }
  };

  const registerSinglePointerCommit = (onCommit: () => void) => {
    cleanupWindowListenersRef.current?.();
    isDraggingControlRef.current = true;
    const finish = () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      cleanupWindowListenersRef.current = null;
      isDraggingControlRef.current = false;
      onCommit();
    };
    window.addEventListener("pointerup", finish, { once: true });
    window.addEventListener("pointercancel", finish, { once: true });
    cleanupWindowListenersRef.current = () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      isDraggingControlRef.current = false;
    };
  };

  const isNavKey = (key: string) =>
    key === "ArrowLeft" ||
    key === "ArrowRight" ||
    key === "ArrowUp" ||
    key === "ArrowDown" ||
    key === "Home" ||
    key === "End" ||
    key === "PageUp" ||
    key === "PageDown";

  const kelvinPresets = [
    { kelvin: 2700, label: "2700K Quente" },
    { kelvin: 4000, label: "4000K Neutro" },
    { kelvin: 6500, label: "6500K Frio" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#08090d]/85 flex items-center justify-center p-5 overflow-y-auto"
      onPointerDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropDownRef.current = false;
      }}
      role="dialog"
      aria-modal="true"
      aria-label={light.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-[24px] bg-[#11141d] border border-[#222736] text-[#ece8df] shadow-2xl overflow-hidden my-auto"
      >
        {/* Cabeçalho */}
        <div className="px-6 py-4 bg-[#151924] flex items-center justify-between gap-3">
          <div className="flex flex-col gap-[2px]">
            <span className="text-[11px] uppercase tracking-[0.08em] text-[#7d8496] font-medium">
              Quarto
            </span>
            <h2 className="font-display text-[19px] font-medium text-[#f2ede4] leading-snug tracking-[-0.01em]">
              {light.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-full bg-[#1c2130] hover:bg-[#262d40] text-[#d6d0c4] hover:text-[#f2ede4] text-[12px] font-medium transition-colors cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>

        {/* Corpo */}
        <div className="px-6 pt-5 pb-6 flex flex-col items-stretch gap-5">
          {/* Leitura central */}
          <div className="flex flex-col items-center gap-[2px]">
            <strong className="font-display font-light text-[36px] leading-[1.08] tracking-[-0.02em] text-[#f2ede4] tabular-nums">
              {light.isOn ? `${light.brightness}%` : "Desligada"}
            </strong>
            <span className="font-mono-tabular text-[12px] text-[#8d94a7]">
              {!light.isOn
                ? "Apagada"
                : light.colorMode === "color"
                ? "Cor RGB"
                : `${light.kelvin}K`}
            </span>
          </div>

          {/* Palco central alternável */}
          {mode === "brilho" && (
            <div className="flex flex-col items-center justify-center min-h-[206px]">
              <div
                ref={pillarRef}
                onPointerDown={handlePillarPointerDown}
                onPointerMove={handlePillarPointerMove}
                onPointerUp={handlePillarPointerUp}
                onPointerCancel={handlePillarPointerUp}
                onKeyDown={handlePillarKeyDown}
                role="slider"
                tabIndex={0}
                aria-label="Brilho da luz do quarto"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={effectivePercent}
                className="relative w-[104px] h-[206px] rounded-[26px] bg-[#161a25] border border-[#222736] hover:border-[#2e3549] overflow-hidden touch-none cursor-ns-resize shadow-[inset_0_2px_12px_rgba(0,0,0,0.45)] transition-colors"
              >
                <div
                  className="absolute left-0 right-0 bottom-0 rounded-[22px]"
                  style={{
                    height: `${effectivePercent}%`,
                    backgroundColor: fillColor,
                    transition: isDraggingPillar
                      ? "none"
                      : "height 80ms linear, background-color 200ms ease",
                  }}
                >
                  {effectivePercent >= 8 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-[10px] left-1/2 -translate-x-1/2 w-[34px] h-[4px] rounded-full bg-[#11131a]/30"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {mode === "cor" && (
            <div className="rounded-2xl bg-[#161a25] p-4 flex flex-col items-stretch justify-center gap-3 min-h-[206px]">
              <div
                className="h-[40px] rounded-xl border border-[#222736]"
                style={{ backgroundColor: hsToHex(draftHue, draftSat) }}
              />
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[13px] text-[#b7bccb]">Cor (Matiz)</span>
                <strong className="font-mono-tabular text-[12px] font-medium text-[#f2ede4]">
                  {draftHue}°
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={draftHue}
                aria-label="Cor (Matiz)"
                onPointerDown={() =>
                  registerSinglePointerCommit(() =>
                    onSetHsColor(hueRef.current, satRef.current)
                  )
                }
                onChange={(e) => {
                  const h = Number(e.target.value);
                  hueRef.current = h;
                  setDraftHue(h);
                }}
                onKeyUp={(e) => {
                  if (isNavKey(e.key)) {
                    onSetHsColor(hueRef.current, satRef.current);
                  }
                }}
                className="luna-luz-slider luna-luz-slider-hue"
              />
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[13px] text-[#b7bccb]">Saturação</span>
                <strong className="font-mono-tabular text-[12px] font-medium text-[#f2ede4]">
                  {draftSat}%
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={draftSat}
                aria-label="Saturação"
                onPointerDown={() =>
                  registerSinglePointerCommit(() =>
                    onSetHsColor(hueRef.current, satRef.current)
                  )
                }
                onChange={(e) => {
                  const s = Number(e.target.value);
                  satRef.current = s;
                  setDraftSat(s);
                }}
                onKeyUp={(e) => {
                  if (isNavKey(e.key)) {
                    onSetHsColor(hueRef.current, satRef.current);
                  }
                }}
                style={{
                  background: `linear-gradient(90deg, #ffffff 0%, hsl(${draftHue}, 100%, 50%) 100%)`,
                }}
                className="luna-luz-slider luna-luz-slider-sat"
              />
            </div>
          )}

          {mode === "kelvin" && (
            <div className="rounded-2xl bg-[#161a25] p-4 flex flex-col items-stretch justify-center gap-4 min-h-[206px]">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[13px] text-[#b7bccb]">Temperatura de cor</span>
                <strong className="font-mono-tabular text-[13px] font-medium text-[#f2ede4]">
                  {draftKelvin}K
                </strong>
              </div>
              <input
                type="range"
                min={2700}
                max={6500}
                step={100}
                value={draftKelvin}
                aria-label="Temperatura de cor"
                onPointerDown={() =>
                  registerSinglePointerCommit(() => onSetKelvin(kelvinRef.current))
                }
                onChange={(e) => {
                  const k = Number(e.target.value);
                  kelvinRef.current = k;
                  setDraftKelvin(k);
                }}
                onKeyUp={(e) => {
                  if (isNavKey(e.key)) {
                    onSetKelvin(kelvinRef.current);
                  }
                }}
                className="luna-luz-slider luna-luz-slider-kelvin"
              />
              <div className="grid grid-cols-3 gap-2">
                {kelvinPresets.map((preset) => {
                  const active =
                    light.isOn &&
                    light.colorMode === "kelvin" &&
                    Math.abs(light.kelvin - preset.kelvin) <= 50;
                  return (
                    <button
                      key={preset.kelvin}
                      type="button"
                      onClick={() => {
                        kelvinRef.current = preset.kelvin;
                        setDraftKelvin(preset.kelvin);
                        onSetKelvin(preset.kelvin);
                      }}
                      className={`rounded-full py-2.5 px-2 text-[12px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "bg-[#1c2130] hover:bg-[#262d40] text-[#ece8df]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Barra segmentada de modos */}
          <div
            role="group"
            aria-label="Modos de controle da luz"
            className="inline-flex items-center justify-center self-center gap-1.5 p-1.5 rounded-full bg-[#161a25] border border-[#222736]/80"
          >
            <button
              type="button"
              onClick={onToggleLight}
              aria-label="Ligar ou desligar luz"
              title="Ligar / Desligar"
              className={`w-[38px] h-[38px] rounded-full border-0 inline-flex items-center justify-center cursor-pointer transition-colors ${
                light.isOn
                  ? "bg-[#1e2332] text-[#f2ede4] hover:bg-[#262d40]"
                  : "bg-transparent text-[#6d7488] hover:text-[#b7bccb] hover:bg-[#1e2332]"
              }`}
            >
              <IconPower className="w-[19px] h-[19px]" />
            </button>

            <button
              type="button"
              onClick={() => setMode("brilho")}
              aria-label="Brilho"
              aria-pressed={mode === "brilho"}
              title="Brilho"
              className={`w-[38px] h-[38px] rounded-full border-0 inline-flex items-center justify-center cursor-pointer transition-colors ${
                mode === "brilho"
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-transparent text-[#9aa1b4] hover:text-[#f2ede4] hover:bg-[#1e2332]"
              }`}
            >
              <IconSun className="w-[19px] h-[19px]" />
            </button>

            <button
              type="button"
              onClick={() => setMode("cor")}
              aria-label="Cor"
              aria-pressed={mode === "cor"}
              title="Cor RGB"
              className={`w-[38px] h-[38px] rounded-full border-0 inline-flex items-center justify-center cursor-pointer transition-colors ${
                mode === "cor"
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-transparent text-[#9aa1b4] hover:text-[#f2ede4] hover:bg-[#1e2332]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-[22px] h-[22px] rounded-full ${
                  mode === "cor" ? "ring-1 ring-[#11131a]/25" : "ring-1 ring-white/15"
                }`}
                style={{
                  background:
                    "conic-gradient(#ff3b30, #ffcc00, #34c759, #5ac8fa, #007aff, #af52de, #ff2d55, #ff3b30)",
                }}
              />
            </button>

            <button
              type="button"
              onClick={() => setMode("kelvin")}
              aria-label="Temperatura de cor"
              aria-pressed={mode === "kelvin"}
              title="Temperatura de cor"
              className={`w-[38px] h-[38px] rounded-full border-0 inline-flex items-center justify-center cursor-pointer transition-colors ${
                mode === "kelvin"
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-transparent text-[#9aa1b4] hover:text-[#f2ede4] hover:bg-[#1e2332]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-[22px] h-[22px] rounded-full ${
                  mode === "kelvin" ? "ring-1 ring-[#11131a]/25" : "ring-1 ring-white/15"
                }`}
                style={{
                  background:
                    "linear-gradient(180deg, #ffd28a 0%, #ffffff 55%, #b8d8ff 100%)",
                }}
              />
            </button>
          </div>

          {/* 8 cores e tons favoritos (2x4) */}
          <div
            aria-label="Cores e tons rápidos"
            className="grid grid-cols-[repeat(4,38px)] justify-center gap-x-[16px] gap-y-[14px] pt-[2px]"
          >
            {FAVORITE_LIGHT_SWATCHES.map((swatch) => {
              const isSelected =
                light.isOn &&
                (swatch.kind === "kelvin"
                  ? light.colorMode === "kelvin" &&
                    Math.abs(light.kelvin - swatch.kelvin) <= 50
                  : light.colorMode === "color" &&
                    light.colorHex.toLowerCase() === swatch.hex.toLowerCase());

              return (
                <button
                  key={swatch.label}
                  type="button"
                  aria-label={swatch.label}
                  title={swatch.label}
                  onClick={() => {
                    if (swatch.kind === "kelvin") {
                      kelvinRef.current = swatch.kelvin;
                      setDraftKelvin(swatch.kelvin);
                      onSetKelvin(swatch.kelvin);
                    } else {
                      onSetRgbColor(swatch.rgb, swatch.label);
                    }
                  }}
                  style={{ backgroundColor: swatch.hex }}
                  className={`w-[38px] h-[38px] rounded-full border-2 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
                    isSelected
                      ? "border-[#f2ede4] ring-2 ring-[#f2ede4]/35 scale-105"
                      : "border-[#262d40]"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Media Search Modal (Jellyfin & BrazucaPlay real catalog + interactive prepare)
 * ============================================================================ */
const GENRE_CHIPS = [
  "Todos",
  "Ação",
  "Comédia",
  "Drama",
  "Suspense",
  "Ficção científica",
  "Terror",
  "Animação",
] as const;

export const MediaSearchModal: React.FC<{
  catalog: MediaItem[];
  activeMediaId: string;
  isDemo?: boolean;
  onSearchCatalog?: (params: {
    consulta?: string;
    tipo?: "filme" | "serie" | "todos";
    fonte?: "todos" | "jellyfin" | "brazuca";
    genero?: string;
    limite?: number;
  }) => Promise<CatalogSearchItem[]>;
  onPrepareMedia?: (
    item: { tipo: "filme" | "serie"; titulo: string; fonte?: string },
    opts?: { escolha?: number; temporada?: number; episodio?: number; confirmar?: boolean }
  ) => Promise<MediaPreparationResponse | null>;
  onExecuteMedia?: (
    revisaoId: string,
    titulo: string
  ) => Promise<{ ok: boolean; resposta?: string }>;
  onCancelPrepare?: (revisaoId: string) => Promise<void>;
  onOpenYouTube?: () => Promise<void> | void;
  onOpenKodi?: () => Promise<void> | void;
  onSelectMedia: (item: MediaItem) => void;
  onClose: () => void;
}> = ({
  catalog,
  activeMediaId,
  isDemo = false,
  onSearchCatalog,
  onPrepareMedia,
  onExecuteMedia,
  onCancelPrepare,
  onOpenYouTube,
  onOpenKodi,
  onSelectMedia,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"todos" | "filme" | "serie">("todos");
  const [sourceFilter, setSourceFilter] = useState<"todos" | "jellyfin" | "brazuca">("todos");
  const [genreFilter, setGenreFilter] = useState<string>("Todos");

  const [results, setResults] = useState<CatalogSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [preparingTitle, setPreparingTitle] = useState<string | null>(null);
  const [prepStep, setPrepStep] = useState<{
    tipo: "filme" | "serie";
    titulo: string;
    fonte?: string;
    temporadaSelecionada?: number;
    response: MediaPreparationResponse;
  } | null>(null);
  const [prepBusy, setPrepBusy] = useState(false);
  const [prepFeedback, setPrepFeedback] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    const timer = window.setTimeout(() => {
      if (isDemo || !onSearchCatalog) {
        const q = query.trim().toLowerCase();
        const mapped: CatalogSearchItem[] = catalog
          .filter((item) => {
            const itemTipo =
              item.mediaType ?? (item.genre.toLowerCase().includes("série") ? "serie" : "filme");
            if (typeFilter !== "todos" && itemTipo !== typeFilter) return false;
            if (sourceFilter === "jellyfin" && item.source !== "Jellyfin") return false;
            if (sourceFilter === "brazuca" && item.source !== "BrazucaPlay") return false;
            if (
              genreFilter !== "Todos" &&
              !item.genre.toLowerCase().includes(genreFilter.toLowerCase())
            ) {
              return false;
            }
            if (!q) return true;
            return (
              item.title.toLowerCase().includes(q) ||
              item.subtitle.toLowerCase().includes(q) ||
              item.genre.toLowerCase().includes(q)
            );
          })
          .map((item) => ({
            id: item.id,
            tipo: item.mediaType ?? (item.genre.toLowerCase().includes("série") ? "serie" : "filme"),
            titulo: item.title,
            ano: item.year,
            generos: item.genre ? [item.genre] : [],
            sinopse: item.subtitle,
            fonte: item.source.toLowerCase(),
            capa_url: item.imageUrl,
          }));
        setResults(mapped);
        setLoading(false);
        setSearchError(null);
        return;
      }

      setLoading(true);
      setSearchError(null);
      void onSearchCatalog({
        consulta: query.trim() || undefined,
        tipo: typeFilter,
        fonte: sourceFilter,
        genero: genreFilter === "Todos" ? undefined : genreFilter,
        limite: 24,
      })
        .then((itens) => {
          if (seq !== requestSeqRef.current) return;
          setResults(Array.isArray(itens) ? itens : []);
          setLoading(false);
        })
        .catch(() => {
          if (seq !== requestSeqRef.current) return;
          setSearchError("Não foi possível consultar o catálogo no momento.");
          setLoading(false);
        });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [catalog, genreFilter, isDemo, onSearchCatalog, query, sourceFilter, typeFilter]);

  const handlePrepResponse = async (
    tipo: "filme" | "serie",
    titulo: string,
    resp: MediaPreparationResponse | null,
    temporadaAtual?: number,
    fonteAtual?: string
  ) => {
    if (!resp) {
      setPrepFeedback("Não foi possível preparar este título.");
      setPrepBusy(false);
      return;
    }

    if (resp.revisao?.id && onExecuteMedia) {
      setPrepFeedback("Iniciando reprodução na TV do Quarto…");
      const execRes = await onExecuteMedia(resp.revisao.id, resp.revisao.titulo || titulo);
      setPrepBusy(false);
      if (execRes.ok) {
        setPrepStep(null);
        onClose();
      } else {
        setPrepFeedback(execRes.resposta || "O Kodi não confirmou a reprodução.");
      }
      return;
    }

    if (
      resp.estado === "aguardando_escolha" ||
      resp.estado === "aguardando_temporada" ||
      resp.estado === "aguardando_episodio" ||
      resp.estado === "aguardando_confirmacao" ||
      resp.estado === "idioma_indisponivel"
    ) {
      setPrepStep({
        tipo,
        titulo,
        fonte: fonteAtual,
        temporadaSelecionada: temporadaAtual,
        response: resp,
      });
      setPrepFeedback(null);
      setPrepBusy(false);
      return;
    }

    setPrepBusy(false);
    setPrepFeedback(resp.resposta || "Não foi possível preparar este título.");
  };

  const handlePickCatalogItem = async (item: CatalogSearchItem) => {
    setPrepFeedback(null);
    if (isDemo || !onPrepareMedia) {
      onSelectMedia({
        id: item.id,
        title: item.titulo,
        subtitle: item.sinopse || (item.tipo === "serie" ? "Série" : "Filme"),
        source: /brazuca/i.test(item.fonte) ? "BrazucaPlay" : "Jellyfin",
        genre: item.generos?.[0] || (item.tipo === "serie" ? "Série" : "Filme"),
        year: item.ano ? String(item.ano) : "",
        durationSec: 0,
        positionSec: 0,
        imageUrl: item.capa_url || "",
        accentTone: "#d8b482",
        mediaType: item.tipo,
      });
      onClose();
      return;
    }

    setPrepBusy(true);
    setPreparingTitle(item.titulo);
    try {
      const resp = await onPrepareMedia({ tipo: item.tipo, titulo: item.titulo, fonte: item.fonte });
      await handlePrepResponse(item.tipo, item.titulo, resp, undefined, item.fonte);
    } catch {
      setPrepFeedback("Não foi possível preparar este título agora.");
    } finally {
      setPreparingTitle(null);
      setPrepBusy(false);
    }
  };

  const handleSelectPrepOption = async (opt: NonNullable<MediaPreparationResponse["opcoes"]>[number]) => {
    if (!prepStep || !onPrepareMedia) return;
    setPrepBusy(true);
    setPrepFeedback(null);
    const { tipo, titulo, fonte, temporadaSelecionada, response } = prepStep;

    let opts: { escolha?: number; temporada?: number; episodio?: number } = {};
    let nextTemp = temporadaSelecionada;

    if (response.estado === "aguardando_temporada") {
      nextTemp = opt.temporada ?? opt.indice;
      opts = { temporada: nextTemp };
    } else if (response.estado === "aguardando_episodio") {
      opts = {
        ...(temporadaSelecionada ? { temporada: temporadaSelecionada } : {}),
        episodio: opt.episodio ?? opt.indice,
      };
    } else {
      opts = { escolha: opt.indice };
    }

    try {
      const resp = await onPrepareMedia({ tipo, titulo, fonte }, opts);
      await handlePrepResponse(tipo, titulo, resp, nextTemp, fonte);
    } catch {
      setPrepFeedback("Não foi possível confirmar a seleção agora.");
    } finally {
      setPrepBusy(false);
    }
  };

  const handleConfirmPrepFallback = async () => {
    if (!prepStep || !onPrepareMedia) return;
    setPrepBusy(true);
    setPrepFeedback(null);
    const { tipo, titulo, fonte, temporadaSelecionada } = prepStep;
    try {
      const resp = await onPrepareMedia({ tipo, titulo, fonte }, { confirmar: true });
      await handlePrepResponse(tipo, titulo, resp, temporadaSelecionada, fonte);
    } catch {
      setPrepFeedback("Não foi possível confirmar a reprodução agora.");
    } finally {
      setPrepBusy(false);
    }
  };

  const resetPrep = () => {
    const revId = prepStep?.response.revisao?.id;
    if (revId && onCancelPrepare) {
      void onCancelPrepare(revId);
    }
    setPrepStep(null);
    setPrepFeedback(null);
  };

  return (
    <ModalShell
      title="O que vamos assistir?"
      subtitle="Catálogo unificado Jellyfin e BrazucaPlay para a TV do Quarto"
      onClose={() => {
        resetPrep();
        onClose();
      }}
      maxWidthClass="max-w-[740px]"
    >
      <div className="space-y-4">
        {/* Shortcuts row */}
        {(onOpenKodi || onOpenYouTube) && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onOpenKodi && (
              <button
                type="button"
                onClick={() => void onOpenKodi()}
                className="h-8 px-3 rounded-lg bg-[#161a25] hover:bg-[#1e2332] border border-[#f2ede4]/10 text-[12px] text-[#d6d0c4] hover:text-[#f2ede4] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <IconTv className="w-3.5 h-3.5" />
                <span>Abrir Kodi</span>
              </button>
            )}
            {onOpenYouTube && (
              <button
                type="button"
                onClick={() => void onOpenYouTube()}
                className="h-8 px-3 rounded-lg bg-[#161a25] hover:bg-[#1e2332] border border-[#f2ede4]/10 text-[12px] text-[#d6d0c4] hover:text-[#f2ede4] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <IconPlay className="w-3 h-3" />
                <span>YouTube na TV</span>
              </button>
            )}
          </div>
        )}

        {prepFeedback && (
          <div className="rounded-xl bg-[#241c1b] border border-[#783344]/60 px-4 py-2.5 text-[13px] text-[#ffd0d6] flex items-center justify-between gap-3">
            <span>{prepFeedback}</span>
            <button
              type="button"
              onClick={() => setPrepFeedback(null)}
              className="text-[12px] text-[#d6d0c4] hover:text-[#f2ede4] cursor-pointer shrink-0"
            >
              Fechar
            </button>
          </div>
        )}

        {prepStep ? (
          <div className="rounded-2xl bg-[#161a25] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[17px] font-medium text-[#f2ede4]">
                  {prepStep.titulo}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#9aa1b4]">
                  {prepStep.response.resposta || "Selecione uma opção para reproduzir."}
                </p>
              </div>
              <button
                type="button"
                disabled={prepBusy}
                onClick={resetPrep}
                className="h-9 px-3.5 rounded-xl bg-[#202636] hover:bg-[#2a3145] text-[12px] text-[#d6d0c4] cursor-pointer shrink-0 disabled:opacity-50"
              >
                Voltar à busca
              </button>
            </div>

            {prepBusy ? (
              <p className="text-[13px] text-[#9aa1b4] py-4">Preparando seleção no Kodi…</p>
            ) : (
              <div
                className={
                  prepStep.response.estado === "aguardando_temporada"
                    ? "grid grid-cols-2 sm:grid-cols-4 gap-2"
                    : "space-y-2 max-h-[340px] overflow-y-auto pr-1"
                }
              >
                {(prepStep.response.opcoes ?? []).map((opt) => (
                  <button
                    key={`${opt.indice}-${opt.titulo}`}
                    type="button"
                    onClick={() => void handleSelectPrepOption(opt)}
                    className="w-full rounded-xl bg-[#11141d] hover:bg-[#1e2332] border border-[#f2ede4]/8 hover:border-[#f2ede4]/22 px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#f2ede4] truncate">
                        {opt.titulo}
                      </p>
                      {(opt.ano || opt.episodio) && (
                        <p className="text-[12px] text-[#8d94a7] mt-0.5">
                          {opt.episodio ? `Episódio ${opt.episodio}` : ""}
                          {opt.ano ? `${opt.episodio ? " · " : ""}${opt.ano}` : ""}
                        </p>
                      )}
                    </div>
                    <IconPlay className="w-3.5 h-3.5 text-[#d6d0c4] shrink-0" />
                  </button>
                ))}
                {(prepStep.response.opcoes ?? []).length === 0 &&
                  (prepStep.response.estado === "aguardando_confirmacao" ||
                    prepStep.response.estado === "idioma_indisponivel") && (
                    <button
                      type="button"
                      onClick={() => void handleConfirmPrepFallback()}
                      className="w-full rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] px-4 py-3 text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <IconPlay className="w-3.5 h-3.5" />
                      <span>Confirmar e reproduzir assim</span>
                    </button>
                  )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Search & Filters */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 relative flex items-center">
                  <IconSearch className="w-4 h-4 text-[#7d8496] absolute left-4 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar título, ator ou gênero..."
                    className="w-full h-11 pl-11 pr-4 rounded-xl bg-[#161a25] text-[14px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#161a25] shrink-0">
                  {(
                    [
                      ["todos", "Todos"],
                      ["filme", "Filmes"],
                      ["serie", "Séries"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTypeFilter(val)}
                      className={`px-3 h-9 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        typeFilter === val
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "text-[#9aa1b4] hover:text-[#f2ede4]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {GENRE_CHIPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenreFilter(g)}
                      className={`px-3 h-8 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        genreFilter === g
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "bg-[#161a25] text-[#9aa1b4] hover:text-[#f2ede4]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#161a25] shrink-0">
                  {(
                    [
                      ["todos", "Todas fontes"],
                      ["jellyfin", "Jellyfin"],
                      ["brazuca", "BrazucaPlay"],
                    ] as const
                  ).map(([src, label]) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setSourceFilter(src)}
                      className={`px-2.5 h-7 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        sourceFilter === src
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "text-[#9aa1b4] hover:text-[#f2ede4]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#161a25] p-3.5 h-28 animate-pulse flex items-center gap-3.5"
                  >
                    <div className="w-16 h-22 rounded-xl bg-[#1f2433] shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 rounded bg-[#1f2433]" />
                      <div className="h-3 w-1/2 rounded bg-[#1f2433]" />
                      <div className="h-3 w-full rounded bg-[#1f2433]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : searchError ? (
              <div className="rounded-2xl bg-[#161a25] p-8 text-center">
                <p className="text-[14px] text-[#ffd0d6]">{searchError}</p>
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-2xl bg-[#161a25] p-8 text-center">
                <p className="text-[14px] text-[#b7bccb]">
                  {query.trim()
                    ? `Nenhum título encontrado para "${query}".`
                    : "Nenhum título encontrado para estes filtros."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setTypeFilter("todos");
                    setSourceFilter("todos");
                    setGenreFilter("Todos");
                  }}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#222838] text-[12px] text-[#f2ede4] cursor-pointer"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.map((item) => {
                  const isActive = item.id === activeMediaId;
                  const isThisBusy = prepBusy && preparingTitle === item.titulo;
                  const showCover = Boolean(item.capa_url && !failedCovers[item.id]);
                  const fonteLabel = /brazuca/i.test(item.fonte) ? "BrazucaPlay" : "Jellyfin";
                  const ratingText =
                    typeof item.avaliacao === "number" && item.avaliacao > 0
                      ? item.avaliacao.toFixed(1).replace(".", ",")
                      : null;

                  return (
                    <button
                      key={`${item.fonte}-${item.id}`}
                      type="button"
                      disabled={prepBusy}
                      onClick={() => void handlePickCatalogItem(item)}
                      className={`rounded-2xl p-3 text-left flex items-stretch gap-3.5 transition-colors cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "bg-[#161a25] hover:bg-[#1e2332] text-[#ece8df]"
                      }`}
                    >
                      <div className="w-16 h-24 rounded-xl overflow-hidden bg-[#0d0f15] shrink-0 flex items-center justify-center">
                        {showCover ? (
                          <img
                            src={item.capa_url}
                            alt={item.titulo}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedCovers((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <IconFilm
                            className={`w-5 h-5 ${
                              isActive ? "text-[#11131a]/50" : "text-[#4b536b]"
                            }`}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                        <div>
                          <p className="font-display text-[15px] font-medium leading-snug line-clamp-1">
                            {item.titulo}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 truncate ${
                              isActive ? "text-[#11131a]/75" : "text-[#8d94a7]"
                            }`}
                          >
                            {fonteLabel}
                            {" · "}
                            {item.tipo === "serie" ? "Série" : "Filme"}
                            {item.ano ? ` · ${item.ano}` : ""}
                            {ratingText ? ` · Nota ${ratingText}` : ""}
                          </p>
                          {item.sinopse && (
                            <p
                              className={`text-[12px] mt-1.5 line-clamp-2 leading-snug ${
                                isActive ? "text-[#11131a]/80" : "text-[#9aa1b4]"
                              }`}
                            >
                              {item.sinopse}
                            </p>
                          )}
                        </div>
                      </div>

                      <div
                        className={`w-8 h-8 rounded-lg self-center flex items-center justify-center shrink-0 ${
                          isActive
                            ? "bg-[#11131a]/10 text-[#11131a]"
                            : "bg-[#212636] text-[#f2ede4]"
                        }`}
                      >
                        {isThisBusy ? (
                          <span className="text-[10px] font-mono-tabular">…</span>
                        ) : (
                          <IconPlay className="w-3.5 h-3.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 4. Computer History, Wake-on-LAN & Protected Shutdown Modal
 * ============================================================================ */
function buildHistorySvgPath(values: number[], w: number, h: number, maxVal = 100): string {
  if (values.length < 2) return "";
  const pad = 6;
  const pts = values.map((v, idx) => ({
    x: (idx / (values.length - 1)) * w,
    y: pad + (1 - Math.min(maxVal, Math.max(0, v)) / maxVal) * (h - pad * 2),
  }));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    d += ` C ${cx.toFixed(1)} ${pts[i].y.toFixed(1)}, ${cx.toFixed(1)} ${pts[i + 1].y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export const ComputerModal: React.FC<{
  computer: ComputerNode;
  onPrepareShutdown: (id: ComputerNode["id"]) => Promise<{
    ok: boolean;
    identificador?: string;
    confirmacao?: string;
    resposta?: string;
  }>;
  onConfirmShutdown: (
    id: ComputerNode["id"],
    identificador: string,
    confirmacao: string
  ) => Promise<{ ok: boolean; resposta?: string; agendadoEm?: number | null }>;
  onDesistShutdown?: (id: ComputerNode["id"], identificador: string) => Promise<void>;
  onCancelScheduledShutdown: (id: ComputerNode["id"]) => Promise<{ ok: boolean; resposta?: string }>;
  onWake: (id: ComputerNode["id"]) => Promise<{ ok: boolean; resposta?: string }>;
  onClose: () => void;
}> = ({
  computer,
  onPrepareShutdown,
  onConfirmShutdown,
  onDesistShutdown,
  onCancelScheduledShutdown,
  onWake,
  onClose,
}) => {
  const [armedSeconds, setArmedSeconds] = useState<number>(0);
  const [pendingConfirm, setPendingConfirm] = useState<{
    identificador: string;
    expectedPhrase: string;
    prompt?: string;
  } | null>(null);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [localScheduledUntilMs, setLocalScheduledUntilMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (armedSeconds <= 0) return;
    const interval = window.setInterval(() => {
      setArmedSeconds((s) => {
        if (s <= 1) {
          setPendingConfirm(null);
          setPhrase("");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [armedSeconds]);

  const backendScheduledMs =
    computer.energy?.estado === "agendado" && typeof computer.energy.agendado_em === "number"
      ? computer.energy.agendado_em > 1e12
        ? computer.energy.agendado_em
        : computer.energy.agendado_em * 1000
      : null;

  const scheduledUntilMs = backendScheduledMs ?? localScheduledUntilMs;
  const isScheduled =
    computer.energy?.estado === "agendado" ||
    computer.status === "shutting-down" ||
    (localScheduledUntilMs !== null && localScheduledUntilMs > nowMs);

  useEffect(() => {
    if (!isScheduled) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(t);
  }, [isScheduled]);

  const scheduledRemainingSec =
    scheduledUntilMs !== null ? Math.max(0, Math.ceil((scheduledUntilMs - nowMs) / 1000)) : 60;

  const isOnline = computer.status === "online";
  const energyDisabledByPolicy =
    computer.energy !== null &&
    computer.energy !== undefined &&
    computer.energy.habilitada === false &&
    computer.energy.simulacao_disponivel !== true;

  const handleStartPrepare = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const prep = await onPrepareShutdown(computer.id);
      if (prep.ok && prep.identificador) {
        setPendingConfirm({
          identificador: prep.identificador,
          expectedPhrase: prep.confirmacao || "Tenho certeza",
          prompt: prep.resposta,
        });
        setArmedSeconds(60);
        setPhrase("");
      } else {
        setFeedback({
          text: prep.resposta || "Não foi possível preparar o desligamento protegido.",
          isError: true,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmShutdown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingConfirm || armedSeconds <= 0) return;
    if (phrase.trim() !== pendingConfirm.expectedPhrase) {
      setFeedback({
        text: `Digite exatamente "${pendingConfirm.expectedPhrase}" (respeitando maiúsculas) para confirmar.`,
        isError: true,
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const res = await onConfirmShutdown(
        computer.id,
        pendingConfirm.identificador,
        phrase.trim()
      );
      setArmedSeconds(0);
      setPendingConfirm(null);
      setPhrase("");
      if (res.ok) {
        const untilMs =
          typeof res.agendadoEm === "number"
            ? res.agendadoEm > 1e12
              ? res.agendadoEm
              : res.agendadoEm * 1000
            : Date.now() + 60000;
        setLocalScheduledUntilMs(untilMs);
        setNowMs(Date.now());
        setFeedback({
          text:
            res.resposta ||
            "Desligamento agendado para 60 segundos. Você pode cancelar nesse intervalo.",
        });
      } else {
        setFeedback({
          text: res.resposta || "Não confirmei o agendamento de desligamento.",
          isError: true,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCancelConfirmation = () => {
    const id = pendingConfirm?.identificador;
    setArmedSeconds(0);
    setPendingConfirm(null);
    setPhrase("");
    setFeedback(null);
    if (id && onDesistShutdown) {
      void onDesistShutdown(computer.id, id);
    }
  };

  const handleCancelScheduled = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onCancelScheduledShutdown(computer.id);
      if (res.ok) {
        setLocalScheduledUntilMs(null);
        setFeedback({ text: res.resposta || "Desligamento cancelado com segurança." });
      } else {
        setFeedback({
          text: res.resposta || "Não foi possível cancelar o agendamento.",
          isError: true,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleWakeClick = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onWake(computer.id);
      setFeedback({
        text:
          res.resposta ||
          (res.ok
            ? "Pacote Wake-on-LAN enviado pela rede local."
            : "Não foi possível enviar o Wake-on-LAN."),
        isError: !res.ok,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title={computer.name}
      subtitle={`${computer.os} · ${computer.specs} · Tempo ligado ${computer.uptime}`}
      onClose={onClose}
      maxWidthClass="max-w-[640px]"
    >
      <div className="space-y-6">
        {/* Metrics Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#161a25] p-4">
            <p className="text-[12px] text-[#7d8496]">CPU</p>
            <p className="mt-1 font-mono-tabular text-[22px] text-[#f2ede4]">
              {isOnline ? `${computer.cpu}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-[#161a25] p-4">
            <p className="text-[12px] text-[#7d8496]">Memória RAM</p>
            <p className="mt-1 font-mono-tabular text-[22px] text-[#f2ede4]">
              {isOnline ? `${computer.ram}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-[#161a25] p-4">
            <p className="text-[12px] text-[#7d8496]">{computer.secondaryLabel}</p>
            <p className="mt-1 font-mono-tabular text-[22px] text-[#f2ede4]">
              {isOnline ? `${computer.secondaryValue}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-[#161a25] p-4">
            <p className="text-[12px] text-[#7d8496]">Temperatura</p>
            <p className="mt-1 font-mono-tabular text-[22px] text-[#f2ede4]">
              {isOnline ? `${computer.temp}°C` : "—"}
            </p>
          </div>
        </div>

        {/* Co-Piloto PC (Libre Hardware Monitor estendido) */}
        {computer.id === "pc-principal" && isOnline && ((computer.copilotoMedidas?.length ?? 0) > 0 || (computer.alertasTermicos?.length ?? 0) > 0 || computer.tempGpu != null) && (
          <div className="rounded-2xl bg-[#161a25] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-[#f2ede4]">
                Co-Piloto PC · Hardware
              </h3>
              {(computer.alertasTermicos?.length ?? 0) > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#e5a540]/20 text-[#f3cf8a] text-[11px] font-medium">
                  Alerta térmico: {computer.alertasTermicos!.join(", ")}
                </span>
              ) : (
                <span className="text-[11px] text-[#7d8496]">Faixas térmicas normais</span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {typeof computer.tempGpu === "number" && (
                <div className="rounded-xl bg-[#11141d] px-3 py-2.5">
                  <p className="text-[11px] text-[#7d8496]">Temp GPU</p>
                  <p className="mt-0.5 font-mono-tabular text-[15px] text-[#f2ede4]">
                    {Math.round(computer.tempGpu)}°C
                  </p>
                </div>
              )}
              {typeof computer.vramUsadaMb === "number" && typeof computer.vramTotalMb === "number" && computer.vramTotalMb > 0 && (
                <div className="rounded-xl bg-[#11141d] px-3 py-2.5">
                  <p className="text-[11px] text-[#7d8496]">VRAM GPU</p>
                  <p className="mt-0.5 font-mono-tabular text-[15px] text-[#f2ede4]">
                    {(computer.vramUsadaMb / 1024).toFixed(1)}/{(computer.vramTotalMb / 1024).toFixed(0)} GB
                  </p>
                </div>
              )}
              {typeof computer.tempDisco === "number" && (
                <div className="rounded-xl bg-[#11141d] px-3 py-2.5">
                  <p className="text-[11px] text-[#7d8496]">Temp SSD</p>
                  <p className="mt-0.5 font-mono-tabular text-[15px] text-[#f2ede4]">
                    {Math.round(computer.tempDisco)}°C
                  </p>
                </div>
              )}
              {(computer.copilotoMedidas ?? []).slice(0, 6).map((m) => (
                <div key={m.chave} className="rounded-xl bg-[#11141d] px-3 py-2.5">
                  <p className="text-[11px] text-[#7d8496] truncate">{m.rotulo}</p>
                  <p
                    className={`mt-0.5 font-mono-tabular text-[15px] ${
                      m.nivel === "critico"
                        ? "text-[#eab0a5]"
                        : m.nivel === "aviso"
                        ? "text-[#e5a540]"
                        : "text-[#f2ede4]"
                    }`}
                  >
                    {m.valor} {m.unidade}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Multi-Metric Historical Curve */}
        <div className="rounded-2xl bg-[#161a25] p-5 space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#b7bccb]">Histórico recente</span>
            <div className="flex items-center gap-4 text-[#8d94a7]">
              <span className="text-[#f2ede4]">CPU</span>
              <span className="text-[#95a4bf]">RAM</span>
              <span className="text-[#d9b282]">Temperatura</span>
            </div>
          </div>

          <svg viewBox="0 0 540 120" className="w-full h-[120px] overflow-visible">
            <path
              d={buildHistorySvgPath(computer.ramHistory, 540, 120, 100)}
              fill="none"
              stroke="#7e8ea9"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
            <path
              d={buildHistorySvgPath(computer.tempHistory, 540, 120, 95)}
              fill="none"
              stroke="#d9b282"
              strokeWidth="1.6"
            />
            <path
              d={buildHistorySvgPath(computer.cpuHistory, 540, 120, 100)}
              fill="none"
              stroke="#f2ede4"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Safe Shutdown Guard & Wake-on-LAN */}
        <div className="rounded-2xl bg-[#161a25] p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-[16px] font-medium text-[#f2ede4]">
                Controle de energia protegido
              </h3>
              <p className="mt-1 text-[13px] text-[#8d94a7]">
                {isScheduled
                  ? `Desligamento agendado em andamento (${scheduledRemainingSec}s restantes).`
                  : isOnline
                  ? 'Para desligar com segurança, inicie a janela de confirmação e digite exatamente "Tenho certeza".'
                  : computer.id === "pc-principal"
                  ? "Equipamento offline. Você pode ligar o PC Principal pela rede local via Wake-on-LAN."
                  : "Servidor HomeLab sem resposta de telemetria."}
              </p>
            </div>
            {(armedSeconds > 0 || isScheduled) && (
              <span className="font-mono-tabular text-[14px] text-[#e0b885] shrink-0">
                {isScheduled ? `${scheduledRemainingSec}s` : `${armedSeconds}s`}
              </span>
            )}
          </div>

          {isScheduled ? (
            <div className="space-y-3">
              <div className="w-full h-1.5 rounded-full bg-[#242938] overflow-hidden">
                <div
                  className="h-full bg-[#e0b885] transition-[width] duration-500 linear"
                  style={{ width: `${Math.min(100, (scheduledRemainingSec / 60) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                disabled={busy || computer.energy?.cancelavel === false}
                onClick={() => void handleCancelScheduled()}
                className="h-11 px-5 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{busy ? "Cancelando…" : "Cancelar desligamento"}</span>
              </button>
            </div>
          ) : !isOnline ? (
            computer.id === "pc-principal" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleWakeClick()}
                className="h-11 px-5 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <IconPower className="w-4 h-4" />
                <span>{busy ? "Enviando Wake-on-LAN…" : "Ligar equipamento (Wake-on-LAN)"}</span>
              </button>
            ) : (
              <p className="text-[12px] text-[#8d94a7]">
                Wake-on-LAN não está habilitado para o Servidor HomeLab.
              </p>
            )
          ) : pendingConfirm && armedSeconds > 0 ? (
            <form onSubmit={(e) => void handleConfirmShutdown(e)} className="space-y-3">
              <div className="w-full h-1.5 rounded-full bg-[#242938] overflow-hidden">
                <div
                  className="h-full bg-[#e0b885] transition-[width] duration-1000 linear"
                  style={{ width: `${(armedSeconds / 60) * 100}%` }}
                />
              </div>
              {pendingConfirm.prompt && (
                <p className="text-[12px] text-[#c7c2b8]">{pendingConfirm.prompt}</p>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  autoFocus
                  value={phrase}
                  onChange={(e) => {
                    setPhrase(e.target.value);
                    setFeedback(null);
                  }}
                  placeholder={`Digite exatamente: ${pendingConfirm.expectedPhrase}`}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#0d0f15] text-[14px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-11 px-5 rounded-xl bg-[#d67b6c] hover:bg-[#c56b5d] text-[#11131a] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {busy ? "Confirmando…" : "Confirmar desligamento"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancelConfirmation}
                  className="h-11 px-4 rounded-xl bg-[#212636] text-[#d6d0c4] text-[13px] cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy || energyDisabledByPolicy}
                onClick={() => void handleStartPrepare()}
                className="h-11 px-5 rounded-xl bg-[#271a1c] hover:bg-[#342225] text-[#eab0a5] text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <IconPower className="w-4 h-4" />
                <span>{busy ? "Preparando…" : "Iniciar desligamento seguro"}</span>
              </button>
              {energyDisabledByPolicy && (
                <span className="text-[12px] text-[#8d94a7]">
                  Desligamento bloqueado pela política atual do serviço.
                </span>
              )}
            </div>
          )}

          {feedback && (
            <p className={`text-[12px] ${feedback.isError ? "text-[#e6a497]" : "text-[#a9c4ad]"}`}>
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 5. Docker Stacks Modal (permissoes.containers + operacao preparar/confirmar)
 * ============================================================================ */
export const DockerModal: React.FC<{
  stacks: DockerStackItem[];
  onPrepareOp: (
    id: string,
    operacao: "iniciar" | "parar" | "reiniciar"
  ) => Promise<{
    ok: boolean;
    identificador?: string;
    confirmacao?: string | null;
    resposta?: string;
  }>;
  onConfirmOp: (
    identificador: string,
    confirmacao: string | null
  ) => Promise<{ ok: boolean; resposta?: string }>;
  onClose: () => void;
}> = ({ stacks, onPrepareOp, onConfirmOp, onClose }) => {
  const [cat, setCat] = useState<string>("Todos");
  const [pendingOp, setPendingOp] = useState<{
    stackName: string;
    operacao: "iniciar" | "parar" | "reiniciar";
    identificador: string;
    expectedConfirm: string | null;
    prompt?: string;
  } | null>(null);
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const categories = ["Todos", "Automação", "Mídia", "Rede & Segurança", "Observabilidade", "IA"];
  const activeCount = stacks.filter((s) => s.status === "ativo").length;
  const visible = cat === "Todos" ? stacks : stacks.filter((s) => s.category === cat);

  const handleRequestOp = async (
    stack: DockerStackItem,
    operacao: "iniciar" | "parar" | "reiniciar"
  ) => {
    if (!stack.canControl) return;
    setBusyId(stack.id);
    setFeedback(null);
    try {
      const prep = await onPrepareOp(stack.id, operacao);
      if (prep.ok && prep.identificador) {
        setPendingOp({
          stackName: stack.name,
          operacao,
          identificador: prep.identificador,
          expectedConfirm: prep.confirmacao ?? null,
          prompt: prep.resposta,
        });
        setConfirmPhrase("");
      } else {
        setFeedback({
          text: prep.resposta || `Não foi possível preparar ${operacao} em ${stack.name}.`,
          isError: true,
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOp) return;
    if (pendingOp.expectedConfirm && confirmPhrase.trim() !== pendingOp.expectedConfirm) {
      setFeedback({
        text: `Digite exatamente "${pendingOp.expectedConfirm}" para confirmar.`,
        isError: true,
      });
      return;
    }

    setBusyId(pendingOp.identificador);
    setFeedback(null);
    try {
      const res = await onConfirmOp(
        pendingOp.identificador,
        pendingOp.expectedConfirm ? confirmPhrase.trim() : null
      );
      setFeedback({
        text:
          res.resposta ||
          (res.ok
            ? `Operação ${pendingOp.operacao} confirmada para ${pendingOp.stackName}.`
            : `Não foi possível confirmar ${pendingOp.operacao} em ${pendingOp.stackName}.`),
        isError: !res.ok,
      });
      setPendingOp(null);
      setConfirmPhrase("");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ModalShell
      title="Stacks & Docker"
      subtitle={`${activeCount} de ${stacks.length} serviços ativos no Servidor HomeLab`}
      onClose={onClose}
      maxWidthClass="max-w-[740px]"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3.5 py-2 rounded-xl text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                cat === c
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-[#161a25] text-[#9aa1b4] hover:text-[#f2ede4]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {pendingOp && (
          <form
            onSubmit={(e) => void handleConfirmPending(e)}
            className="rounded-2xl bg-[#1b202e] border border-[#f2ede4]/18 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[14px] font-medium text-[#f2ede4]">
                  Confirmar ação: {pendingOp.operacao} {pendingOp.stackName}
                </p>
                <p className="text-[12px] text-[#9aa1b4] mt-0.5">
                  {pendingOp.prompt || "Confirme para enviar a operação ao broker do HomeLab."}
                </p>
              </div>
            </div>

            {pendingOp.expectedConfirm && (
              <input
                type="text"
                autoFocus
                value={confirmPhrase}
                onChange={(e) => setConfirmPhrase(e.target.value)}
                placeholder={`Digite: ${pendingOp.expectedConfirm}`}
                className="w-full h-10 px-3.5 rounded-xl bg-[#0d0f15] text-[13px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
              />
            )}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busyId === pendingOp.identificador}
                className="h-9 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[12px] font-medium cursor-pointer disabled:opacity-50"
              >
                {busyId === pendingOp.identificador ? "Executando…" : "Confirmar"}
              </button>
              <button
                type="button"
                disabled={busyId === pendingOp.identificador}
                onClick={() => {
                  setPendingOp(null);
                  setConfirmPhrase("");
                }}
                className="h-9 px-3.5 rounded-xl bg-[#252b3d] text-[#d6d0c4] text-[12px] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {feedback && (
          <p className={`text-[12px] ${feedback.isError ? "text-[#e6a497]" : "text-[#a9c4ad]"}`}>
            {feedback.text}
          </p>
        )}

        {visible.length === 0 ? (
          <div className="rounded-2xl bg-[#161a25] p-6 text-center text-[13px] text-[#9aa1b4]">
            Nenhum container listado nesta categoria.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visible.map((stack) => {
              const isRunning = stack.status === "ativo";
              const isBusy = busyId === stack.id;

              return (
                <div
                  key={stack.id}
                  className="rounded-2xl bg-[#161a25] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-medium text-[#f2ede4] truncate">
                        {stack.name}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 ${
                          stack.status === "ativo"
                            ? "bg-[#1e2a23] text-[#a9c4ad]"
                            : stack.status === "reiniciando"
                            ? "bg-[#2b251b] text-[#e0b885]"
                            : "bg-[#252834] text-[#9aa1b4]"
                        }`}
                      >
                        {stack.status === "ativo"
                          ? "Ativo"
                          : stack.status === "reiniciando"
                          ? "Reiniciando"
                          : "Parado"}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#7d8496] font-mono-tabular truncate">
                      {stack.category} · {stack.memoryMb} MB · {stack.uptime}
                    </p>
                  </div>

                  {stack.canControl ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleRequestOp(stack, isRunning ? "parar" : "iniciar")
                        }
                        className={`px-2.5 h-8 rounded-lg text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-50 ${
                          isRunning
                            ? "bg-[#271a1c] hover:bg-[#342225] text-[#eab0a5]"
                            : "bg-[#1e2a23] hover:bg-[#27382e] text-[#a9c4ad]"
                        }`}
                      >
                        {isRunning ? "Parar" : "Iniciar"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || !isRunning}
                        onClick={() => void handleRequestOp(stack, "reiniciar")}
                        title={`Reiniciar ${stack.name}`}
                        aria-label={`Reiniciar ${stack.name}`}
                        className="w-8 h-8 rounded-lg bg-[#202534] hover:bg-[#2a3145] text-[#d6d0c4] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <IconRefresh className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span
                      title="Controle interativo restrito pelo broker"
                      className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-[#1d2230] text-[#8d94a7] text-[11px] shrink-0"
                    >
                      <IconShield className="w-3 h-3" />
                      <span>Protegido</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 6. Agenda & Alertas Modal (Tipo, Horário ISO -03:00 / Temporizador, Recorrência)
 * ============================================================================ */
export const AgendaModal: React.FC<{
  items: AgendaItem[];
  onCompleteItem: (id: string) => Promise<{ ok: boolean; resposta?: string }>;
  onCancelItem: (id: string) => Promise<{ ok: boolean; resposta?: string }>;
  onAddItem: (input: AgendaCreateInput) => Promise<{ ok: boolean; resposta?: string }>;
  onClose: () => void;
}> = ({ items, onCompleteItem, onCancelItem, onAddItem, onClose }) => {
  const [title, setTitle] = useState("");
  const [tipo, setTipo] = useState<AgendaCreateInput["tipo"]>("lembrete");
  const [whenLocal, setWhenLocal] = useState("");
  const [minutes, setMinutes] = useState("15");
  const [recorrencia, setRecorrencia] = useState<"nenhuma" | "diaria" | "semanal">("nenhuma");
  const [busy, setBusy] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFeedback({ text: "Informe um título para salvar na agenda.", isError: true });
      return;
    }

    const payload: AgendaCreateInput = {
      titulo: trimmed,
      tipo,
    };

    if (tipo === "temporizador") {
      const minsNum = Number(minutes);
      if (!Number.isFinite(minsNum) || minsNum < 1 || minsNum > 10080) {
        setFeedback({
          text: "Informe entre 1 e 10080 minutos para o temporizador.",
          isError: true,
        });
        return;
      }
      payload.segundos = Math.round(minsNum * 60);
    } else {
      if (whenLocal) {
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(whenLocal)) {
          setFeedback({ text: "Data e horário inválidos.", isError: true });
          return;
        }
        const iso = `${whenLocal}:00-03:00`;
        const parsed = Date.parse(iso);
        if (!Number.isFinite(parsed) || parsed <= Date.now()) {
          setFeedback({ text: "Escolha uma data e horário no futuro.", isError: true });
          return;
        }
        payload.quando = iso;
      } else if (tipo !== "tarefa") {
        setFeedback({
          text: "Lembretes e alarmes exigem data e horário.",
          isError: true,
        });
        return;
      }

      if (recorrencia !== "nenhuma" && !payload.quando) {
        setFeedback({
          text: "Informe data e horário para repetir a tarefa.",
          isError: true,
        });
        return;
      }
      payload.recorrencia = recorrencia;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const res = await onAddItem(payload);
      if (res.ok) {
        setTitle("");
        setWhenLocal("");
        setFeedback({ text: res.resposta || "Salvo na agenda do HomeLab." });
      } else {
        setFeedback({
          text: res.resposta || "Não foi possível salvar na agenda.",
          isError: true,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (id: string, kind: "concluir" | "cancelar") => {
    setActionBusyId(id);
    setFeedback(null);
    try {
      const res = kind === "concluir" ? await onCompleteItem(id) : await onCancelItem(id);
      if (!res.ok) {
        setFeedback({
          text: res.resposta || "Não foi possível atualizar o compromisso.",
          isError: true,
        });
      }
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <ModalShell
      title="Agenda & Alertas"
      subtitle="Tarefas, lembretes, alarmes e temporizadores persistidos no HomeLab"
      onClose={onClose}
      maxWidthClass="max-w-[640px]"
    >
      <div className="space-y-5">
        <form onSubmit={(e) => void handleSubmit(e)} className="rounded-2xl bg-[#161a25] p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                ["tarefa", "Tarefa"],
                ["lembrete", "Lembrete"],
                ["alarme", "Alarme"],
                ["temporizador", "Temporizador"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setTipo(val);
                  setFeedback(null);
                }}
                className={`h-9 rounded-xl text-[12px] font-medium transition-colors cursor-pointer ${
                  tipo === val
                    ? "bg-[#f2ede4] text-[#11131a]"
                    : "bg-[#11141d] text-[#9aa1b4] hover:text-[#f2ede4]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="O que deseja agendar ou lembrar?"
            maxLength={200}
            className="w-full h-11 px-4 rounded-xl bg-[#0d0f15] text-[14px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
          />

          <div className="flex flex-col sm:flex-row gap-2.5">
            {tipo === "temporizador" ? (
              <label className="flex-1 flex items-center gap-3 h-11 px-4 rounded-xl bg-[#0d0f15] text-[13px] text-[#9aa1b4]">
                <span className="shrink-0">Minutos</span>
                <input
                  type="number"
                  min={1}
                  max={10080}
                  step={1}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="w-full bg-transparent text-[#f2ede4] font-mono-tabular focus:outline-none"
                />
              </label>
            ) : (
              <>
                <input
                  type="datetime-local"
                  aria-label="Data e horário"
                  value={whenLocal}
                  onChange={(e) => setWhenLocal(e.target.value)}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#0d0f15] text-[13px] text-[#f2ede4] focus:outline-none"
                />
                <select
                  aria-label="Recorrência"
                  value={recorrencia}
                  onChange={(e) =>
                    setRecorrencia(e.target.value as "nenhuma" | "diaria" | "semanal")
                  }
                  className="sm:w-36 h-11 px-3.5 rounded-xl bg-[#0d0f15] text-[13px] text-[#f2ede4] focus:outline-none cursor-pointer"
                >
                  <option value="nenhuma">Única</option>
                  <option value="diaria">Diária</option>
                  <option value="semanal">Semanal</option>
                </select>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="h-11 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <IconPlus className="w-4 h-4" />
              <span>{busy ? "Salvando…" : "Adicionar"}</span>
            </button>
          </div>

          {feedback && (
            <p className={`text-[12px] ${feedback.isError ? "text-[#e6a497]" : "text-[#a9c4ad]"}`}>
              {feedback.text}
            </p>
          )}
        </form>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#161a25] p-6 text-center text-[13px] text-[#9aa1b4]">
            Nenhum compromisso registrado na agenda.
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const isBusy = actionBusyId === item.id;
              return (
                <div
                  key={item.id}
                  className="w-full rounded-2xl bg-[#161a25] p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                        item.completed
                          ? "bg-[#f2ede4] text-[#11131a]"
                          : "bg-[#232838] text-transparent"
                      }`}
                    >
                      <IconCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-[14px] truncate ${
                          item.completed ? "line-through text-[#6d7488]" : "text-[#f2ede4]"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#7d8496] mt-0.5 truncate">
                        {item.timeLabel}
                      </p>
                    </div>
                  </div>

                  {item.completed ? (
                    <span className="text-[11px] px-2.5 py-1 rounded-lg bg-[#1d2230] text-[#8d94a7] shrink-0">
                      {item.estado === "cancelada" ? "Cancelada" : "Concluída"}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAction(item.id, "concluir")}
                        className="h-8 px-3 rounded-lg bg-[#1e2a23] hover:bg-[#27382e] text-[#a9c4ad] text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-50"
                      >
                        Concluir
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAction(item.id, "cancelar")}
                        className="h-8 px-3 rounded-lg bg-[#271a1c] hover:bg-[#342225] text-[#eab0a5] text-[11px] font-medium cursor-pointer transition-colors disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 7. Memória Autorizada da Luna Modal
 * ============================================================================ */
const MEMORY_CATEGORIES: Array<{ value: MemoryCategory; label: string }> = [
  { value: "preferencia", label: "Preferência" },
  { value: "rotina", label: "Rotina" },
  { value: "fato", label: "Fato" },
  { value: "projeto", label: "Projeto" },
  { value: "seguranca", label: "Segurança" },
];

export const MemoryModal: React.FC<{
  memories: LunaMemoryItem[];
  onToggleMemory: (id: string, nextActive?: boolean) => void;
  onAddMemory: (fact: string, category?: MemoryCategory) => void;
  onDeleteMemory: (id: string) => void;
  onClose: () => void;
}> = ({ memories, onToggleMemory, onAddMemory, onDeleteMemory, onClose }) => {
  const [fact, setFact] = useState("");
  const [category, setCategory] = useState<MemoryCategory>("preferencia");
  const [filterCat, setFilterCat] = useState<"todas" | MemoryCategory>("todas");
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fact.trim()) return;
    onAddMemory(fact.trim(), category);
    setFact("");
  };

  const qNorm = query.trim().toLowerCase();
  const visible = memories.filter((m) => {
    if (filterCat !== "todas" && (m.category || "preferencia") !== filterCat) return false;
    if (qNorm && !m.fact.toLowerCase().includes(qNorm)) return false;
    return true;
  });

  return (
    <ModalShell
      title="Memória Autorizada da Luna"
      subtitle="Fatos e preferências estruturados enviados explicitamente ao contexto de voz e texto"
      onClose={onClose}
      maxWidthClass="max-w-[640px]"
    >
      <div className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={fact}
              onChange={(e) => setFact(e.target.value)}
              placeholder="Adicionar preferência autorizada para a Luna..."
              className="flex-1 h-11 px-4 rounded-xl bg-[#161a25] text-[14px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              aria-label="Categoria da memória"
              className="h-11 px-3 rounded-xl bg-[#161a25] text-[13px] text-[#d6d0c4] focus:outline-none"
            >
              {MEMORY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <IconPlus className="w-4 h-4" />
              <span>Autorizar</span>
            </button>
          </div>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCat("todas")}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                filterCat === "todas" ? "bg-[#f2ede4] text-[#11131a]" : "bg-[#161a25] text-[#9aa1b4]"
              }`}
            >
              Todas ({memories.length})
            </button>
            {MEMORY_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setFilterCat(c.value)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                  filterCat === c.value ? "bg-[#f2ede4] text-[#11131a]" : "bg-[#161a25] text-[#9aa1b4]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar…"
            className="h-8 px-3 rounded-lg bg-[#161a25] text-[12px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none sm:w-40"
          />
        </div>

        <div className="space-y-2.5">
          {visible.length === 0 ? (
            <p className="text-[13px] text-[#7d8496] py-4 text-center">
              Nenhuma memória encontrada para este filtro.
            </p>
          ) : (
            visible.map((mem) => (
              <div
                key={mem.id}
                className="rounded-2xl bg-[#161a25] p-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <p
                    className={`text-[14px] leading-relaxed ${
                      mem.authorized ? "text-[#f2ede4]" : "text-[#6d7488]"
                    }`}
                  >
                    {mem.fact}
                  </p>
                  <p className="text-[12px] text-[#7d8496]">
                    {mem.scope} · {mem.updatedAt} ·{" "}
                    {mem.authorized ? "Ativa" : "Pausada"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleMemory(mem.id, !mem.authorized)}
                    className={`px-3 h-8 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                      mem.authorized
                        ? "bg-[#f2ede4] text-[#11131a]"
                        : "bg-[#222736] text-[#9aa1b4]"
                    }`}
                  >
                    {mem.authorized ? "Ativa" : "Inativa"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(mem.id)}
                    aria-label="Remover memória"
                    className="w-8 h-8 rounded-lg bg-[#222736] hover:bg-[#342225] text-[#9aa1b4] hover:text-[#eab0a5] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <IconTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ModalShell>
  );
};

/* ============================================================================
 * 8. Auditoria, Regras de Alerta, Logs Sanitizados & Backup HA
 * ============================================================================ */
const ALERT_METRICS: Array<{ value: AlertMetric; label: string; unit: string; min: number; max: number }> = [
  { value: "cpu_pct", label: "CPU HomeLab", unit: "%", min: 1, max: 100 },
  { value: "ram_pct", label: "RAM HomeLab", unit: "%", min: 1, max: 100 },
  { value: "disco_pct", label: "Disco HomeLab", unit: "%", min: 1, max: 100 },
  { value: "temp_cpu_c", label: "Temp CPU HomeLab", unit: "°C", min: 30, max: 115 },
  { value: "gpu_temp_c", label: "Temp GPU HomeLab", unit: "°C", min: 30, max: 115 },
];

export const AuditModal: React.FC<{
  events: AuditEventItem[];
  alertRules?: AlertRuleItem[];
  backupHa?: BackupHaStatus | null;
  logTargets?: string[];
  onSaveAlertRule?: (input: { nome: string; metrica: AlertMetric; limiar: number; cooldown: number }) => Promise<{ ok: boolean; resposta?: string }>;
  onSimulateAlertRule?: (id: string, versao: number) => Promise<{ ok: boolean; resposta?: string }>;
  onToggleAlertRule?: (id: string, versao: number, nextActive: boolean) => Promise<{ ok: boolean; resposta?: string }>;
  onDeleteAlertRule?: (id: string) => Promise<{ ok: boolean; resposta?: string }>;
  onFetchLogs?: (alvo: string, filtro: string) => Promise<{ ok: boolean; linhas?: string[]; erro?: string | null }>;
  onRunLunaBackup?: () => Promise<{ ok: boolean; resposta?: string }>;
  onClose: () => void;
}> = ({
  events,
  alertRules = [],
  backupHa = null,
  logTargets = [],
  onSaveAlertRule,
  onSimulateAlertRule,
  onToggleAlertRule,
  onDeleteAlertRule,
  onFetchLogs,
  onRunLunaBackup,
  onClose,
}) => {
  const [tab, setTab] = useState<"eventos" | "regras" | "logs" | "backup">("eventos");
  const [filter, setFilter] = useState<string>("Todos");
  const [ruleName, setRuleName] = useState("");
  const [ruleMetric, setRuleMetric] = useState<AlertMetric>("temp_cpu_c");
  const [ruleThreshold, setRuleThreshold] = useState(85);
  const [ruleCooldown, setRuleCooldown] = useState(300);
  const [ruleFeedback, setRuleFeedback] = useState<string | null>(null);
  const [busyRuleId, setBusyRuleId] = useState<string | null>(null);

  const [selectedLogTarget, setSelectedLogTarget] = useState<string>(logTargets[0] || "luna-host.service");
  const [logFilter, setLogFilter] = useState("");
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logStatus, setLogStatus] = useState<string | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [runningBackup, setRunningBackup] = useState(false);

  useEffect(() => {
    if (logTargets.length > 0 && !logTargets.includes(selectedLogTarget)) {
      setSelectedLogTarget(logTargets[0]);
    }
  }, [logTargets, selectedLogTarget]);

  const filters = ["Todos", "Iluminação", "Cinema", "Computadores", "Luna", "Sistema"];
  const visible =
    filter === "Todos" ? events : events.filter((e) => e.category === filter);

  const metricMeta = ALERT_METRICS.find((m) => m.value === ruleMetric) || ALERT_METRICS[0];

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !onSaveAlertRule) return;
    setBusyRuleId("new");
    const bounded = Math.max(metricMeta.min, Math.min(metricMeta.max, ruleThreshold));
    const res = await onSaveAlertRule({
      nome: ruleName.trim(),
      metrica: ruleMetric,
      limiar: bounded,
      cooldown: Math.max(60, ruleCooldown),
    });
    setRuleFeedback(res.resposta || null);
    if (res.ok) setRuleName("");
    setBusyRuleId(null);
  };

  const handleConsultLogs = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!onFetchLogs || !selectedLogTarget) return;
    setLoadingLogs(true);
    setLogStatus(null);
    const res = await onFetchLogs(selectedLogTarget, logFilter);
    setLogLines(res.linhas || []);
    if (!res.ok) setLogStatus(res.erro || "Logs indisponíveis.");
    else if ((res.linhas?.length ?? 0) === 0) setLogStatus("Nenhuma linha retornada com esse filtro.");
    setLoadingLogs(false);
  };

  const formatBackupDate = (inst?: number | null) => {
    if (!inst || !Number.isFinite(inst)) return "—";
    try {
      return new Date(inst * 1000).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  return (
    <ModalShell
      title="Auditoria, Regras & Operação"
      subtitle="Eventos em tempo real, regras de alerta locais, logs sanitizados e backup HA"
      onClose={onClose}
      maxWidthClass="max-w-[700px]"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 border-b border-[#222736] pb-3">
          {([
            ["eventos", "Eventos"],
            ["regras", `Regras (${alertRules.length})`],
            ["logs", "Logs Sanitizados"],
            ["backup", "Backup"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === id
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-[#161a25] text-[#9aa1b4] hover:text-[#f2ede4]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "eventos" && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {filters.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    filter === f
                      ? "bg-[#232838] text-[#f2ede4]"
                      : "bg-[#161a25] text-[#8d94a7] hover:text-[#f2ede4]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {visible.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-[#161a25] px-4 py-3.5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-[14px] text-[#f2ede4] font-medium">{ev.title}</p>
                    <p className="mt-0.5 text-[12px] text-[#8d94a7]">{ev.detail}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tabular text-[12px] text-[#d6d0c4]">
                      {ev.timestamp}
                    </p>
                    <p className="text-[11px] text-[#7d8496] mt-0.5">
                      {ev.actor} · {ev.category}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "regras" && (
          <div className="space-y-4">
            {onSaveAlertRule && (
              <form onSubmit={(e) => void handleCreateRule(e)} className="rounded-2xl bg-[#161a25] p-4 space-y-3">
                <p className="text-[13px] font-medium text-[#f2ede4]">Nova regra local (rascunho)</p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="Nome (ex.: CPU acima de 85°C)"
                    className="sm:col-span-5 h-10 px-3 rounded-xl bg-[#11141d] text-[13px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
                  />
                  <select
                    value={ruleMetric}
                    onChange={(e) => {
                      const next = e.target.value as AlertMetric;
                      setRuleMetric(next);
                      setRuleThreshold(85);
                    }}
                    aria-label="Métrica da regra"
                    className="sm:col-span-4 h-10 px-2.5 rounded-xl bg-[#11141d] text-[13px] text-[#d6d0c4] focus:outline-none"
                  >
                    {ALERT_METRICS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label} ({m.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={metricMeta.min}
                    max={metricMeta.max}
                    value={ruleThreshold}
                    onChange={(e) => setRuleThreshold(Number(e.target.value))}
                    aria-label="Limiar"
                    className="sm:col-span-3 h-10 px-3 rounded-xl bg-[#11141d] text-[13px] font-mono-tabular text-[#f2ede4] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <label className="text-[12px] text-[#8d94a7] inline-flex items-center gap-2">
                    <span>Intervalo mínimo (s):</span>
                    <input
                      type="number"
                      min={60}
                      max={86400}
                      value={ruleCooldown}
                      onChange={(e) => setRuleCooldown(Number(e.target.value))}
                      className="w-20 h-8 px-2 rounded-lg bg-[#11141d] font-mono-tabular text-[#f2ede4] focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busyRuleId === "new" || !ruleName.trim()}
                    className="h-9 px-4 rounded-xl bg-[#f2ede4] text-[#11131a] text-[12px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    Criar rascunho
                  </button>
                </div>
              </form>
            )}

            {ruleFeedback && (
              <p className="text-[12px] text-[#d6d0c4] px-3 py-2 rounded-xl bg-[#11141d]">
                {ruleFeedback}
              </p>
            )}

            <div className="space-y-2">
              {alertRules.length === 0 ? (
                <p className="text-[13px] text-[#7d8496] py-4 text-center">
                  Nenhuma regra cadastrada ainda.
                </p>
              ) : (
                alertRules.map((r) => {
                  const meta = ALERT_METRICS.find((m) => m.value === r.metrica);
                  const simulatedCurrent = r.versaoValidada === r.versao;
                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-[#161a25] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[14px] text-[#f2ede4] font-medium">{r.nome}</p>
                        <p className="mt-0.5 text-[12px] text-[#8d94a7] font-mono-tabular">
                          {meta?.label || r.metrica} &gt; {r.limiar}
                          {meta?.unit || ""} · cooldown {r.cooldown}s · v{r.versao} ·{" "}
                          {r.ativa ? "Ativa" : simulatedCurrent ? "Simulada (pronta)" : "Rascunho"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {onSimulateAlertRule && (
                          <button
                            type="button"
                            disabled={busyRuleId === r.id}
                            onClick={async () => {
                              setBusyRuleId(r.id);
                              const res = await onSimulateAlertRule(r.id, r.versao);
                              setRuleFeedback(res.resposta || null);
                              setBusyRuleId(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-[#222736] text-[#d6d0c4] hover:text-[#f2ede4] text-[12px] cursor-pointer"
                          >
                            Simular
                          </button>
                        )}
                        {onToggleAlertRule && (
                          <button
                            type="button"
                            disabled={busyRuleId === r.id || (!r.ativa && !simulatedCurrent)}
                            title={!r.ativa && !simulatedCurrent ? "Simule esta versão antes de ativar" : undefined}
                            onClick={async () => {
                              setBusyRuleId(r.id);
                              const res = await onToggleAlertRule(r.id, r.versao, !r.ativa);
                              setRuleFeedback(res.resposta || null);
                              setBusyRuleId(null);
                            }}
                            className={`h-8 px-3 rounded-lg text-[12px] font-medium cursor-pointer disabled:opacity-45 ${
                              r.ativa
                                ? "bg-[#e5a540]/20 text-[#f3cf8a]"
                                : "bg-[#f2ede4] text-[#11131a]"
                            }`}
                          >
                            {r.ativa ? "Desativar" : "Ativar"}
                          </button>
                        )}
                        {onDeleteAlertRule && (
                          <button
                            type="button"
                            disabled={busyRuleId === r.id}
                            onClick={async () => {
                              setBusyRuleId(r.id);
                              const res = await onDeleteAlertRule(r.id);
                              setRuleFeedback(res.resposta || null);
                              setBusyRuleId(null);
                            }}
                            aria-label="Excluir regra"
                            className="w-8 h-8 rounded-lg bg-[#222736] hover:bg-[#342225] text-[#9aa1b4] hover:text-[#eab0a5] flex items-center justify-center cursor-pointer"
                          >
                            <IconTrash className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === "logs" && (
          <div className="space-y-3">
            <form onSubmit={(e) => void handleConsultLogs(e)} className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedLogTarget}
                onChange={(e) => setSelectedLogTarget(e.target.value)}
                aria-label="Serviço para consulta de logs"
                className="h-10 px-3 rounded-xl bg-[#161a25] text-[13px] text-[#f2ede4] focus:outline-none"
              >
                {(logTargets.length > 0 ? logTargets : ["luna-host.service", "luna-filmes.service"]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={80}
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
                placeholder="Filtro opcional (ex.: erro, kodi)"
                className="flex-1 h-10 px-3 rounded-xl bg-[#161a25] text-[13px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingLogs || !onFetchLogs}
                className="h-10 px-4 rounded-xl bg-[#f2ede4] text-[#11131a] text-[12px] font-medium cursor-pointer disabled:opacity-50"
              >
                {loadingLogs ? "Consultando…" : "Consultar"}
              </button>
            </form>
            {logStatus && <p className="text-[12px] text-[#8d94a7]">{logStatus}</p>}
            {logLines.length > 0 && (
              <pre className="rounded-2xl bg-[#0d0f15] p-3.5 text-[11px] leading-relaxed font-mono-tabular text-[#c7c2b8] overflow-x-auto max-h-72 overflow-y-auto whitespace-pre-wrap">
                {logLines.join("\n")}
              </pre>
            )}
          </div>
        )}

        {tab === "backup" && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#161a25] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-medium text-[#f2ede4]">
                  Backup sanitizado do Home Assistant (agendado)
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    backupHa?.disponivel
                      ? "bg-[#32c98e]/18 text-[#7be0b4]"
                      : "bg-[#222736] text-[#9aa1b4]"
                  }`}
                >
                  {backupHa?.disponivel ? "Verificado" : "Sem registro recente"}
                </span>
              </div>
              {backupHa?.disponivel ? (
                <div className="text-[12px] text-[#b7bccb] space-y-1 font-mono-tabular">
                  <p>Última execução: {formatBackupDate(backupHa.instante)}</p>
                  {backupHa.arquivo && <p>Arquivo: {backupHa.arquivo}</p>}
                  {backupHa.arquivos_incluidos != null && (
                    <p>
                      Arquivos: {backupHa.arquivos_incluidos}
                      {backupHa.sha256_curto ? ` · SHA-256 ${backupHa.sha256_curto}` : ""}
                    </p>
                  )}
                  {backupHa.escopo && (
                    <p className="font-sans text-[#8d94a7] pt-1">{backupHa.escopo}</p>
                  )}
                </div>
              ) : (
                <p className="text-[12px] text-[#8d94a7]">
                  Executado no HomeLab pelo timer luna-backup-ha; exclui segredos, auth e bancos SQLite.
                </p>
              )}
            </div>

            {onRunLunaBackup && (
              <div className="rounded-2xl bg-[#161a25] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-medium text-[#f2ede4]">
                    Backup operacional do banco Luna
                  </p>
                  <p className="text-[12px] text-[#8d94a7]">
                    Cópia verificada de memórias, regras e agenda local (sem segredos).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={runningBackup}
                  onClick={async () => {
                    setRunningBackup(true);
                    const res = await onRunLunaBackup();
                    setBackupStatus(res.resposta || null);
                    setRunningBackup(false);
                  }}
                  className="h-10 px-4 rounded-xl bg-[#f2ede4] text-[#11131a] text-[12px] font-medium cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {runningBackup ? "Gerando…" : "Gerar backup"}
                </button>
              </div>
            )}
            {backupStatus && <p className="text-[12px] text-[#d6d0c4]">{backupStatus}</p>}
          </div>
        )}
      </div>
    </ModalShell>
  );
};
