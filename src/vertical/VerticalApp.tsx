import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  AgendaCreateInput,
  AgendaItem,
  AlertRuleItem,
  AuditEventItem,
  BackupHaStatus,
  BedroomLightState,
  ChatMessage,
  CinemaModeState,
  ComputerNode,
  DockerStackItem,
  LunaMemoryItem,
  MediaItem,
  MediaPlayerState,
  MemoryCategory,
  PresenceState,
  SceneId,
  ScenePreset,
  WeatherData,
  WeatherHour,
} from "../types/home";
import {
  FALLBACK_WEATHER,
  INITIAL_AGENDA,
  INITIAL_AUDIT_EVENTS,
  INITIAL_COMPUTERS,
  INITIAL_DOCKER_STACKS,
  INITIAL_LIGHT,
  INITIAL_MEMORIES,
  MEDIA_CATALOG,
  SCENE_PRESETS,
} from "../data/initialState";
import {
  formatPtBrTemp,
  formatTimeNow,
  getActiveLightHex,
  hsToHex,
  kelvinToHex,
  rgbToHex,
  rgbToHs,
} from "../utils/color";
import {
  DEFAULT_CINEMA_MODE_STATE,
  DEFAULT_PRESENCE_STATE,
  INITIAL_LIVE_COMPUTERS,
  INITIAL_LIVE_LIGHT,
  KODI_ENTITY_ID,
  LIGHT_ENTITY_ID,
  mapCentralPresenca,
  mapHistoricoMidiaItems,
  mapKodiLiveItem,
  mapModoCinema,
  mapPlataformaSnapshot,
  weatherCodeToPtBr,
} from "../utils/lunaSync";
import { AmbientLightCanvas } from "../components/AmbientLightCanvas";
import { LunaChatDrawer } from "../components/LunaChatDrawer";
import {
  AgendaModal,
  AuditModal,
  ComputerModal,
  DockerModal,
  LightDetailModal,
  MediaSearchModal,
  MemoryModal,
  WeatherModal,
} from "../components/Modals";
import { EcosystemModalType } from "../components/EcosystemSection";
import { useLunaActions } from "../hooks/useLunaActions";
import { useLunaLive, VoiceStatus } from "../hooks/useLunaLive";
import { ClienteVertical, EstadoConexaoVertical, HassBridge } from "./haClient";
import {
  buildHouseSummary,
  computeShutdownBannerState,
  detectBrowserDemoMode,
  formatDatePtBr,
  haCondToCode,
  resolveDemoChatCommand,
} from "./verticalLogic";
import { TopBar } from "./components/TopBar";
import { HeroStage } from "./components/HeroStage";
import { LightInstrument } from "./components/LightInstrument";
import { CinemaStage } from "./components/CinemaStage";
import { ComputersDeck } from "./components/ComputersDeck";
import { EcosystemDock } from "./components/EcosystemDock";
import {
  GoodNightNotice,
  ShutdownBanner,
  VerticalAuthGate,
} from "./components/ShutdownOverlay";

import imgVisionQuest from "../assets/images/cinema_visionquest_1795111192692.jpg";
import imgWolfWallStreet from "../assets/images/cinema_wolf_wall_street_1795111198266.jpg";
import imgBreakingBad from "../assets/images/cinema_breaking_bad_1795111281083.jpg";

const DISCRETO_STORAGE_KEY = "luna-vertical:discreto";

const VERTICAL_DEMO_MEDIA: MediaItem[] = MEDIA_CATALOG.map((item, idx) => ({
  ...item,
  imageUrl:
    idx % 3 === 0
      ? imgVisionQuest
      : idx % 3 === 1
      ? imgWolfWallStreet
      : imgBreakingBad,
}));

const DEMO_PRESENCE: PresenceState = {
  ...DEFAULT_PRESENCE_STATE,
  emCasa: true,
  estado: "em_casa",
  solEstado: "noite",
  iphoneBateriaPct: 84,
};

export default function VerticalApp() {
  const demo = useMemo(() => detectBrowserDemoMode(), []);

  // Auth & Connection State
  const clienteRef = useRef<ClienteVertical | null>(null);
  const hassRef = useRef<HassBridge | null>(null);
  const [authStatus, setAuthStatus] = useState<EstadoConexaoVertical>(
    demo ? "conectado" : "conectando"
  );
  const [authMessage, setAuthMessage] = useState<string>(
    demo ? "Modo demonstração" : "Conectando ao Home Assistant…"
  );
  const [rememberAuth, setRememberAuth] = useState(true);

  // Clock & View Controls
  const [now, setNow] = useState<Date>(() => new Date());
  const [discreto, setDiscreto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISCRETO_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Domain States
  const [light, setLight] = useState<BedroomLightState>(() =>
    demo ? INITIAL_LIGHT : INITIAL_LIVE_LIGHT
  );
  const [activeSceneId, setActiveSceneId] = useState<SceneId | null>(null);
  const lightScrubLockRef = useRef<number>(0);

  const [mediaCatalog, setMediaCatalog] = useState<MediaItem[]>(() =>
    demo ? VERTICAL_DEMO_MEDIA : []
  );
  const mediaCatalogRef = useRef<MediaItem[]>(mediaCatalog);
  mediaCatalogRef.current = mediaCatalog;

  const [player, setPlayer] = useState<MediaPlayerState>(() => ({
    activeId: demo ? VERTICAL_DEMO_MEDIA[0].id : "",
    isPlaying: false,
    volume: demo ? 34 : 0,
    muted: false,
    positionSec: demo ? VERTICAL_DEMO_MEDIA[0].positionSec : 0,
  }));
  const [volumeKnown, setVolumeKnown] = useState<boolean>(demo);
  const [kodiEntityState, setKodiEntityState] = useState<string>("idle");

  const [computers, setComputers] = useState<ComputerNode[]>(() =>
    demo ? INITIAL_COMPUTERS : INITIAL_LIVE_COMPUTERS
  );
  const [plataformaDisponivel, setPlataformaDisponivel] = useState<boolean>(demo);
  const [stacks, setStacks] = useState<DockerStackItem[]>(() =>
    demo
      ? INITIAL_DOCKER_STACKS.map((s) => ({
          ...s,
          canControl: s.id === "jellyfin" || s.id === "ha",
        }))
      : []
  );
  const [agenda, setAgenda] = useState<AgendaItem[]>(() =>
    demo ? INITIAL_AGENDA : []
  );
  const [memories, setMemories] = useState<LunaMemoryItem[]>(() =>
    demo ? INITIAL_MEMORIES : []
  );
  const [auditEvents, setAuditEvents] = useState<AuditEventItem[]>(() =>
    demo ? INITIAL_AUDIT_EVENTS : []
  );
  const [weather, setWeather] = useState<WeatherData>(FALLBACK_WEATHER);

  // Modals & Chat Drawer
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);
  const [lightModalOpen, setLightModalOpen] = useState(false);
  const [mediaSearchOpen, setMediaSearchOpen] = useState(false);
  const [selectedComputerId, setSelectedComputerId] = useState<ComputerNode["id"] | null>(null);
  const [ecosystemModal, setEcosystemModal] = useState<EcosystemModalType | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [presence, setPresence] = useState<PresenceState>(() =>
    demo ? DEMO_PRESENCE : DEFAULT_PRESENCE_STATE
  );
  const [cinemaMode, setCinemaMode] = useState<CinemaModeState>(() =>
    demo ? { ...DEFAULT_CINEMA_MODE_STATE, habilitado: true } : DEFAULT_CINEMA_MODE_STATE
  );
  const [alertRules, setAlertRules] = useState<AlertRuleItem[]>([]);
  const [backupHa, setBackupHa] = useState<BackupHaStatus | null>(null);
  const [logTargets, setLogTargets] = useState<string[]>([
    "luna-host.service",
    "luna-filmes.service",
  ]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "model",
      text: "Olá! Painel vertical conectado ao quarto e ao HomeLab. Como posso ajudar?",
      timestamp: formatTimeNow(),
    },
  ]);

  // Demo-only local voice stage simulation (live mode always uses useLunaLive)
  const [demoVoiceStatus, setDemoVoiceStatus] = useState<VoiceStatus>("idle");
  const [demoVoiceCaption, setDemoVoiceCaption] = useState<string>("");
  const demoVoiceTimerRef = useRef<number | null>(null);

  // Good Night & Shutdown Countdown State
  const [goodNightNotice, setGoodNightNotice] = useState<string | null>(null);
  const [shutdownTick, setShutdownTick] = useState(0);
  const goodNightTimerRef = useRef<number | null>(null);

  // Persist Modo Discreto / Madrugada
  const toggleDiscreto = useCallback(() => {
    setDiscreto((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(DISCRETO_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        void document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      // fullscreen indisponível
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      if (goodNightTimerRef.current) window.clearTimeout(goodNightTimerRef.current);
      if (demoVoiceTimerRef.current) window.clearTimeout(demoVoiceTimerRef.current);
    };
  }, []);

  const pushAuditLocal = useCallback(
    (
      category: AuditEventItem["category"],
      title: string,
      detail: string,
      actor: AuditEventItem["actor"] = "Você"
    ) => {
      setAuditEvents((prev) => [
        {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatTimeNow(),
          category,
          title,
          detail,
          actor,
        },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  // Real Voice & Gemini Text Hook
  const lunaLive = useLunaLive({
    onMessagesSync: (msgs) => {
      if (msgs.length > 0) {
        setChatMessages(msgs);
        const last = msgs[msgs.length - 1];
        if (!chatDrawerOpen && last?.role === "model") {
          setUnreadChatCount((n) => n + 1);
        }
      }
    },
    onToolActivity: (title, detail) => {
      pushAuditLocal("Luna", title, detail, "Luna");
    },
  });

  const effectiveVoiceStatus: VoiceStatus = demo ? demoVoiceStatus : lunaLive.status;
  const effectiveVoiceActive = demo
    ? demoVoiceStatus === "connecting" ||
      demoVoiceStatus === "listening" ||
      demoVoiceStatus === "speaking"
    : lunaLive.isActive;
  const effectiveVoiceSpeaking = demo
    ? demoVoiceStatus === "speaking"
    : lunaLive.isSpeaking;
  const effectiveLiveCaption = demo ? demoVoiceCaption : lunaLive.liveCaption;
  const effectiveVoiceError = demo ? null : lunaLive.errorMessage;

  const getHass = useCallback((): HassBridge | null => {
    if (hassRef.current) return hassRef.current;
    return ((window as unknown as { __LUNA_HASS__?: HassBridge }).__LUNA_HASS__) ?? null;
  }, []);

  const callCentral = useCallback(
    async (acao: string, dados: Record<string, unknown> = {}) => {
      const hass = getHass();
      if (!hass?.connection) return null;
      return hass.callWS({ type: "aurora_conversa/central", acao, dados });
    },
    [getHass]
  );

  const callPlataforma = useCallback(
    async (acao: string, dados: Record<string, unknown> = {}) => {
      const hass = getHass();
      if (!hass?.connection) return null;
      return hass.callWS({ type: "aurora_conversa/plataforma", acao, dados });
    },
    [getHass]
  );

  // Sync light + Kodi from HA entities map
  const applyEntitiesFromHa = useCallback((states: Record<string, any>) => {
    if (!states) return;

    if (Date.now() - lightScrubLockRef.current > 2500) {
      const haLight = states[LIGHT_ENTITY_ID];
      if (haLight) {
        const isOn = haLight.state === "on";
        const briAttr = haLight.attributes?.brightness;
        const pct =
          typeof briAttr === "number"
            ? Math.round((briAttr / 255) * 100)
            : isOn
            ? 100
            : 0;
        const rawKelvin = haLight.attributes?.color_temp_kelvin;
        const nextKelvin =
          typeof rawKelvin === "number" ? Math.round(rawKelvin) : undefined;
        const rgb = haLight.attributes?.rgb_color;
        const hs = haLight.attributes?.hs_color;
        const isColor =
          haLight.attributes?.color_mode === "rgb" ||
          haLight.attributes?.color_mode === "hs" ||
          haLight.attributes?.color_mode === "xy";
        const hasValidRgb = Array.isArray(rgb) && rgb.length === 3;
        const hasValidHs = Array.isArray(hs) && hs.length >= 2;
        const colorHex = hasValidRgb
          ? rgbToHex(rgb[0], rgb[1], rgb[2])
          : hasValidHs
          ? hsToHex(hs[0], hs[1])
          : undefined;

        setLight((prev) => {
          const [derivedHue, derivedSat] = hasValidHs
            ? [Math.round(hs[0]) % 360, Math.round(hs[1])]
            : hasValidRgb
            ? rgbToHs(rgb[0], rgb[1], rgb[2])
            : [prev.hue, prev.saturation];

          return {
            ...prev,
            name: haLight.attributes?.friendly_name || prev.name,
            isOn,
            brightness: isOn ? pct : 0,
            lastOnBrightness: isOn && pct > 0 ? pct : prev.lastOnBrightness,
            kelvin: nextKelvin ?? prev.kelvin,
            colorMode: isColor && colorHex ? "color" : "kelvin",
            colorHex: colorHex || prev.colorHex,
            hue: derivedHue,
            saturation: derivedSat,
          };
        });
      }
    }

    const haKodi = states[KODI_ENTITY_ID];
    if (haKodi) {
      const kState = String(haKodi.state || "idle").toLowerCase();
      setKodiEntityState(kState);
      const vol =
        typeof haKodi.attributes?.volume_level === "number"
          ? Math.round(haKodi.attributes.volume_level * 100)
          : undefined;
      const mutedAttr =
        typeof haKodi.attributes?.is_volume_muted === "boolean"
          ? haKodi.attributes.is_volume_muted
          : undefined;
      const playing = kState === "playing";
      const pos =
        typeof haKodi.attributes?.media_position === "number"
          ? Math.round(haKodi.attributes.media_position)
          : undefined;

      if (vol !== undefined || mutedAttr !== undefined) {
        setVolumeKnown(true);
      }

      setPlayer((prev) => ({
        ...prev,
        isPlaying: playing,
        volume: vol !== undefined ? vol : prev.volume,
        muted: mutedAttr !== undefined ? mutedAttr : prev.muted,
        positionSec: pos !== undefined ? pos : prev.positionSec,
      }));

      if (kState === "playing" || kState === "paused" || kState === "buffering") {
        const liveItem = mapKodiLiveItem(haKodi, mediaCatalogRef.current);
        if (liveItem) {
          setPlayer((p) => ({ ...p, activeId: liveItem.id }));
          setMediaCatalog((prev) => {
            const exists = prev.some((m) => m.id === liveItem.id);
            if (exists) {
              return prev.map((m) => (m.id === liveItem.id ? liveItem : m));
            }
            return [liveItem, ...prev.filter((m) => !m.id.startsWith("live-"))];
          });
        }
      }
    }
  }, []);

  const syncCentral = useCallback(async () => {
    const hass = getHass();
    if (!hass?.connection) return;
    applyEntitiesFromHa(hass.states);

    setPresence((prev) => {
      const fromHa = mapCentralPresenca(null, hass.states);
      return fromHa.estado !== "desconhecido" || fromHa.solEstado !== "desconhecido"
        ? { ...prev, ...fromHa }
        : prev;
    });
    try {
      const central = await callCentral("consultar");
      if (!central) return;
      setPresence(mapCentralPresenca(central, hass.states));
      setCinemaMode(mapModoCinema(central));
      const entidades = Array.isArray(central.casa?.entidades)
        ? central.casa.entidades
        : [];
      const luzCentral =
        entidades.find((e: any) => e.id === LIGHT_ENTITY_ID) || entidades[0];
      if (luzCentral && Date.now() - lightScrubLockRef.current > 2500) {
        const isOn = luzCentral.estado === "on";
        const pct =
          typeof luzCentral.brilho_pct === "number"
            ? Math.round(luzCentral.brilho_pct)
            : isOn
            ? 100
            : 0;
        const kelvin =
          typeof luzCentral.temperatura_kelvin === "number"
            ? Math.round(luzCentral.temperatura_kelvin)
            : undefined;
        setLight((prev) => ({
          ...prev,
          name: luzCentral.nome || prev.name,
          isOn,
          brightness: isOn ? pct : 0,
          lastOnBrightness: isOn && pct > 0 ? pct : prev.lastOnBrightness,
          kelvin: kelvin ?? prev.kelvin,
        }));
      }

      if (central.midia && typeof central.midia === "object") {
        const m = central.midia;
        const haKodi = hass.states?.[KODI_ENTITY_ID];
        if (!haKodi && typeof m.estado === "string") {
          setKodiEntityState(String(m.estado).toLowerCase());
        }
        const volCentral =
          typeof m.volume_pct === "number"
            ? Math.round(m.volume_pct)
            : typeof m.volume === "number"
            ? Math.round(m.volume <= 1 ? m.volume * 100 : m.volume)
            : undefined;
        if (volCentral !== undefined) {
          setVolumeKnown(true);
        }
        setPlayer((prev) => ({
          ...prev,
          isPlaying: m.estado === "playing",
          volume: volCentral !== undefined ? volCentral : prev.volume,
          positionSec:
            typeof m.posicao === "number" ? Math.round(m.posicao) : prev.positionSec,
        }));
      }
    } catch {
      // erro transitório WS
    }
  }, [applyEntitiesFromHa, callCentral, getHass]);

  const syncPlataforma = useCallback(async () => {
    try {
      const snap = await callPlataforma("consultar");
      if (!snap || typeof snap !== "object") return;

      setPlataformaDisponivel(snap.disponivel === true);

      setComputers((prev) => mapPlataformaSnapshot(snap, prev).computers);
      const mapped = mapPlataformaSnapshot(snap, []);
      if (mapped.stacks) setStacks(mapped.stacks);
      if (mapped.agenda) setAgenda(mapped.agenda);
      if (mapped.memories) setMemories(mapped.memories);
      if (mapped.auditEvents) setAuditEvents(mapped.auditEvents);
      if (mapped.alertRules) setAlertRules(mapped.alertRules);
      if (mapped.backupHa !== undefined) setBackupHa(mapped.backupHa);
      if (mapped.logTargets) setLogTargets(mapped.logTargets);
    } catch {
      // erro transitório WS
    }
  }, [callPlataforma]);

  const syncHistoricoMidia = useCallback(async () => {
    if (demo) return;
    try {
      const midiaHist = await callCentral("midia", { operacao: "historico" });
      if (!midiaHist || !Array.isArray(midiaHist.itens)) return;

      const reais = mapHistoricoMidiaItems(midiaHist.itens);
      const haKodi = getHass()?.states?.[KODI_ENTITY_ID];
      const liveItem = mapKodiLiveItem(haKodi, reais, midiaHist.reproducao_atual);

      if (liveItem) {
        const merged = [
          liveItem,
          ...reais.filter(
            (r) =>
              r.id !== liveItem.id && r.title.toLowerCase() !== liveItem.title.toLowerCase()
          ),
        ];
        setMediaCatalog(merged);
        setPlayer((prev) => ({
          ...prev,
          activeId: liveItem.id,
          isPlaying: String(haKodi?.state || "").toLowerCase() === "playing",
          positionSec: liveItem.positionSec,
        }));
      } else {
        setMediaCatalog(reais);
        setPlayer((prev) => ({
          ...prev,
          activeId: reais[0]?.id ?? "",
          isPlaying: false,
          positionSec: reais[0]?.positionSec ?? 0,
        }));
      }
    } catch {
      // ignore
    }
  }, [callCentral, demo, getHass]);

  const syncHistoricos = useCallback(async () => {
    try {
      const hist = await callPlataforma("historico", { horas: 3 });
      if (Array.isArray(hist?.amostras) && hist.amostras.length >= 2) {
        const samples = hist.amostras.slice(-16);
        const cpuH = samples.map((a: any) =>
          typeof a.cpu_pct === "number" ? Math.round(a.cpu_pct) : 0
        );
        const ramH = samples.map((a: any) =>
          typeof a.ram_pct === "number" ? Math.round(a.ram_pct) : 0
        );
        const tempH = samples.map((a: any) =>
          typeof a.temp_cpu_c === "number" ? Math.round(a.temp_cpu_c) : 0
        );
        setComputers((prev) =>
          prev.map((node) =>
            node.id === "servidor-homelab"
              ? { ...node, cpuHistory: cpuH, ramHistory: ramH, tempHistory: tempH }
              : node
          )
        );
      }
    } catch {
      // ignore
    }

    await syncHistoricoMidia();
  }, [callPlataforma, syncHistoricoMidia]);

  const prevKodiStateRef = useRef<string>(kodiEntityState);
  useEffect(() => {
    const prev = prevKodiStateRef.current;
    prevKodiStateRef.current = kodiEntityState;
    const wasActive = prev === "playing" || prev === "paused" || prev === "buffering";
    const isNowIdle =
      kodiEntityState === "idle" || kodiEntityState === "off" || kodiEntityState === "standby";
    if (!demo && wasActive && isNowIdle) {
      void syncHistoricoMidia();
    }
  }, [demo, kodiEntityState, syncHistoricoMidia]);

  const syncClima = useCallback(async () => {
    const hass = getHass();
    if (hass?.states) {
      const weatherId = hass.states["weather.casa"]
        ? "weather.casa"
        : hass.states["weather.forecast_casa"]
        ? "weather.forecast_casa"
        : Object.keys(hass.states).find((id) => id.startsWith("weather."));

      if (weatherId) {
        const ent = hass.states[weatherId];
        const a = ent?.attributes || {};
        const temp = typeof a.temperature === "number" ? a.temperature : null;
        const mapped = haCondToCode(ent?.state);
        if (temp !== null) {
          setWeather((prev) => ({
            ...prev,
            temperature: Number(temp.toFixed(1)),
            apparentTemperature:
              typeof a.apparent_temperature === "number"
                ? Number(a.apparent_temperature.toFixed(1))
                : Number(temp.toFixed(1)),
            humidity:
              typeof a.humidity === "number" ? Math.round(a.humidity) : prev.humidity,
            windSpeed:
              typeof a.wind_speed === "number"
                ? Number(a.wind_speed.toFixed(1))
                : prev.windSpeed,
            weatherCode: mapped.code,
            conditionLabel: mapped.label,
            source: "Home Assistant",
          }));
        }

        for (const candidato of [weatherId, "weather.forecast_casa", "weather.casa"]) {
          if (!candidato || !hass.states[candidato] || !hass.connection) continue;
          try {
            const resp = await hass.callWS({
              type: "call_service",
              domain: "weather",
              service: "get_forecasts",
              target: { entity_id: candidato },
              service_data: { type: "daily" },
              return_response: true,
            });
            const previsoes = resp?.response?.[candidato]?.forecast || [];
            if (Array.isArray(previsoes) && previsoes.length > 0) {
              const dayNames = [
                "Domingo",
                "Segunda",
                "Terça",
                "Quarta",
                "Quinta",
                "Sexta",
                "Sábado",
              ];
              const daily = previsoes.slice(0, 7).map((item: any, idx: number) => {
                const dt = new Date(item.datetime);
                return {
                  date: String(item.datetime).slice(0, 10),
                  dayLabel:
                    idx === 0 ? "Hoje" : idx === 1 ? "Amanhã" : dayNames[dt.getDay()],
                  max:
                    typeof item.temperature === "number"
                      ? Number(item.temperature.toFixed(1))
                      : 28,
                  min:
                    typeof item.templow === "number"
                      ? Number(item.templow.toFixed(1))
                      : 18,
                  rainChance:
                    typeof item.precipitation_probability === "number"
                      ? Math.round(item.precipitation_probability)
                      : 15,
                  code: haCondToCode(item.condition).code,
                };
              });
              setWeather((prev) => ({ ...prev, daily }));
              break;
            }
          } catch {
            // tenta próximo candidato
          }
        }
      }
    }

    try {
      const url =
        "https://api.open-meteo.com/v1/forecast?latitude=-21.2478&longitude=-45.5122&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=7";
      const resp = await fetch(url);
      if (!resp.ok) return;
      const data = await resp.json();
      const current = data?.current;
      if (!current) return;
      const hourlyTimes: string[] = data.hourly?.time ?? [];
      const hourlyTemps: number[] = data.hourly?.temperature_2m ?? [];
      const hourlyCodes: number[] = data.hourly?.weather_code ?? [];
      const nowHour = new Date().getHours();
      const startIdx = Math.max(
        0,
        hourlyTimes.findIndex((t) => Number(t.slice(11, 13)) >= nowHour) - 1
      );
      const hourly: WeatherHour[] = [];
      for (let i = startIdx; i < Math.min(startIdx + 16, hourlyTimes.length); i += 2) {
        hourly.push({
          time: hourlyTimes[i].slice(11, 16),
          temp: Number((hourlyTemps[i] ?? 26).toFixed(1)),
          code: hourlyCodes[i] ?? 1,
        });
      }
      const dayNames = [
        "Domingo",
        "Segunda",
        "Terça",
        "Quarta",
        "Quinta",
        "Sexta",
        "Sábado",
      ];
      const dailyTimes: string[] = data.daily?.time ?? [];
      const daily = dailyTimes.slice(0, 7).map((dateStr, idx) => {
        const dt = new Date(`${dateStr}T12:00:00`);
        return {
          date: dateStr,
          dayLabel: idx === 0 ? "Hoje" : idx === 1 ? "Amanhã" : dayNames[dt.getDay()],
          max: Number((data.daily?.temperature_2m_max?.[idx] ?? 28).toFixed(1)),
          min: Number((data.daily?.temperature_2m_min?.[idx] ?? 18).toFixed(1)),
          rainChance: Math.round(data.daily?.precipitation_probability_max?.[idx] ?? 15),
          code: data.daily?.weather_code?.[idx] ?? 1,
        };
      });
      setWeather((prev) => ({
        city: "Santana da Vargem",
        region: "MG",
        temperature: Number((current.temperature_2m ?? prev.temperature).toFixed(1)),
        apparentTemperature: Number(
          (current.apparent_temperature ?? prev.apparentTemperature).toFixed(1)
        ),
        humidity: Math.round(current.relative_humidity_2m ?? prev.humidity),
        windSpeed: Number((current.wind_speed_10m ?? prev.windSpeed).toFixed(1)),
        weatherCode: current.weather_code ?? prev.weatherCode,
        conditionLabel: weatherCodeToPtBr(current.weather_code ?? 1),
        source: prev.source === "Home Assistant" ? "HA + Open-Meteo" : "Open-Meteo",
        hourly: hourly.length >= 6 ? hourly : prev.hourly,
        daily: daily.length >= 7 ? daily : prev.daily,
      }));
    } catch {
      // mantém dados anteriores
    }
  }, [getHass]);

  // Boot ClienteVertical (or Demo Mode)
  useEffect(() => {
    if (demo) {
      void syncClima();
      return;
    }

    const cliente = new ClienteVertical(
      ({ estado, mensagem, hass }) => {
        hassRef.current = hass;
        setAuthStatus(estado);
        setAuthMessage(mensagem);
        if (estado === "conectado") {
          void syncCentral();
          void syncPlataforma();
          void syncHistoricos();
          void syncClima();
        }
      },
      (states) => {
        applyEntitiesFromHa(states);
      }
    );
    clienteRef.current = cliente;
    void cliente.iniciar();

    return () => {
      cliente.destruir();
      clienteRef.current = null;
    };
  }, [applyEntitiesFromHa, demo, syncCentral, syncClima, syncHistoricos, syncPlataforma]);

  // Periodic polling when connected to Home Assistant
  useEffect(() => {
    if (demo || authStatus !== "conectado") return;
    const t1 = window.setInterval(() => {
      if (!document.hidden) void syncCentral();
    }, 5000);
    const t2 = window.setInterval(() => {
      if (!document.hidden) void syncPlataforma();
    }, 10000);
    const t3 = window.setInterval(() => {
      if (!document.hidden) void syncHistoricos();
    }, 60000);
    const t4 = window.setInterval(() => {
      void syncClima();
    }, 15 * 60 * 1000);

    return () => {
      clearInterval(t1);
      clearInterval(t2);
      clearInterval(t3);
      clearInterval(t4);
    };
  }, [authStatus, demo, syncCentral, syncClima, syncHistoricos, syncPlataforma]);

  // Advance demo media playback position smoothly when playing
  useEffect(() => {
    if (!demo || !player.isPlaying) return;
    const id = window.setInterval(() => {
      setPlayer((prev) => ({ ...prev, positionSec: prev.positionSec + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [demo, player.isPlaying]);

  // Derived Values
  const activeMedia: MediaItem | null = useMemo(
    () => mediaCatalog.find((m) => m.id === player.activeId) ?? mediaCatalog[0] ?? null,
    [mediaCatalog, player.activeId]
  );

  const quickResumeItems = useMemo(() => {
    if (!activeMedia) return [];
    return mediaCatalog.filter((m) => m.id !== activeMedia.id).slice(0, 2);
  }, [mediaCatalog, activeMedia]);

  const activeLightHex = useMemo(
    () => getActiveLightHex(light.isOn, light.colorMode, light.kelvin, light.colorHex),
    [light.isOn, light.colorMode, light.kelvin, light.colorHex]
  );

  const selectedComputer = useMemo(
    () => computers.find((c) => c.id === selectedComputerId) ?? null,
    [computers, selectedComputerId]
  );

  const houseSummary = useMemo(
    () =>
      buildHouseSummary({
        light,
        activeSceneId,
        scenes: SCENE_PRESETS,
        activeMedia,
        isPlaying: player.isPlaying,
        stacks,
        plataformaDisponivel,
      }),
    [light, activeSceneId, activeMedia, player.isPlaying, stacks, plataformaDisponivel]
  );

  const shutdownSummary = useMemo(
    () => computeShutdownBannerState(computers, Date.now()),
    // shutdownTick intentionally refreshes the countdown every second while active
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [computers, shutdownTick]
  );

  useEffect(() => {
    if (!shutdownSummary) return;
    const id = window.setInterval(() => setShutdownTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [Boolean(shutdownSummary)]);

  // Light Handlers
  const handleToggleLight = useCallback(() => {
    lightScrubLockRef.current = Date.now();
    setLight((prev) => {
      const nextOn = !prev.isOn;
      const nextBrightness = nextOn ? Math.max(10, prev.lastOnBrightness || 65) : 0;
      setActiveSceneId(nextOn ? null : "dormir");
      void callCentral("luz", { operacao: nextOn ? "ligar" : "desligar" }).then(() =>
        syncCentral()
      );
      pushAuditLocal(
        "Iluminação",
        nextOn ? "Luz do Quarto acesa" : "Luz do Quarto apagada",
        nextOn ? `Brilho ${nextBrightness}% · ${prev.kelvin}K` : "Comando enviado ao Home Assistant"
      );
      return { ...prev, isOn: nextOn, brightness: nextBrightness };
    });
  }, [callCentral, pushAuditLocal, syncCentral]);

  const handleScrubBrightness = useCallback(
    (brightness: number, commit = false) => {
      lightScrubLockRef.current = Date.now();
      setLight((prev) => ({
        ...prev,
        isOn: brightness > 0,
        brightness,
        lastOnBrightness: brightness > 0 ? brightness : prev.lastOnBrightness,
      }));
      setActiveSceneId(brightness === 0 ? "dormir" : null);
      if (commit) {
        if (brightness <= 0) {
          void callCentral("luz", { operacao: "desligar" }).then(() => syncCentral());
        } else {
          void callCentral("luz", {
            operacao: "brilho_absoluto",
            brilho_pct: brightness,
          }).then(() => syncCentral());
        }
        pushAuditLocal(
          "Iluminação",
          brightness > 0 ? `Luz do Quarto ajustada para ${brightness}%` : "Luz do Quarto apagada",
          "Comando enviado ao Home Assistant"
        );
      }
    },
    [callCentral, pushAuditLocal, syncCentral]
  );

  const handleSetLightKelvin = useCallback(
    (kelvin: number) => {
      lightScrubLockRef.current = Date.now();
      setActiveSceneId(null);
      setLight((prev) => ({
        ...prev,
        isOn: true,
        brightness: prev.isOn ? prev.brightness : prev.lastOnBrightness || 65,
        lastOnBrightness:
          prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "kelvin",
        kelvin,
        colorHex: kelvinToHex(kelvin),
      }));
      void callCentral("luz", { operacao: "temperatura", temperatura_kelvin: kelvin }).then(() =>
        syncCentral()
      );
      pushAuditLocal(
        "Iluminação",
        `Temperatura ajustada para ${kelvin}K`,
        "Ajuste enviado ao Home Assistant"
      );
    },
    [callCentral, pushAuditLocal, syncCentral]
  );

  const handleSetLightRgb = useCallback(
    (rgb: [number, number, number], label?: string) => {
      lightScrubLockRef.current = Date.now();
      setActiveSceneId(null);
      const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
      const [hue, saturation] = rgbToHs(rgb[0], rgb[1], rgb[2]);
      setLight((prev) => ({
        ...prev,
        isOn: true,
        brightness: prev.isOn ? prev.brightness : prev.lastOnBrightness || 65,
        lastOnBrightness:
          prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "color",
        colorHex: hex,
        hue,
        saturation,
      }));
      const hass = getHass();
      if (hass?.connection) {
        void hass.callService("light", "turn_on", {
          entity_id: LIGHT_ENTITY_ID,
          rgb_color: rgb,
        });
      }
      pushAuditLocal(
        "Iluminação",
        label ? `Cor alterada para ${label}` : `Cor RGB alterada para ${hex}`,
        "Ajuste enviado ao Home Assistant"
      );
    },
    [getHass, pushAuditLocal]
  );

  const handleSetLightHs = useCallback(
    (hue: number, saturation: number) => {
      lightScrubLockRef.current = Date.now();
      setActiveSceneId(null);
      const normalizedHue = ((Math.round(hue) % 360) + 360) % 360;
      const clampedSat = Math.max(0, Math.min(100, Math.round(saturation)));
      const hex = hsToHex(normalizedHue, clampedSat);
      setLight((prev) => ({
        ...prev,
        isOn: true,
        brightness: prev.isOn ? prev.brightness : prev.lastOnBrightness || 65,
        lastOnBrightness:
          prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "color",
        colorHex: hex,
        hue: normalizedHue,
        saturation: clampedSat,
      }));
      const hass = getHass();
      if (hass?.connection) {
        void hass.callService("light", "turn_on", {
          entity_id: LIGHT_ENTITY_ID,
          hs_color: [normalizedHue, clampedSat],
        });
      }
      pushAuditLocal(
        "Iluminação",
        `Cor ajustada (${normalizedHue}°, ${clampedSat}%)`,
        "Ajuste enviado ao Home Assistant"
      );
    },
    [getHass, pushAuditLocal]
  );

  // Shared Actions Hook (100% preserved)
  const {
    handleSearchCatalog,
    handlePrepareMedia,
    handleExecuteMedia,
    handleCancelPrepare,
    handleSelectMedia,
    handleTogglePlay,
    handleStopMedia,
    handleOpenYouTube,
    handleOpenKodi,
    handlePrepareShutdown,
    handleConfirmShutdown: rawConfirmShutdown,
    handleDesistShutdown,
    handleCancelScheduledShutdown: rawCancelScheduledShutdown,
    handleWakeComputer,
    handlePrepareStackOp,
    handleConfirmStackOp,
    handleAddAgenda: rawAddAgenda,
    handleCompleteAgenda: rawCompleteAgenda,
    handleCancelAgenda: rawCancelAgenda,
    handleUpdateCinemaMode: rawUpdateCinemaMode,
    handleSaveAlertRule,
    handleSimulateAlertRule,
    handleToggleAlertRule,
    handleDeleteAlertRule,
    handleFetchLogs,
    handleRunLunaBackup,
  } = useLunaActions({
    demo,
    getHass,
    callCentral,
    callPlataforma,
    activeMedia,
    setPlayer,
    setComputers,
    pushAuditLocal,
    syncCentral,
    syncPlataforma,
    syncHistoricoMidia,
  });

  // Wrap shutdown confirm/cancel so demo mode populates & clears energy.agendado_em cleanly
  const handleConfirmShutdown = useCallback(
    async (id: ComputerNode["id"], identificador: string, confirmacao: string) => {
      const res = await rawConfirmShutdown(id, identificador, confirmacao);
      if (demo && res?.ok) {
        const targetEpochSec = Math.floor(Date.now() / 1000) + 60;
        setComputers((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: "shutting-down",
                  energy: {
                    disponivel: true,
                    habilitada: true,
                    estado: "agendado",
                    agendado_em: targetEpochSec,
                    cancelavel: true,
                  },
                }
              : c
          )
        );
      }
      return res;
    },
    [demo, rawConfirmShutdown]
  );

  const handleCancelScheduledShutdown = useCallback(
    async (id: ComputerNode["id"]) => {
      const res = await rawCancelScheduledShutdown(id);
      if (demo && res?.ok) {
        setComputers((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: "online",
                  energy: {
                    disponivel: true,
                    habilitada: true,
                    estado: "cancelado",
                    agendado_em: null,
                    cancelavel: false,
                  },
                }
              : c
          )
        );
        pushAuditLocal("Computadores", `Desligamento cancelado: ${id}`, "Cancelamento confirmado");
      }
      return res;
    },
    [demo, pushAuditLocal, rawCancelScheduledShutdown]
  );

  const handleToggleCinemaMode = useCallback(() => {
    const nextEnabled = !cinemaMode.habilitado;
    if (demo) {
      setCinemaMode((prev) => ({
        ...prev,
        habilitado: nextEnabled,
        ativoAgora: nextEnabled && player.isPlaying,
      }));
    }
    void rawUpdateCinemaMode({ habilitado: nextEnabled });
  }, [cinemaMode.habilitado, demo, player.isPlaying, rawUpdateCinemaMode]);

  const handleAddAgenda = useCallback(
    async (input: AgendaCreateInput) => {
      const res = await rawAddAgenda(input);
      if (demo && res?.ok) {
        const newItem: AgendaItem = {
          id: `demo-ag-${Date.now()}`,
          title: input.titulo,
          timeLabel:
            input.tipo === "temporizador"
              ? `Temporizador · ${Math.round((input.segundos ?? 300) / 60)} min`
              : `${input.tipo.charAt(0).toUpperCase() + input.tipo.slice(1)} · ${
                  input.quando || "Agendado"
                }`,
          category: input.tipo === "alarme" || input.tipo === "lembrete" ? "Alerta" : "Casa",
          completed: false,
          tipo: input.tipo,
          recorrencia: input.recorrencia,
        };
        setAgenda((prev) => [newItem, ...prev]);
        pushAuditLocal("Sistema", `Agenda salva: ${input.titulo}`, input.tipo);
      }
      return res;
    },
    [demo, pushAuditLocal, rawAddAgenda]
  );

  const handleCompleteAgenda = useCallback(
    async (id: string) => {
      const res = await rawCompleteAgenda(id);
      if (demo && res?.ok) {
        setAgenda((prev) =>
          prev.map((item) => (item.id === id ? { ...item, completed: true } : item))
        );
      }
      return res;
    },
    [demo, rawCompleteAgenda]
  );

  const handleCancelAgenda = useCallback(
    async (id: string) => {
      const res = await rawCancelAgenda(id);
      if (demo && res?.ok) {
        setAgenda((prev) => prev.filter((item) => item.id !== id));
      }
      return res;
    },
    [demo, rawCancelAgenda]
  );

  // Scene Selection (including full Dormir nocturnal routine)
  const handleSelectScene = useCallback(
    (scene: ScenePreset, e?: React.MouseEvent<HTMLButtonElement>) => {
      if (e?.currentTarget) {
        gsap.fromTo(
          e.currentTarget,
          { scale: 0.96 },
          { scale: 1, duration: 0.34, ease: "elastic.out(1, 0.55)" }
        );
      }
      lightScrubLockRef.current = Date.now();
      setActiveSceneId(scene.id);
      setLight((prev) => ({
        ...prev,
        isOn: scene.isOn,
        brightness: scene.brightness,
        lastOnBrightness: scene.isOn ? scene.brightness : prev.lastOnBrightness,
        kelvin: scene.kelvin,
        colorMode: scene.colorMode,
        colorHex: scene.colorHex,
      }));

      if (scene.id === "dormir") {
        void callCentral("luz", { operacao: "desligar" }).then(() => syncCentral());
        const pcOnline = computers.some((c) => c.id === "pc-principal" && c.status === "online");
        const targets: ComputerNode["id"][] = pcOnline
          ? ["pc-principal", "servidor-homelab"]
          : ["servidor-homelab"];
        void Promise.all(
          targets.map(async (targetId) => {
            const prep = await handlePrepareShutdown(targetId);
            if (prep?.ok && prep.identificador) {
              await handleConfirmShutdown(
                targetId,
                prep.identificador,
                prep.confirmacao || "Tenho certeza"
              );
            }
          })
        );
        const msg = pcOnline
          ? "Boa noite! Apaguei a luz do quarto e agendei o desligamento do PC Principal e do Servidor HomeLab em 60 segundos. Bom descanso!"
          : "Boa noite! Apaguei a luz do quarto e agendei o desligamento do Servidor HomeLab em 60 segundos. Bom descanso!";
        setGoodNightNotice(msg);
        if (goodNightTimerRef.current) window.clearTimeout(goodNightTimerRef.current);
        goodNightTimerRef.current = window.setTimeout(() => setGoodNightNotice(null), 9000);
        pushAuditLocal(
          "Luna",
          "Rotina Dormir executada (luz apagada + desligamento dos PCs em 60s)",
          "Cancelável pela faixa superior"
        );
        return;
      }

      void callCentral("luz", { operacao: "cena", cena: scene.id }).then(() => syncCentral());
      pushAuditLocal(
        "Iluminação",
        `Cena ${scene.name} ativada`,
        "Comando enviado ao Home Assistant"
      );
    },
    [
      callCentral,
      computers,
      handleConfirmShutdown,
      handlePrepareShutdown,
      pushAuditLocal,
      syncCentral,
    ]
  );

  // Voice & Chat Dispatch (Live -> useLunaLive; Demo -> Interactive Local Preview)
  const handleToggleVoice = useCallback(() => {
    if (!demo) {
      void lunaLive.toggleVoice();
      return;
    }
    if (demoVoiceTimerRef.current) {
      window.clearTimeout(demoVoiceTimerRef.current);
      demoVoiceTimerRef.current = null;
    }
    if (demoVoiceStatus !== "idle") {
      setDemoVoiceStatus("idle");
      setDemoVoiceCaption("");
      return;
    }
    setDemoVoiceStatus("listening");
    setDemoVoiceCaption("Estou ouvindo você… diga uma cena, mídia ou status da casa.");
    pushAuditLocal("Luna", "Canal de voz ativado", "Prévia interativa", "Luna");
    demoVoiceTimerRef.current = window.setTimeout(() => {
      setDemoVoiceStatus("speaking");
      setDemoVoiceCaption(
        `Tudo estável no quarto e no HomeLab. ${houseSummary}`
      );
    }, 2400);
  }, [demo, demoVoiceStatus, houseSummary, lunaLive, pushAuditLocal]);

  const handleSendChatMessage = useCallback(
    (text: string) => {
      if (!demo) {
        void lunaLive.sendText(text);
        return;
      }
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text,
        timestamp: formatTimeNow(),
      };
      const resolution = resolveDemoChatCommand(text, {
        houseSummary,
        temperaturePtBr: formatPtBrTemp(weather.temperature),
        city: weather.city,
      });

      if (resolution.sceneToActivate) {
        const preset = SCENE_PRESETS.find((s) => s.id === resolution.sceneToActivate);
        if (preset) handleSelectScene(preset);
      } else {
        if (resolution.lightBrightness !== undefined) {
          handleScrubBrightness(resolution.lightBrightness, true);
        }
        if (resolution.lightKelvin !== undefined) {
          handleSetLightKelvin(resolution.lightKelvin);
        }
      }

      if (resolution.mediaQuery) {
        const found = mediaCatalog.find((m) =>
          m.title.toLowerCase().includes(resolution.mediaQuery!.toLowerCase())
        );
        if (found) void handleSelectMedia(found);
      }

      const modelMsg: ChatMessage = {
        id: `m-${Date.now() + 1}`,
        role: "model",
        text: resolution.reply,
        timestamp: formatTimeNow(),
        actionSummaries: resolution.actionSummaries,
      };
      setChatMessages((prev) => [...prev, userMsg, modelMsg]);
    },
    [
      demo,
      handleScrubBrightness,
      handleSelectMedia,
      handleSelectScene,
      handleSetLightKelvin,
      houseSummary,
      lunaLive,
      mediaCatalog,
      weather.city,
      weather.temperature,
    ]
  );

  // Media Transport Helpers
  const handleSeek = useCallback(
    (seconds: number) => {
      setPlayer((prev) => ({ ...prev, positionSec: seconds }));
      const hass = getHass();
      if (hass?.connection) {
        void hass.callService("media_player", "media_seek", {
          entity_id: KODI_ENTITY_ID,
          seek_position: seconds,
        });
      }
    },
    [getHass]
  );

  const handleStepMedia = useCallback(
    async (dir: -1 | 1) => {
      pushAuditLocal(
        "Cinema",
        dir > 0 ? "Solicitando próximo episódio" : "Solicitando episódio anterior",
        "Kodi"
      );
      if (demo && mediaCatalog.length > 1) {
        const idx = mediaCatalog.findIndex((m) => m.id === player.activeId);
        const nextIdx = (idx + dir + mediaCatalog.length) % mediaCatalog.length;
        const nextItem = mediaCatalog[nextIdx];
        if (nextItem) {
          setPlayer((prev) => ({
            ...prev,
            activeId: nextItem.id,
            positionSec: nextItem.positionSec,
          }));
        }
        return;
      }
      try {
        const prep = await callCentral("midia", {
          operacao: "preparar_serie",
          acao: dir > 0 ? "proximo" : "anterior",
        });
        if (prep?.revisao?.id) {
          await callCentral("midia", { operacao: "executar", revisao_id: prep.revisao.id });
          void syncCentral();
        }
      } catch {
        // ignore
      }
    },
    [callCentral, demo, mediaCatalog, player.activeId, pushAuditLocal, syncCentral]
  );

  const handleVolumeDelta = useCallback(
    (delta: number) => {
      setVolumeKnown(true);
      setPlayer((prev) => {
        const nextVol = Math.max(0, Math.min(100, prev.volume + delta));
        void callCentral("midia", {
          operacao: "volume",
          acao: delta > 0 ? "aumentar" : "diminuir",
          passos: 1,
        }).then(() => syncCentral());
        pushAuditLocal(
          "Cinema",
          `Volume da TV ${delta > 0 ? "aumentado" : "reduzido"}`,
          `Volume em ${nextVol}%`
        );
        return { ...prev, volume: nextVol, muted: nextVol === 0 };
      });
    },
    [callCentral, pushAuditLocal, syncCentral]
  );

  // Memory Handlers
  const handleToggleMemory = useCallback(
    async (id: string, nextActive?: boolean) => {
      let desired = nextActive;
      setMemories((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const target = typeof desired === "boolean" ? desired : !m.authorized;
          desired = target;
          return { ...m, authorized: target };
        })
      );
      if (demo || typeof desired !== "boolean") return;
      try {
        await callPlataforma("memorias", { operacao: "alternar", id, ativa: desired });
        pushAuditLocal("Luna", desired ? "Memória reativada" : "Memória pausada", id);
      } catch {
        // sync recovers authoritative state
      }
      void syncPlataforma();
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleAddMemory = useCallback(
    async (fact: string, category: MemoryCategory = "preferencia") => {
      if (demo) {
        const scopeMap: Record<MemoryCategory, LunaMemoryItem["scope"]> = {
          preferencia: "Preferência",
          rotina: "Rotina",
          fato: "Fato",
          projeto: "Projeto",
          seguranca: "Segurança",
        };
        setMemories((prev) => [
          {
            id: `demo-mem-${Date.now()}`,
            fact,
            scope: scopeMap[category],
            category,
            authorized: true,
            updatedAt: "Agora",
          },
          ...prev,
        ]);
        pushAuditLocal("Luna", "Memória autorizada salva", fact);
        return;
      }
      try {
        await callPlataforma("memorias", {
          operacao: "salvar",
          texto: fact,
          categoria: category,
        });
        pushAuditLocal("Luna", "Memória autorizada salva no HomeLab", fact);
      } catch {
        pushAuditLocal("Luna", "Erro ao salvar memória", fact);
      }
      void syncPlataforma();
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleDeleteMemory = useCallback(
    async (id: string) => {
      if (demo) {
        setMemories((prev) => prev.filter((m) => m.id !== id));
        pushAuditLocal("Luna", "Memória removida", id);
        return;
      }
      try {
        await callPlataforma("memorias", { operacao: "excluir", id });
        pushAuditLocal("Luna", "Memória excluída do HomeLab", id);
      } catch {
        // ignore
      }
      void syncPlataforma();
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const openChatDrawer = useCallback(() => {
    setChatDrawerOpen(true);
    setUnreadChatCount(0);
  }, []);

  const handlePetLuna = useCallback(() => {
    pushAuditLocal("Luna", "Carinho na Luna", "Expressão facial interativa");
  }, [pushAuditLocal]);

  // Safe Global Keyboard Shortcuts (M, F, V, C, L)
  useEffect(() => {
    const anyOverlayOpen =
      weatherModalOpen ||
      lightModalOpen ||
      mediaSearchOpen ||
      selectedComputerId !== null ||
      ecosystemModal !== null ||
      chatDrawerOpen;

    const onKeyDown = (e: KeyboardEvent) => {
      if (anyOverlayOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "m") {
        e.preventDefault();
        toggleDiscreto();
      } else if (key === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === "v") {
        e.preventDefault();
        handleToggleVoice();
      } else if (key === "c") {
        e.preventDefault();
        openChatDrawer();
      } else if (key === "l") {
        e.preventDefault();
        handleToggleLight();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    chatDrawerOpen,
    ecosystemModal,
    handleToggleLight,
    handleToggleVoice,
    lightModalOpen,
    mediaSearchOpen,
    openChatDrawer,
    selectedComputerId,
    toggleDiscreto,
    toggleFullscreen,
    weatherModalOpen,
  ]);

  // Live HA Auth Gate Screen (only when not in demo mode and not connected)
  if (!demo && authStatus !== "conectado" && authStatus !== "desconectado") {
    return (
      <VerticalAuthGate
        authStatus={authStatus}
        authMessage={authMessage}
        rememberAuth={rememberAuth}
        onChangeRemember={setRememberAuth}
        onSignIn={() => void clienteRef.current?.entrar(rememberAuth)}
      />
    );
  }

  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  const fullDate = formatDatePtBr(now);

  const activeStacks = stacks.filter((s) => s.status === "ativo").length;
  const pendingAgenda = agenda.filter((a) => !a.completed).length;
  const authorizedMemories = memories.filter((m) => m.authorized).length;

  return (
    <div
      className={`luna-vertical-shell text-[#ece8df] ${discreto ? "discreet-mode" : ""}`}
      data-discreto={discreto ? "true" : "false"}
      data-voz-ativa={effectiveVoiceActive ? "true" : "false"}
      data-cinema-playing={player.isPlaying ? "true" : "false"}
    >
      <AmbientLightCanvas
        isOn={light.isOn}
        brightness={light.brightness}
        lightHex={activeLightHex}
        mediaAccentHex={activeMedia?.accentTone || "#6c8ab5"}
        voiceActive={effectiveVoiceActive}
        voiceSpeaking={effectiveVoiceSpeaking}
        paused={discreto && !effectiveVoiceActive}
      />

      <ShutdownBanner
        summary={shutdownSummary}
        tick={shutdownTick}
        onCancelAll={(targets) => {
          for (const comp of targets) {
            void handleCancelScheduledShutdown(comp.id);
          }
        }}
      />

      <GoodNightNotice
        message={goodNightNotice}
        onDismiss={() => setGoodNightNotice(null)}
      />

      <main className="luna-vertical-deck relative z-10">
        {/* 1. Slim Architectural Masthead */}
        <TopBar
          demo={demo}
          authStatus={authStatus}
          presence={presence}
          discreto={discreto}
          isFullscreen={isFullscreen}
          onToggleDiscreto={toggleDiscreto}
          onToggleFullscreen={toggleFullscreen}
        />

        {/* 2. Hero Stage: StandBy Clock + Weather | Luna Expressive Face & Conversation Stage */}
        <HeroStage
          hours={hours}
          minutes={minutes}
          seconds={seconds}
          fullDate={fullDate}
          houseSummary={houseSummary}
          weather={weather}
          activeLightHex={activeLightHex}
          lightIsOn={light.isOn}
          discreto={discreto}
          voiceStatus={effectiveVoiceStatus}
          voiceActive={effectiveVoiceActive}
          voiceSpeaking={effectiveVoiceSpeaking}
          liveCaption={effectiveLiveCaption}
          voiceError={effectiveVoiceError}
          audioLevelRef={lunaLive.audioLevelRef}
          unreadChatCount={unreadChatCount}
          onOpenWeather={() => setWeatherModalOpen(true)}
          onToggleVoice={handleToggleVoice}
          onClearVoiceError={lunaLive.clearError}
          onOpenChat={openChatDrawer}
          onPetLuna={handlePetLuna}
        />

        {/* 3. Quarto: Tactile Light Dimmer + 4 Scenes */}
        <LightInstrument
          light={light}
          activeLightHex={activeLightHex}
          activeSceneId={activeSceneId}
          discreto={discreto}
          onToggleLight={handleToggleLight}
          onScrubBrightness={handleScrubBrightness}
          onOpenLightModal={() => setLightModalOpen(true)}
          onSelectScene={handleSelectScene}
        />

        {/* 4. Cinema & TV do Quarto (Contextual Compact / Expanded) */}
        <CinemaStage
          activeMedia={activeMedia}
          quickResumeItems={quickResumeItems}
          player={player}
          volumeKnown={volumeKnown}
          cinemaMode={cinemaMode}
          discreto={discreto}
          onToggleCinemaMode={handleToggleCinemaMode}
          onOpenSearch={() => setMediaSearchOpen(true)}
          onTogglePlay={handleTogglePlay}
          onStopMedia={() => void handleStopMedia()}
          onStepMedia={(dir) => void handleStepMedia(dir)}
          onVolumeDelta={handleVolumeDelta}
          onSeek={handleSeek}
          onSelectMedia={(item) => void handleSelectMedia(item)}
          onOpenKodi={() => void handleOpenKodi()}
          onOpenYouTube={() => void handleOpenYouTube()}
        />

        {/* 5. Computadores: PC Principal & Servidor HomeLab Telemetry */}
        <ComputersDeck
          computers={computers}
          discreto={discreto}
          onSelectComputer={setSelectedComputerId}
          onWakeComputer={(id) => void handleWakeComputer(id)}
        />

        {/* 6. Ecossistema Dock */}
        <EcosystemDock
          activeStacks={activeStacks}
          totalStacks={stacks.length}
          pendingAgenda={pendingAgenda}
          authorizedMemories={authorizedMemories}
          auditCount={auditEvents.length}
          plataformaDisponivel={plataformaDisponivel}
          demo={demo}
          onOpenModal={setEcosystemModal}
        />
      </main>

      {/* Gaveta de conversa por texto sob demanda */}
      <LunaChatDrawer
        open={chatDrawerOpen}
        messages={chatMessages}
        loading={lunaLive.textBusy}
        error={effectiveVoiceError}
        voiceActive={effectiveVoiceActive}
        onClose={() => setChatDrawerOpen(false)}
        onSendMessage={handleSendChatMessage}
        onToggleVoice={handleToggleVoice}
      />

      {/* Modais compartilhados do Luna Fusion */}
      {weatherModalOpen && (
        <WeatherModal weather={weather} onClose={() => setWeatherModalOpen(false)} />
      )}

      {lightModalOpen && (
        <LightDetailModal
          light={light}
          onToggleLight={handleToggleLight}
          onScrubBrightness={handleScrubBrightness}
          onSetKelvin={handleSetLightKelvin}
          onSetRgbColor={handleSetLightRgb}
          onSetHsColor={handleSetLightHs}
          onClose={() => setLightModalOpen(false)}
        />
      )}

      {mediaSearchOpen && (
        <MediaSearchModal
          catalog={mediaCatalog}
          activeMediaId={activeMedia?.id ?? ""}
          isDemo={demo}
          onSearchCatalog={handleSearchCatalog}
          onPrepareMedia={handlePrepareMedia}
          onExecuteMedia={handleExecuteMedia}
          onCancelPrepare={handleCancelPrepare}
          onOpenYouTube={handleOpenYouTube}
          onOpenKodi={handleOpenKodi}
          onSelectMedia={(item) => void handleSelectMedia(item)}
          onClose={() => setMediaSearchOpen(false)}
        />
      )}

      {selectedComputer && (
        <ComputerModal
          computer={selectedComputer}
          onPrepareShutdown={handlePrepareShutdown}
          onConfirmShutdown={handleConfirmShutdown}
          onDesistShutdown={handleDesistShutdown}
          onCancelScheduledShutdown={handleCancelScheduledShutdown}
          onWake={handleWakeComputer}
          onClose={() => setSelectedComputerId(null)}
        />
      )}

      {ecosystemModal === "docker" && (
        <DockerModal
          stacks={stacks}
          onPrepareOp={handlePrepareStackOp}
          onConfirmOp={handleConfirmStackOp}
          onClose={() => setEcosystemModal(null)}
        />
      )}

      {ecosystemModal === "agenda" && (
        <AgendaModal
          items={agenda}
          onCompleteItem={handleCompleteAgenda}
          onCancelItem={handleCancelAgenda}
          onAddItem={handleAddAgenda}
          onClose={() => setEcosystemModal(null)}
        />
      )}

      {ecosystemModal === "memory" && (
        <MemoryModal
          memories={memories}
          onToggleMemory={(id, next) => void handleToggleMemory(id, next)}
          onAddMemory={(fact, cat) => void handleAddMemory(fact, cat)}
          onDeleteMemory={(id) => void handleDeleteMemory(id)}
          onClose={() => setEcosystemModal(null)}
        />
      )}

      {ecosystemModal === "audit" && (
        <AuditModal
          events={auditEvents}
          alertRules={alertRules}
          backupHa={backupHa}
          logTargets={logTargets}
          onSaveAlertRule={handleSaveAlertRule}
          onSimulateAlertRule={handleSimulateAlertRule}
          onToggleAlertRule={handleToggleAlertRule}
          onDeleteAlertRule={handleDeleteAlertRule}
          onFetchLogs={handleFetchLogs}
          onRunLunaBackup={handleRunLunaBackup}
          onClose={() => setEcosystemModal(null)}
        />
      )}
    </div>
  );
}
