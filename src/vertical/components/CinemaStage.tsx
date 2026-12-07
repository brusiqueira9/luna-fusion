import React, { useCallback, useState } from "react";
import { CinemaModeState, MediaItem, MediaPlayerState } from "../../types/home";
import { formatDuration, hexToRgbaCss } from "../../utils/color";
import { TactileCard } from "../../components/TactileCard";
import {
  IconNext,
  IconPause,
  IconPlay,
  IconPrev,
  IconSearch,
  IconStop,
  IconTv,
  IconVolumeDown,
  IconVolumeUp,
} from "../../components/Icons";

interface CinemaStageProps {
  activeMedia: MediaItem | null;
  quickResumeItems: MediaItem[];
  player: MediaPlayerState;
  volumeKnown: boolean;
  cinemaMode: CinemaModeState;
  discreto: boolean;
  onToggleCinemaMode: () => void;
  onOpenSearch: () => void;
  onTogglePlay: () => void;
  onStopMedia: () => void;
  onStepMedia: (dir: -1 | 1) => void;
  onVolumeDelta: (delta: number) => void;
  onSeek: (seconds: number) => void;
  onSelectMedia: (item: MediaItem) => void;
  onOpenKodi: () => void;
  onOpenYouTube: () => void;
}

export const CinemaStage: React.FC<CinemaStageProps> = ({
  activeMedia,
  quickResumeItems,
  player,
  volumeKnown,
  cinemaMode,
  discreto,
  onToggleCinemaMode,
  onOpenSearch,
  onTogglePlay,
  onStopMedia,
  onStepMedia,
  onVolumeDelta,
  onSeek,
  onSelectMedia,
  onOpenKodi,
  onOpenYouTube,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (discreto) return;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      setParallax({ x: nx * -7, y: ny * -4 });
    },
    [discreto]
  );

  const handlePointerLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
  }, []);

  const progressPct =
    activeMedia && activeMedia.durationSec > 0
      ? Math.min(100, Math.max(0, (player.positionSec / activeMedia.durationSec) * 100))
      : 0;

  const isExpanded = Boolean(activeMedia && player.isPlaying);
  const accentHex = activeMedia?.accentTone || "#8ba1bd";

  return (
    <section
      aria-labelledby="v-cinema-heading"
      data-cinema-mode={isExpanded ? "playing" : "standby"}
      className="luna-vertical-band flex flex-col gap-2 min-h-0"
    >
      {/* Band Header */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2
            id="v-cinema-heading"
            className="font-display text-[16px] font-medium text-[#f2ede4] tracking-[-0.01em] whitespace-nowrap"
          >
            Cinema &amp; TV do Quarto
          </h2>
          <span className="text-[12px] text-[#8d94a7] hidden sm:inline truncate">
            Kodi · Jellyfin · BrazucaPlay
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleCinemaMode}
            aria-pressed={cinemaMode.habilitado}
            title="Escurece a luz do quarto durante Kodi e restaura ao pausar"
            className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              cinemaMode.habilitado
                ? "bg-[#e8a64b]/16 border-[#e8a64b]/40 text-[#f3cf8a]"
                : "bg-[#11151f] hover:bg-[#191f2d] border-[#f2ede4]/10 text-[#9aa1b4] hover:text-[#f2ede4]"
            }`}
          >
            <span>{cinemaMode.ativoAgora ? "Cinema · Escurecido" : "Cinema Auto"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="h-8 px-2.5 rounded-lg bg-[#11151f] hover:bg-[#191f2d] border border-[#f2ede4]/10 text-[#d6d0c4] hover:text-[#f2ede4] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <IconSearch className="w-3.5 h-3.5 shrink-0" />
            <span>Buscar títulos</span>
          </button>
        </div>
      </div>

      {/* Main Cinema Deck */}
      <div className="flex-1 min-h-0 flex flex-col gap-2.5">
        <TactileCard
          tiltEnabled={!discreto}
          maxTilt={1.2}
          rimColor={hexToRgbaCss(accentHex, isExpanded ? 0.36 : 0.2)}
          className="flex-1 min-h-0 v-cinema-hero v-surface relative rounded-[20px] overflow-hidden flex flex-col"
        >
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="relative flex-1 min-h-0 flex flex-col justify-between v-card-pad"
          >
            {/* Cinematic Backdrop Artwork */}
            {activeMedia && activeMedia.imageUrl && !failedImages[activeMedia.id] ? (
              <img
                src={activeMedia.imageUrl}
                alt={`Cena de ${activeMedia.title}`}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [activeMedia.id]: true }))
                }
                style={{
                  transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.06)`,
                  opacity: discreto ? 0.26 : isExpanded ? 0.94 : 0.66,
                }}
                className="pointer-events-none absolute -inset-3 w-[calc(100%+1.5rem)] h-[calc(100%+1.5rem)] object-cover object-center transition-[transform,opacity] duration-300 ease-out"
              />
            ) : (
              <div
                className="absolute inset-0 flex items-center justify-center text-[#3f465c]/55"
                style={{
                  background:
                    "radial-gradient(circle at 72% 35%, rgba(45, 58, 86, 0.28), rgba(11, 13, 19, 0.98) 72%)",
                }}
              >
                <IconTv className="w-11 h-11" />
              </div>
            )}

            {/* Measured Editorial Scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isExpanded
                  ? `linear-gradient(180deg, rgba(7,8,11,0.28) 0%, rgba(7,8,11,0.58) 46%, rgba(7,8,11,0.94) 100%)`
                  : `linear-gradient(180deg, rgba(8,10,15,0.34) 0%, rgba(8,10,15,0.62) 48%, rgba(7,8,11,0.95) 100%)`,
              }}
            />

            {/* Top Telemetry Metadata Line */}
            <div className="relative z-10 flex items-center justify-between gap-2 text-[12px] text-[#d0cabf]">
              <div className="flex items-center gap-2 min-w-0">
                <IconTv className="w-4 h-4 text-[#f2ede4] shrink-0" />
                <span className="truncate">
                  {activeMedia ? activeMedia.source : "Kodi"}
                  <span className="mx-1.5 opacity-40" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={
                      player.isPlaying ? "text-[#3ad18a] font-medium" : "text-[#a9b0c2]"
                    }
                  >
                    {activeMedia
                      ? player.isPlaying
                        ? "Reproduzindo agora"
                        : "Pausado na TV"
                      : "TV em espera"}
                  </span>
                </span>
              </div>

              <span className="font-mono-tabular text-[11.5px] text-[#d0cabf] shrink-0">
                {!volumeKnown
                  ? "Vol —"
                  : player.muted
                  ? "Mudo"
                  : `Vol ${player.volume}%`}
              </span>
            </div>

            {/* Active Media Content OR Standby Actions */}
            {activeMedia ? (
              <div className="relative z-10 mt-auto space-y-2.5">
                <div className="flex items-end justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <h3
                      className={`font-display font-medium leading-[1.1] tracking-[-0.025em] text-[#f5f1e8] truncate ${
                        isExpanded ? "text-[24px] sm:text-[26px]" : "text-[20px] sm:text-[22px]"
                      }`}
                    >
                      {activeMedia.title}
                    </h3>
                    <p className="mt-1 text-[12px] text-[#c7c2b8] flex flex-wrap items-center gap-1.5">
                      <span className="truncate">{activeMedia.subtitle}</span>
                      <span aria-hidden="true" className="opacity-45">
                        ·
                      </span>
                      <span className="font-mono-tabular text-[#f2ede4] whitespace-nowrap">
                        {formatDuration(player.positionSec)}
                        {activeMedia.durationSec > 0
                          ? ` / ${formatDuration(activeMedia.durationSec)}`
                          : ""}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Tactile Scrubbable Progress Bar */}
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Barra de progresso da reprodução na TV"
                  aria-valuemin={0}
                  aria-valuemax={activeMedia.durationSec || 100}
                  aria-valuenow={player.positionSec}
                  onClick={(e) => {
                    if (activeMedia.durationSec <= 0) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(
                      0,
                      Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
                    );
                    onSeek(Math.round(ratio * activeMedia.durationSec));
                  }}
                  onKeyDown={(e) => {
                    if (activeMedia.durationSec <= 0) return;
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      onSeek(Math.min(activeMedia.durationSec, player.positionSec + 30));
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      onSeek(Math.max(0, player.positionSec - 30));
                    }
                  }}
                  className="w-full h-3 flex items-center cursor-pointer group"
                >
                  <div className="w-full h-1.5 rounded-full bg-[#f2ede4]/20 overflow-hidden">
                    <div
                      className="h-full bg-[#f2ede4] rounded-full transition-[width] duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Transport & Volume Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      className="h-9 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#0c0e14] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {player.isPlaying ? (
                        <>
                          <IconPause className="w-3.5 h-3.5 shrink-0" />
                          <span>Pausar na TV</span>
                        </>
                      ) : (
                        <>
                          <IconPlay className="w-3.5 h-3.5 shrink-0" />
                          <span>Continuar na TV</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onStopMedia}
                      aria-label="Parar reprodução na TV"
                      className="h-9 px-3 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconStop className="w-3.5 h-3.5 shrink-0" />
                      <span>Parar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStepMedia(-1)}
                      aria-label="Episódio ou título anterior"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconPrev className="w-3.5 h-3.5 shrink-0" />
                      <span>Anterior</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStepMedia(1)}
                      aria-label="Próximo episódio ou título"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Próximo</span>
                      <IconNext className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(-5)}
                      aria-label="Diminuir volume da TV"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeDown className="w-3.5 h-3.5 shrink-0" />
                      <span>Vol −</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(5)}
                      aria-label="Aumentar volume da TV"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Vol +</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10 mt-auto space-y-2.5">
                <div className="min-w-0">
                  <h3 className="font-display text-[20px] font-medium leading-[1.15] tracking-[-0.02em] text-[#f2ede4]">
                    Nenhuma reprodução recente na TV do Quarto
                  </h3>
                  <p className="mt-1 text-[12px] text-[#a9b0c2]">
                    Escolha um filme ou série no catálogo ou abra Kodi/YouTube.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onOpenSearch}
                      className="h-9 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#0c0e14] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconSearch className="w-3.5 h-3.5 shrink-0" />
                      <span>Buscar títulos</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenKodi}
                      className="h-9 px-3 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Abrir Kodi
                    </button>
                    <button
                      type="button"
                      onClick={onOpenYouTube}
                      className="h-9 px-3 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      YouTube
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(-5)}
                      aria-label="Diminuir volume da TV"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeDown className="w-3.5 h-3.5 shrink-0" />
                      <span>Vol −</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(5)}
                      aria-label="Aumentar volume da TV"
                      className="h-9 px-2.5 rounded-xl bg-[#11151f]/90 hover:bg-[#1b2130] border border-[#f2ede4]/12 text-[#f2ede4] text-[12px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Vol +</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </TactileCard>

        {/* Quick Resume Strip (2 side-by-side editorial tiles) */}
        {quickResumeItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
            {quickResumeItems.map((item) => {
              const pct =
                item.durationSec > 0
                  ? Math.round((item.positionSec / item.durationSec) * 100)
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMedia(item)}
                  className="group v-resume-card relative rounded-[16px] overflow-hidden text-left border border-[#f2ede4]/[0.08] hover:border-[#f2ede4]/25 flex flex-col justify-end bg-[#0f131c] transition-all cursor-pointer"
                >
                  {item.imageUrl && !failedImages[item.id] ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      style={{ opacity: discreto ? 0.24 : 0.72 }}
                      className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-[#121620] flex items-center justify-center text-[#3f465c]/40">
                      <IconTv className="w-6 h-6" />
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(10,12,18,0.42) 0%, rgba(7,8,11,0.94) 100%)",
                    }}
                  />

                  <div className="relative z-10 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#c4bfb5]">
                      <span className="truncate">Retomar · {item.source}</span>
                      {item.durationSec > 0 && (
                        <span className="font-mono-tabular shrink-0">{pct}%</span>
                      )}
                    </div>
                    <p className="mt-0.5 font-display text-[14px] font-medium text-[#f2ede4] leading-tight truncate">
                      {item.title}
                    </p>
                    <div className="mt-2 w-full h-[3px] rounded-full bg-[#f2ede4]/20 overflow-hidden">
                      <div
                        className="h-full bg-[#f2ede4] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
