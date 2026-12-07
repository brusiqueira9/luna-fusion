import React, { useRef, useState } from "react";
import gsap from "gsap";
import { BedroomLightState, SceneId, ScenePreset } from "../types/home";
import { SCENE_PRESETS } from "../data/initialState";
import { getActiveLightHex, hexToRgbaCss } from "../utils/color";
import { TactileCard } from "./TactileCard";
import {
  IconBook,
  IconBulb,
  IconDots,
  IconFilm,
  IconMoon,
  IconSunset,
} from "./Icons";

interface LightSectionProps {
  light: BedroomLightState;
  activeSceneId: SceneId | null;
  onToggleLight: () => void;
  onScrubBrightness: (brightness: number, commit?: boolean) => void;
  onSelectScene: (scene: ScenePreset) => void;
  onOpenLightModal: () => void;
  discreetMode?: boolean;
}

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

export const LightSection: React.FC<LightSectionProps> = ({
  light,
  activeSceneId,
  onToggleLight,
  onScrubBrightness,
  onSelectScene,
  onOpenLightModal,
  discreetMode = false,
}) => {
  const tileRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    moved: false,
    lastPct: light.brightness,
  });
  const [isScrubbing, setIsScrubbing] = useState(false);

  const effectivePercent = light.isOn ? light.brightness : 0;
  const activeLightHex = getActiveLightHex(
    light.isOn,
    light.colorMode,
    light.kelvin,
    light.colorHex
  );

  const computePercentFromClientX = (clientX: number): number => {
    const el = tileRef.current;
    if (!el) return light.brightness;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return Math.round(Math.max(0, Math.min(100, ratio * 100)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not start scrubbing if clicking the options button
    if ((e.target as HTMLElement).closest("[data-light-options='true']")) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
      lastPct: effectivePercent,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;

    const dx = Math.abs(e.clientX - ds.startX);
    if (!ds.moved && dx > 6) {
      ds.moved = true;
      setIsScrubbing(true);
    }

    if (ds.moved) {
      const pct = computePercentFromClientX(e.clientX);
      if (pct !== ds.lastPct) {
        ds.lastPct = pct;
        onScrubBrightness(pct, false);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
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
      // Physical ha-fusion spring press feedback on quick tap
      if (tileRef.current) {
        gsap.fromTo(
          tileRef.current,
          { scale: 0.985 },
          { scale: 1, duration: 0.36, ease: "elastic.out(1, 0.55)" }
        );
      }
      onToggleLight();
    }
  };

  const handleSceneClick = (
    scene: ScenePreset,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    gsap.fromTo(
      e.currentTarget,
      { scale: 0.96 },
      { scale: 1, duration: 0.38, ease: "elastic.out(1, 0.55)" }
    );
    onSelectScene(scene);
  };

  const statusText = light.isOn
    ? light.colorMode === "color"
      ? `${light.brightness}% · Cor personalizada`
      : `${light.brightness}% · ${light.kelvin}K`
    : "Desligada";

  const renderTileContent = (inverted: boolean) => (
    <div
      className={`h-full w-full p-6 flex flex-col justify-between select-none ${
        inverted ? "text-[#11131a]" : "text-[#ece8df]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            inverted ? "bg-[#11131a]/10 text-[#11131a]" : "bg-[#1a1e2a] text-[#d6d0c4]"
          }`}
        >
          <IconBulb className="w-5 h-5" />
        </div>

        {/* Options trigger (only interactive in base/top overlay) */}
        <button
          type="button"
          data-light-options="true"
          onClick={(ev) => {
            ev.stopPropagation();
            onOpenLightModal();
          }}
          aria-label="Abrir temperatura Kelvin e cores da Luz do Quarto"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
            inverted
              ? "hover:bg-[#11131a]/12 text-[#11131a]"
              : "hover:bg-[#232838] text-[#b7bccb] hover:text-[#f2ede4]"
          }`}
        >
          <IconDots className="w-5 h-5" />
        </button>
      </div>

      <div className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-[22px] font-medium leading-tight tracking-[-0.01em]">
              {light.name}
            </h3>
            <p
              className={`mt-1 text-[13px] ${
                inverted ? "text-[#11131a]/70" : "text-[#8d94a7]"
              }`}
            >
              {light.model} · {statusText}
            </p>
          </div>

          <div className="text-right">
            <span className="font-display font-light text-[40px] leading-none tabular-nums">
              {light.isOn ? `${light.brightness}%` : "Off"}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-[12px]">
          <span className={inverted ? "text-[#11131a]/60" : "text-[#6d7488]"}>
            {isScrubbing
              ? "Arraste na horizontal para ajustar o brilho"
              : "Toque para alternar ou arraste para dimerizar"}
          </span>
          {light.isOn && light.colorMode === "color" && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: light.colorHex }}
              />
              <span className={inverted ? "text-[#11131a]/75" : "text-[#b7bccb]"}>
                Cor ativa
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section aria-labelledby="section-quarto-heading" className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2
          id="section-quarto-heading"
          className="font-display text-[19px] font-medium text-[#f2ede4] tracking-[-0.01em]"
        >
          Quarto
        </h2>
        <span className="text-[12px] text-[#7d8496]">
          Iluminação física e cenas ambientais
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Main Physical Scrubbing Dimmer Tile (Luz do Quarto · Elgin T120) */}
        <TactileCard
          tiltEnabled={!discreetMode}
          maxTilt={1.5}
          rimColor={hexToRgbaCss(activeLightHex, light.isOn ? 0.36 : 0.2)}
          className="xl:col-span-6 relative min-h-[214px] rounded-[22px] bg-[#13161f]/92 overflow-hidden"
        >
          <div
            ref={tileRef}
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
            className="relative h-full w-full hover:bg-[#171b26]/70 transition-colors overflow-hidden cursor-ew-resize touch-none"
          >
            {/* Base Layer (Off / Unfilled obsidian) */}
            <div className="relative z-10 h-full">{renderTileContent(false)}</div>

            {/* Warm Ivory #f2ede4 Physical Fill Layer with Subtle Color Tint */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 pointer-events-none"
              style={{
                clipPath: `inset(0 ${100 - effectivePercent}% 0 0)`,
                transition: isScrubbing
                  ? "none"
                  : "clip-path 320ms cubic-bezier(0.16, 1, 0.3, 1)",
                background:
                  light.colorMode === "color"
                    ? `linear-gradient(125deg, #f2ede4 0%, color-mix(in srgb, #f2ede4 74%, ${light.colorHex}) 100%)`
                    : `linear-gradient(125deg, #f5f0e7 0%, ${hexToRgbaCss(activeLightHex, 0.94)} 100%)`,
              }}
            >
              {renderTileContent(true)}
            </div>

            {/* Atmospheric Luminous Rim along active fill edge */}
            {effectivePercent > 2 && effectivePercent < 99 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 z-20 w-2.5 -translate-x-1/2"
                style={{
                  left: `${effectivePercent}%`,
                  background: `linear-gradient(90deg, transparent, ${hexToRgbaCss(activeLightHex, 0.48)}, transparent)`,
                  filter: "blur(2.5px)",
                  transition: isScrubbing ? "none" : "left 320ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            )}

            {/* Interactive overlay for '...' options button so it stays clickable above clipped layer */}
            <button
              type="button"
              data-light-options="true"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightModal();
              }}
              aria-label="Abrir ajustes de temperatura Kelvin e cor"
              className="absolute top-6 right-6 z-30 w-10 h-10 rounded-xl cursor-pointer bg-transparent"
            />
          </div>
        </TactileCard>

        {/* 4 Real Bedroom Scene Tiles */}
        <div className="xl:col-span-6 grid grid-cols-2 gap-4">
          {SCENE_PRESETS.map((scene) => {
            const isActive = activeSceneId === scene.id;
            const isLitStyle = isActive && scene.id !== "dormir";
            const isSleepActive = isActive && scene.id === "dormir";

            return (
              <button
                key={scene.id}
                type="button"
                onClick={(e) => handleSceneClick(scene, e)}
                className={`tactile-surface rounded-[22px] p-5 text-left flex flex-col justify-between min-h-[99px] transition-colors duration-200 cursor-pointer ${
                  isLitStyle
                    ? "bg-[#f2ede4] text-[#11131a]"
                    : isSleepActive
                    ? "bg-[#1e2332] text-[#f2ede4]"
                    : "bg-[#13161f]/92 hover:bg-[#1a1e2a] text-[#ece8df]"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isLitStyle
                        ? "bg-[#11131a]/10 text-[#11131a]"
                        : "bg-[#1a1e2a] text-[#c9c3b8]"
                    }`}
                  >
                    <SceneIcon id={scene.id} className="w-[18px] h-[18px]" />
                  </div>
                  <span
                    className={`text-[12px] font-mono-tabular ${
                      isLitStyle ? "text-[#11131a]/75" : "text-[#8d94a7]"
                    }`}
                  >
                    {scene.isOn ? `${scene.brightness}%` : "Off"}
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-display text-[17px] font-medium leading-tight">
                    {scene.name}
                  </p>
                  <p
                    className={`mt-0.5 text-[12px] ${
                      isLitStyle ? "text-[#11131a]/65" : "text-[#7d8496]"
                    }`}
                  >
                    {isActive ? "Cena ativa" : scene.subtitle}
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
