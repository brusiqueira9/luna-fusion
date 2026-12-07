import React, { useRef, useState } from "react";
import gsap from "gsap";
import { BedroomLightState, SceneId, ScenePreset } from "../../types/home";
import { SCENE_PRESETS } from "../../data/initialState";
import { hexToRgbaCss } from "../../utils/color";
import { computeDimmerPercent } from "../verticalLogic";
import { TactileCard } from "../../components/TactileCard";
import {
  IconBook,
  IconBulb,
  IconDots,
  IconFilm,
  IconMoon,
  IconSunset,
} from "../../components/Icons";

interface LightInstrumentProps {
  light: BedroomLightState;
  activeLightHex: string;
  activeSceneId: SceneId | null;
  discreto: boolean;
  onToggleLight: () => void;
  onScrubBrightness: (brightness: number, commit?: boolean) => void;
  onOpenLightModal: () => void;
  onSelectScene: (scene: ScenePreset, e?: React.MouseEvent<HTMLButtonElement>) => void;
}

const DIMMER_TICKS = [0, 25, 50, 75, 100];

function SceneIcon({ id, className }: { id: SceneId; className?: string }) {
  switch (id) {
    case "cinema":
      return <IconFilm className={className} />;
    case "relaxar":
      return <IconSunset className={className} />;
    case "leitura":
      return <IconBook className={className} />;
    case "dormir":
      return <IconMoon className={className} />;
  }
}

export const LightInstrument: React.FC<LightInstrumentProps> = ({
  light,
  activeLightHex,
  activeSceneId,
  discreto,
  onToggleLight,
  onScrubBrightness,
  onOpenLightModal,
  onSelectScene,
}) => {
  const dimmerTileRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    moved: false,
    lastPct: 0,
  });
  const [isScrubbing, setIsScrubbing] = useState(false);

  const effectivePercent = light.isOn ? light.brightness : 0;

  const getPctFromPointer = (clientX: number): number => {
    const el = dimmerTileRef.current;
    if (!el) return light.brightness;
    const rect = el.getBoundingClientRect();
    return computeDimmerPercent(clientX, rect.left, rect.width);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-light-options='true']")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
      lastPct: effectivePercent,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    if (!ds.moved && Math.abs(e.clientX - ds.startX) > 6) {
      ds.moved = true;
      setIsScrubbing(true);
    }
    if (ds.moved) {
      const pct = getPctFromPointer(e.clientX);
      if (pct !== ds.lastPct) {
        ds.lastPct = pct;
        onScrubBrightness(pct, false);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = ds.moved;
    const finalPct = ds.lastPct;
    ds.active = false;
    ds.moved = false;
    setIsScrubbing(false);

    if (wasMoved) {
      onScrubBrightness(finalPct, true);
    } else {
      if (dimmerTileRef.current) {
        gsap.fromTo(
          dimmerTileRef.current,
          { scale: 0.985 },
          { scale: 1, duration: 0.34, ease: "elastic.out(1, 0.55)" }
        );
      }
      onToggleLight();
    }
  };

  const modeReadout = light.isOn
    ? light.colorMode === "color"
      ? "Cor RGB"
      : `${light.kelvin}K`
    : "Desligada";

  const renderDimmerFace = (inverted: boolean) => (
    <div
      className={`h-full w-full v-card-pad flex flex-col justify-between select-none ${
        inverted ? "text-[#101218]" : "text-[#ece8df]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              inverted ? "bg-[#101218]/12 text-[#101218]" : "bg-[#181c28] text-[#d6d0c4]"
            }`}
          >
            <IconBulb className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-[17px] font-medium leading-tight truncate">
              {light.name}
            </h3>
            <p
              className={`text-[11.5px] font-mono-tabular truncate ${
                inverted ? "text-[#101218]/72" : "text-[#8e95a8]"
              }`}
            >
              {light.model} · {modeReadout}
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            inverted ? "text-[#101218]" : "text-[#b4bac9]"
          }`}
        >
          <IconDots className="w-4 h-4" />
        </span>
      </div>

      <div className="mt-auto pt-2">
        <div className="flex items-baseline justify-between gap-3">
          <span
            className={`text-[11px] truncate ${
              inverted ? "text-[#101218]/65" : "text-[#80879c]"
            }`}
          >
            {isScrubbing ? "Deslize para ajustar" : "Toque ou arraste"}
          </span>
          <span className="font-display font-light text-[34px] leading-none tabular-nums shrink-0 tracking-[-0.03em]">
            {light.isOn ? `${light.brightness}%` : "Off"}
          </span>
        </div>

        {/* Engraved hardware dimmer scale */}
        <div
          aria-hidden="true"
          className={`mt-2.5 pt-1.5 border-t flex items-center justify-between font-mono-tabular text-[9.5px] ${
            inverted
              ? "border-[#101218]/15 text-[#101218]/55"
              : "border-[#f2ede4]/10 text-[#6e7588]"
          }`}
        >
          {DIMMER_TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <section
      aria-labelledby="v-quarto-heading"
      className="luna-vertical-band flex flex-col gap-2 min-h-0"
    >
      <div className="flex items-baseline justify-between shrink-0">
        <h2
          id="v-quarto-heading"
          className="font-display text-[16px] font-medium text-[#f2ede4] tracking-[-0.01em]"
        >
          Quarto
        </h2>
        <span className="text-[12px] text-[#8d94a7]">Iluminação e cenas</span>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
        {/* Hardware Horizontal Dimmer Fader */}
        <TactileCard
          tiltEnabled={!discreto}
          maxTilt={1.2}
          rimColor={hexToRgbaCss(activeLightHex, light.isOn ? 0.36 : 0.16)}
          className="sm:col-span-6 v-surface v-dimmer-card relative rounded-[20px] overflow-hidden min-h-0"
        >
          <div
            ref={dimmerTileRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="slider"
            tabIndex={0}
            aria-label="Dimmer horizontal da Luz do Quarto Elgin T120"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={effectivePercent}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                onScrubBrightness(Math.min(100, effectivePercent + 5), true);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                onScrubBrightness(Math.max(0, effectivePercent - 5), true);
              } else if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onToggleLight();
              }
            }}
            className="relative h-full w-full transition-colors overflow-hidden cursor-ew-resize touch-none"
          >
            <div className="relative z-10 h-full">{renderDimmerFace(false)}</div>

            {/* Lit Surface Layer with Clipped High-Contrast Inverted Ink */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 pointer-events-none"
              style={{
                clipPath: `inset(0 ${100 - effectivePercent}% 0 0)`,
                transition: isScrubbing
                  ? "none"
                  : "clip-path 260ms cubic-bezier(0.16, 1, 0.3, 1)",
                background:
                  light.colorMode === "color"
                    ? `linear-gradient(125deg, #f4efe6 0%, color-mix(in srgb, #f4efe6 72%, ${light.colorHex}) 100%)`
                    : `linear-gradient(125deg, #f6f1e8 0%, ${hexToRgbaCss(activeLightHex, 0.94)} 100%)`,
              }}
            >
              {renderDimmerFace(true)}
            </div>

            {/* Razor Edge Luminance Line */}
            {effectivePercent > 2 && effectivePercent < 99 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 z-20 w-[2px] -translate-x-1/2"
                style={{
                  left: `${effectivePercent}%`,
                  background: hexToRgbaCss(activeLightHex, 0.85),
                  boxShadow: `0 0 12px ${hexToRgbaCss(activeLightHex, 0.55)}`,
                  transition: isScrubbing ? "none" : "left 260ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            )}

            {/* Single accessible hit-target above clip layer for the Kelvin/RGB modal */}
            <button
              type="button"
              data-light-options="true"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightModal();
              }}
              aria-label="Abrir temperatura Kelvin e cores da Luz do Quarto"
              className="absolute top-3.5 right-3.5 z-30 w-9 h-9 rounded-lg cursor-pointer bg-transparent hover:bg-[#f2ede4]/10 transition-colors"
            />
          </div>
        </TactileCard>

        {/* 2x2 Architectural Scene Keys */}
        <div className="sm:col-span-6 grid grid-cols-2 grid-rows-2 gap-2.5 min-h-0">
          {SCENE_PRESETS.map((scene) => {
            const isActive = activeSceneId === scene.id;
            const isLitStyle = isActive && scene.id !== "dormir";
            const isSleepActive = isActive && scene.id === "dormir";
            return (
              <button
                key={scene.id}
                type="button"
                onClick={(e) => onSelectScene(scene, e)}
                aria-pressed={isActive}
                className={`tactile-surface v-scene-card rounded-[16px] text-left flex flex-col justify-between min-h-0 overflow-hidden transition-colors cursor-pointer ${
                  isLitStyle
                    ? "bg-[#f2ede4] text-[#101218] border-[#f2ede4]"
                    : isSleepActive
                    ? "bg-[#1a1f2e] text-[#f2ede4] border-[#f2ede4]/25"
                    : "v-surface hover:bg-[#171c28] text-[#ece8df]"
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`v-scene-icon rounded-lg flex items-center justify-center shrink-0 ${
                        isLitStyle
                          ? "bg-[#101218]/10 text-[#101218]"
                          : "bg-[#181c28] text-[#d0cabf]"
                      }`}
                    >
                      <SceneIcon id={scene.id} className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {scene.isOn && (
                      <span
                        aria-hidden="true"
                        className="w-3 h-[3px] rounded-full"
                        style={{
                          backgroundColor: isLitStyle ? "#101218" : scene.colorHex,
                          opacity: isLitStyle ? 0.45 : 0.85,
                        }}
                      />
                    )}
                    <span
                      className={`text-[11px] font-mono-tabular ${
                        isLitStyle ? "text-[#101218]/75" : "text-[#8e95a8]"
                      }`}
                    >
                      {scene.isOn ? `${scene.brightness}%` : "Off"}
                    </span>
                  </div>
                </div>

                <div className="mt-1 min-w-0">
                  <p className="font-display text-[15px] font-medium leading-[1.15] truncate">
                    {scene.name}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] leading-[1.2] truncate ${
                      isLitStyle ? "text-[#101218]/65" : "text-[#8a92a6]"
                    }`}
                  >
                    {isActive
                      ? scene.id === "dormir"
                        ? "Rotina noturna ativa"
                        : "Cena ativa"
                      : scene.id === "dormir"
                      ? "Luz off · PCs em 60s"
                      : scene.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
