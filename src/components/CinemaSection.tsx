import React, { useState } from "react";
import { CinemaModeState, MediaItem, MediaPlayerState } from "../types/home";
import { formatDuration, hexToRgbaCss } from "../utils/color";
import { TactileCard } from "./TactileCard";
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
} from "./Icons";

interface CinemaSectionProps {
  activeMedia: MediaItem | null;
  player: MediaPlayerState;
  quickResumeItems: MediaItem[];
  volumeKnown?: boolean;
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (seconds: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onVolumeDelta: (delta: number) => void;
  onSelectMedia: (item: MediaItem) => void;
  onOpenSearchModal: () => void;
  onOpenYouTube?: () => void;
  onOpenKodi?: () => void;
  cinemaMode?: CinemaModeState;
  onUpdateCinemaMode?: (patch: Partial<CinemaModeState>) => void;
  discreetMode?: boolean;
}

export const CinemaSection: React.FC<CinemaSectionProps> = ({
  activeMedia,
  player,
  quickResumeItems,
  volumeKnown = true,
  onTogglePlay,
  onStop,
  onSeek,
  onPrev,
  onNext,
  onVolumeDelta,
  onSelectMedia,
  onOpenSearchModal,
  onOpenYouTube,
  onOpenKodi,
  cinemaMode,
  onUpdateCinemaMode,
  discreetMode = false,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const accentHex = activeMedia?.accentTone || "#6c8ab5";
  const hasDuration = Boolean(activeMedia && activeMedia.durationSec > 0);
  const progressPct =
    activeMedia && activeMedia.durationSec > 0
      ? Math.min(100, Math.max(0, (player.positionSec / activeMedia.durationSec) * 100))
      : 0;

  const handlePosterPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (discreetMode || !activeMedia) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    setParallax({ x: nx * -8, y: ny * -5 });
  };

  const handlePosterPointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeMedia || activeMedia.durationSec <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Math.round(ratio * activeMedia.durationSec));
  };

  const showActivePoster = Boolean(
    activeMedia && activeMedia.imageUrl && !failedImages[activeMedia.id]
  );

  return (
    <section aria-labelledby="section-cinema-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h2
            id="section-cinema-heading"
            className="font-display text-[19px] font-medium text-[#f2ede4] tracking-[-0.01em]"
          >
            Cinema &amp; TV do Quarto
          </h2>
          <span className="text-[12px] text-[#7d8496]">
            Kodi · Jellyfin · BrazucaPlay
          </span>
        </div>
        {cinemaMode && onUpdateCinemaMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateCinemaMode({ habilitado: !cinemaMode.habilitado })}
              aria-pressed={cinemaMode.habilitado}
              title="Escurece a luz do quarto automaticamente quando o Kodi inicia e restaura ao pausar (nunca acende luz apagada)"
              className={`h-8 px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                cinemaMode.habilitado
                  ? "bg-[#e5a540]/18 border border-[#e5a540]/40 text-[#f3cf8a]"
                  : "bg-[#161a25] border border-[#222736] text-[#9aa1b4] hover:text-[#f2ede4]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  cinemaMode.ativoAgora
                    ? "bg-[#e5a540]"
                    : cinemaMode.habilitado
                    ? "bg-[#32c98e]"
                    : "bg-[#6d7488]"
                }`}
                aria-hidden="true"
              />
              <span>
                {cinemaMode.ativoAgora
                  ? "Cinema Auto · Escurecido"
                  : cinemaMode.suspensoManual
                  ? "Cinema Auto · Manual"
                  : cinemaMode.habilitado
                  ? `Cinema Auto (${cinemaMode.brilhoCinemaPct}%)`
                  : "Cinema Auto"}
              </span>
            </button>
            {cinemaMode.habilitado && (
              <button
                type="button"
                onClick={() => onUpdateCinemaMode({ somenteANoite: !cinemaMode.somenteANoite })}
                aria-pressed={cinemaMode.somenteANoite}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  cinemaMode.somenteANoite
                    ? "bg-[#f2ede4] text-[#11131a]"
                    : "bg-[#161a25] text-[#8d94a7] hover:text-[#f2ede4]"
                }`}
              >
                Só noite
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Wide Cinematic Stage with Parallax + Accent Rim */}
        <TactileCard
          tiltEnabled={!discreetMode}
          maxTilt={1.5}
          rimColor={hexToRgbaCss(accentHex, 0.34)}
          className="xl:col-span-8 relative rounded-[22px] bg-[#13161f] overflow-hidden min-h-[300px] flex flex-col justify-end"
          style={{
            boxShadow: discreetMode
              ? undefined
              : `0 16px 40px -18px ${hexToRgbaCss(accentHex, 0.36)}, inset 0 1px 0 rgba(242,237,228,0.08)`,
          }}
        >
          <div
            onPointerMove={handlePosterPointerMove}
            onPointerLeave={handlePosterPointerLeave}
            className="relative flex-1 flex flex-col justify-end min-h-[300px]"
          >
            {/* Backdrop Image with Parallax & Clean Obsidian Fallback */}
            {showActivePoster && activeMedia ? (
              <img
                src={activeMedia.imageUrl}
                alt={`Cena de ${activeMedia.title}`}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [activeMedia.id]: true }))
                }
                style={{
                  transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.06)`,
                  opacity: discreetMode ? 0.38 : 1,
                }}
                className="pointer-events-none absolute -inset-3 w-[calc(100%+1.5rem)] h-[calc(100%+1.5rem)] object-cover object-center transition-transform duration-300 ease-out"
              />
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{
                  background:
                    "linear-gradient(155deg, #171c29 0%, #10131c 56%, #08090d 100%)",
                }}
              >
                <IconTv className="w-16 h-16 text-[#3f465c]/65 -translate-y-6" />
              </div>
            )}

            {/* Measured Contrast Scrim + Ambient Film Accent Wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `
                  linear-gradient(180deg, rgba(8,9,13,0.28) 0%, rgba(8,9,13,0.62) 45%, rgba(8,9,13,0.94) 100%),
                  radial-gradient(ellipse at 72% 38%, ${hexToRgbaCss(accentHex, discreetMode ? 0.04 : 0.16)}, transparent 65%)
                `,
              }}
            />

            {/* Top Metadata Strip */}
            <div className="relative z-10 p-6 pb-0 flex items-center justify-between text-[12px] text-[#d6d0c4]">
              <div className="flex items-center gap-2">
                <IconTv className="w-4 h-4 text-[#f2ede4]" />
                <span>TV do Quarto</span>
                <span aria-hidden="true">·</span>
                <span>{activeMedia ? activeMedia.source : "Kodi"}</span>
                <span aria-hidden="true">·</span>
                <span className={player.isPlaying ? "text-[#32c98e] font-medium" : ""}>
                  {activeMedia ? (player.isPlaying ? "Reproduzindo" : "Pausado") : "Em espera"}
                </span>
              </div>
              <span className="font-mono-tabular text-[#d6d0c4]">
                {!volumeKnown
                  ? "Vol —"
                  : player.muted
                  ? "Mudo"
                  : `Vol ${player.volume}%`}
              </span>
            </div>

            {/* Bottom Content & Interactive Controls */}
            {activeMedia ? (
              <div className="relative z-10 p-6 mt-auto space-y-5">
                <div>
                  <h3 className="font-display text-[28px] sm:text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-[#f2ede4]">
                    {activeMedia.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#c7c2b8] flex flex-wrap items-center gap-2">
                    <span>{activeMedia.subtitle}</span>
                    {(hasDuration || player.positionSec > 0) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[#f2ede4]">
                          {hasDuration
                            ? `${formatDuration(player.positionSec)} / ${formatDuration(activeMedia.durationSec)}`
                            : formatDuration(player.positionSec)}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {/* Interactive Scrubbable Progress Bar */}
                <div className="space-y-1.5">
                  <div
                    role="slider"
                    tabIndex={hasDuration ? 0 : -1}
                    aria-label="Barra de progresso da reprodução na TV"
                    aria-valuemin={0}
                    aria-valuemax={activeMedia.durationSec || 100}
                    aria-valuenow={player.positionSec}
                    onClick={handleBarClick}
                    onKeyDown={(e) => {
                      if (!hasDuration) return;
                      if (e.key === "ArrowRight") {
                        e.preventDefault();
                        onSeek(Math.min(activeMedia.durationSec, player.positionSec + 30));
                      } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        onSeek(Math.max(0, player.positionSec - 30));
                      }
                    }}
                    className={`w-full h-3 flex items-center group ${hasDuration ? "cursor-pointer" : "cursor-default"}`}
                  >
                    <div className="relative w-full h-1.5 rounded-full bg-[#f2ede4]/20 overflow-hidden">
                      <div
                        className="h-full bg-[#f2ede4] rounded-full transition-[width] duration-150"
                        style={{
                          width: `${progressPct}%`,
                          boxShadow: "0 0 10px rgba(242,237,228,0.45)",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      className="h-11 px-5 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {player.isPlaying ? (
                        <>
                          <IconPause className="w-4 h-4" />
                          <span>Pausar na TV</span>
                        </>
                      ) : (
                        <>
                          <IconPlay className="w-4 h-4" />
                          <span>Continuar na TV</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onStop}
                      aria-label="Parar reprodução na TV"
                      title="Parar"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconStop className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Parar</span>
                    </button>

                    <button
                      type="button"
                      onClick={onPrev}
                      aria-label="Episódio ou título anterior"
                      title="Anterior"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconPrev className="w-4 h-4" />
                      <span className="hidden sm:inline">Anterior</span>
                    </button>

                    <button
                      type="button"
                      onClick={onNext}
                      aria-label="Próximo episódio ou título"
                      title="Próximo"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span className="hidden sm:inline">Próximo</span>
                      <IconNext className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(-5)}
                      aria-label="Diminuir volume da TV"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeDown className="w-4 h-4" />
                      <span>Vol -</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(5)}
                      aria-label="Aumentar volume da TV"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeUp className="w-4 h-4" />
                      <span>Vol +</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10 p-6 mt-auto space-y-5">
                <div>
                  <h3 className="font-display text-[24px] sm:text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-[#f2ede4]">
                    Nenhuma reprodução recente na TV do Quarto
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#9aa1b4]">
                    Pesquise um filme ou série no catálogo ou abra um aplicativo diretamente na TV.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenSearchModal}
                      className="h-11 px-5 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#11131a] text-[13px] font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconSearch className="w-4 h-4" />
                      <span>Explorar catálogo</span>
                    </button>

                    {onOpenKodi && (
                      <button
                        type="button"
                        onClick={onOpenKodi}
                        className="glass-poster-control h-11 px-4 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <IconTv className="w-4 h-4" />
                        <span>Abrir Kodi</span>
                      </button>
                    )}

                    {onOpenYouTube && (
                      <button
                        type="button"
                        onClick={onOpenYouTube}
                        className="glass-poster-control h-11 px-4 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>YouTube na TV</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(-5)}
                      aria-label="Diminuir volume da TV"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeDown className="w-4 h-4" />
                      <span>Vol -</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVolumeDelta(5)}
                      aria-label="Aumentar volume da TV"
                      className="glass-poster-control h-11 px-3.5 rounded-xl border border-[#f2ede4]/12 hover:border-[#f2ede4]/28 text-[#f2ede4] text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <IconVolumeUp className="w-4 h-4" />
                      <span>Vol +</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </TactileCard>

        {/* Right Column: Search Tile + Quick Resume Tiles or TV Shortcuts */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <button
            type="button"
            onClick={onOpenSearchModal}
            className="tactile-surface rounded-[22px] bg-[#13161f] hover:bg-[#1a1e2a] transition-colors p-5 text-left flex items-center justify-between gap-4 cursor-pointer group"
          >
            <div>
              <p className="font-display text-[17px] font-medium text-[#f2ede4]">
                O que vamos assistir?
              </p>
              <p className="mt-0.5 text-[12px] text-[#8d94a7]">
                Buscar no Jellyfin e BrazucaPlay
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#1a1e2a] group-hover:bg-[#f2ede4] group-hover:text-[#11131a] text-[#d6d0c4] flex items-center justify-center transition-colors shrink-0">
              <IconSearch className="w-[18px] h-[18px]" />
            </div>
          </button>

          {quickResumeItems.length > 0 ? (
            <div className="flex-1 flex flex-col gap-4">
              {quickResumeItems.map((item) => {
                const isSelected = activeMedia?.id === item.id;
                const pct =
                  item.durationSec > 0
                    ? Math.round((item.positionSec / item.durationSec) * 100)
                    : 0;
                const showPoster = Boolean(item.imageUrl && !failedImages[item.id]);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectMedia(item)}
                    className={`group flex-1 relative rounded-[22px] overflow-hidden text-left min-h-[104px] p-5 flex flex-col justify-end border border-[#f2ede4]/10 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                      isSelected ? "ring-1 ring-[#f2ede4]/60" : "hover:border-[#f2ede4]/24"
                    }`}
                  >
                    {showPoster ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        style={{ opacity: discreetMode ? 0.32 : 0.88 }}
                        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 flex items-start justify-end p-4"
                        style={{
                          background: "linear-gradient(145deg, #191f2e 0%, #10141f 100%)",
                        }}
                      >
                        <IconTv className="w-6 h-6 text-[#4d566f]" />
                      </div>
                    )}

                    <div
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(13,15,21,0.38) 0%, rgba(8,9,13,0.92) 100%)",
                      }}
                    />

                    <div className="relative z-10 w-full">
                      <div className="flex items-center justify-between text-[11px] text-[#c9c3b8]">
                        <span>Retomar · {item.source}</span>
                        {item.durationSec > 0 ? (
                          <span className="font-mono-tabular">{pct}%</span>
                        ) : item.positionSec > 0 ? (
                          <span className="font-mono-tabular">{formatDuration(item.positionSec)}</span>
                        ) : null}
                      </div>
                      <p className="mt-1 font-display text-[17px] font-medium text-[#f2ede4] leading-snug truncate">
                        {item.title}
                      </p>
                      {item.durationSec > 0 && (
                        <div className="mt-2.5 w-full h-1 rounded-full bg-[#f2ede4]/20 overflow-hidden">
                          <div
                            className="h-full bg-[#f2ede4] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 rounded-[22px] bg-[#13161f]/90 border border-[#f2ede4]/8 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="font-display text-[16px] font-medium text-[#f2ede4]">
                  Atalhos da TV do Quarto
                </p>
                <p className="mt-1 text-[12px] text-[#8d94a7] leading-relaxed">
                  Abra o Media Center ou o YouTube diretamente na TV Box.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {onOpenKodi && (
                  <button
                    type="button"
                    onClick={onOpenKodi}
                    className="h-11 px-3 rounded-xl bg-[#1a1e2a] hover:bg-[#232838] text-[#f2ede4] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <IconTv className="w-4 h-4" />
                    <span>Abrir Kodi</span>
                  </button>
                )}
                {onOpenYouTube && (
                  <button
                    type="button"
                    onClick={onOpenYouTube}
                    className="h-11 px-3 rounded-xl bg-[#1a1e2a] hover:bg-[#232838] text-[#f2ede4] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <IconPlay className="w-3.5 h-3.5" />
                    <span>YouTube</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
