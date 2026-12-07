import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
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
  TabId,
  WeatherData,
} from "./types/home";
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
} from "./data/initialState";
import {
  formatTimeNow,
  getActiveLightHex,
  hsToHex,
  kelvinToHex,
  rgbToHex,
  rgbToHs,
} from "./utils/color";
import {
  DEFAULT_CINEMA_MODE_STATE,
  DEFAULT_PRESENCE_STATE,
  INITIAL_LIVE_COMPUTERS,
  INITIAL_LIVE_LIGHT,
  KODI_ENTITY_ID,
  LIGHT_ENTITY_ID,
  isDemoMode,
  mapCentralPresenca,
  mapHistoricoMidiaItems,
  mapKodiLiveItem,
  mapModoCinema,
  mapPlataformaSnapshot,
  weatherCodeToPtBr,
} from "./utils/lunaSync";
import { useLunaActions } from "./hooks/useLunaActions";
import { AmbientLightCanvas } from "./components/AmbientLightCanvas";
import { Sidebar } from "./components/Sidebar";
import { LightSection } from "./components/LightSection";
import { CinemaSection } from "./components/CinemaSection";
import { ComputersSection } from "./components/ComputersSection";
import { EcosystemModalType, EcosystemSection } from "./components/EcosystemSection";
import { IconMoon } from "./components/Icons";
import { LunaChatDrawer } from "./components/LunaChatDrawer";
import {
  AgendaModal,
  AuditModal,
  ComputerModal,
  DockerModal,
  LightDetailModal,
  MediaSearchModal,
  MemoryModal,
  WeatherModal,
} from "./components/Modals";
import { useLunaLive } from "./hooks/useLunaLive";

const TOP_TABS: Array<{ id: TabId; label: string }> = [
  { id: "visao-geral", label: "Visão Geral" },
  { id: "quarto-luz", label: "Quarto & Luz" },
  { id: "cinema-tv", label: "Cinema & TV" },
  { id: "computadores", label: "Computadores" },
  { id: "servicos-agenda", label: "Serviços & Agenda" },
];

const DISCRETO_STORAGE_KEY = "luna-fusion:discreto";

export default function App() {
  const demo = useMemo(() => isDemoMode(), []);
  const [activeTab, setActiveTab] = useState<TabId>("visao-geral");
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Real Home Assistant State
  const [light, setLight] = useState<BedroomLightState>(() =>
    demo ? INITIAL_LIGHT : INITIAL_LIVE_LIGHT
  );
  const [activeSceneId, setActiveSceneId] = useState<SceneId | null>(null);
  const lightScrubLockRef = useRef<number>(0);

  const [mediaCatalog, setMediaCatalog] = useState<MediaItem[]>(() =>
    demo ? MEDIA_CATALOG : []
  );
  const mediaCatalogRef = useRef<MediaItem[]>(mediaCatalog);
  mediaCatalogRef.current = mediaCatalog;
  const [player, setPlayer] = useState<MediaPlayerState>(() => ({
    activeId: demo ? MEDIA_CATALOG[0].id : "",
    isPlaying: false,
    volume: demo ? 34 : 0,
    muted: false,
    positionSec: demo ? MEDIA_CATALOG[0].positionSec : 0,
  }));
  const [volumeKnown, setVolumeKnown] = useState<boolean>(demo);
  const [kodiEntityState, setKodiEntityState] = useState<string>("idle");

  const [computers, setComputers] = useState<ComputerNode[]>(() =>
    demo ? INITIAL_COMPUTERS : INITIAL_LIVE_COMPUTERS
  );
  const [stacks, setStacks] = useState<DockerStackItem[]>(() =>
    demo
      ? INITIAL_DOCKER_STACKS.map((s) => ({ ...s, canControl: s.id === "jellyfin" }))
      : []
  );
  const [agenda, setAgenda] = useState<AgendaItem[]>(() => (demo ? INITIAL_AGENDA : []));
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [discreto, setDiscreto] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISCRETO_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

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

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  const [mediaSearchOpen, setMediaSearchOpen] = useState(false);
  const [selectedComputerId, setSelectedComputerId] = useState<ComputerNode["id"] | null>(null);
  const [ecosystemModal, setEcosystemModal] = useState<EcosystemModalType | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [presence, setPresence] = useState<PresenceState>(() => DEFAULT_PRESENCE_STATE);
  const [cinemaMode, setCinemaMode] = useState<CinemaModeState>(() => DEFAULT_CINEMA_MODE_STATE);
  const [alertRules, setAlertRules] = useState<AlertRuleItem[]>([]);
  const [backupHa, setBackupHa] = useState<BackupHaStatus | null>(null);
  const [logTargets, setLogTargets] = useState<string[]>(["luna-host.service", "luna-filmes.service"]);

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
      if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleDiscreto();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    chatDrawerOpen,
    ecosystemModal,
    lightModalOpen,
    mediaSearchOpen,
    selectedComputerId,
    toggleDiscreto,
    weatherModalOpen,
  ]);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "model",
      text: "Olá! Estou conectada ao Home Assistant e ao HomeLab. Como posso ajudar agora?",
      timestamp: formatTimeNow(),
    },
  ]);

  const getHass = useCallback((): any => {
    const win = window as any;
    if (win.__LUNA_HASS__) return win.__LUNA_HASS__;
    try {
      const haEl = document.querySelector("home-assistant") as any;
      if (haEl?.hass) return haEl.hass;
      const parentHa = window.parent?.document?.querySelector("home-assistant") as any;
      if (parentHa?.hass) return parentHa.hass;
    } catch {
      // standalone
    }
    return null;
  }, []);

  const callCentral = useCallback(
    async (acao: string, dados: Record<string, unknown> = {}) => {
      const hass = getHass();
      if (!hass || typeof hass.callWS !== "function") return null;
      return hass.callWS({ type: "aurora_conversa/central", acao, dados });
    },
    [getHass]
  );

  const callPlataforma = useCallback(
    async (acao: string, dados: Record<string, unknown> = {}) => {
      const hass = getHass();
      if (!hass || typeof hass.callWS !== "function") return null;
      return hass.callWS({ type: "aurora_conversa/plataforma", acao, dados });
    },
    [getHass]
  );

  const pushAuditLocal = useCallback(
    (
      category: AuditEventItem["category"],
      title: string,
      detail: string,
      actor: AuditEventItem["actor"] = "Você"
    ) => {
      setAuditEvents((prev) => [
        {
          id: `local-${Date.now()}`,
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

  // Real Gemini Live Voice + Gemini Text Chat via ControladorVoz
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

  // 1. Live Open-Meteo Weather for Santana da Vargem, MG
  useEffect(() => {
    let active = true;
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=-21.2478&longitude=-45.5122&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=7";

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: any) => {
        if (!active || !data?.current) return;
        const current = data.current;
        const hourlyTimes: string[] = data.hourly?.time ?? [];
        const hourlyTemps: number[] = data.hourly?.temperature_2m ?? [];
        const hourlyCodes: number[] = data.hourly?.weather_code ?? [];
        const nowHour = new Date().getHours();
        const startIdx = Math.max(
          0,
          hourlyTimes.findIndex((t) => Number(t.slice(11, 13)) >= nowHour) - 1
        );
        const hourly = [];
        for (let i = startIdx; i < Math.min(startIdx + 16, hourlyTimes.length); i += 2) {
          hourly.push({
            time: hourlyTimes[i].slice(11, 16),
            temp: Number((hourlyTemps[i] ?? 26).toFixed(1)),
            code: hourlyCodes[i] ?? 1,
          });
        }
        const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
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
        setWeather({
          city: "Santana da Vargem",
          region: "MG",
          temperature: Number((current.temperature_2m ?? 26.4).toFixed(1)),
          apparentTemperature: Number((current.apparent_temperature ?? 27.0).toFixed(1)),
          humidity: Math.round(current.relative_humidity_2m ?? 58),
          windSpeed: Number((current.wind_speed_10m ?? 10.5).toFixed(1)),
          weatherCode: current.weather_code ?? 1,
          conditionLabel: weatherCodeToPtBr(current.weather_code ?? 1),
          source: "Open-Meteo",
          hourly: hourly.length >= 6 ? hourly : FALLBACK_WEATHER.hourly,
          daily: daily.length >= 7 ? daily : FALLBACK_WEATHER.daily,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // 2. Real Production Sync: aurora_conversa/central (Light + Media) every 5s
  const syncCentral = useCallback(async () => {
    const hass = getHass();
    if (!hass) return;

    // Direct entity sync for light.quarto_luz_do_quarto (skip during active drag scrub)
    if (Date.now() - lightScrubLockRef.current > 2500) {
      const haLight = hass.states?.[LIGHT_ENTITY_ID];
      if (haLight) {
        const isOn = haLight.state === "on";
        const briAttr = haLight.attributes?.brightness;
        const pct = typeof briAttr === "number" ? Math.round((briAttr / 255) * 100) : isOn ? 100 : 0;
        const rawKelvin = haLight.attributes?.color_temp_kelvin;
        const nextKelvin = typeof rawKelvin === "number" ? Math.round(rawKelvin) : undefined;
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

    // Direct entity sync for Kodi TV player
    const haKodi = hass.states?.[KODI_ENTITY_ID];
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
      if (vol !== undefined || mutedAttr !== undefined) {
        setVolumeKnown(true);
      }
      const playing = kState === "playing";
      const pos =
        typeof haKodi.attributes?.media_position === "number"
          ? Math.round(haKodi.attributes.media_position)
          : undefined;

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

    setPresence((prev) => {
      const fromHa = mapCentralPresenca(null, hass.states);
      return fromHa.estado !== "desconhecido" || fromHa.solEstado !== "desconhecido"
        ? { ...prev, ...fromHa }
        : prev;
    });

    // Also query aurora_conversa/central for authoritative state
    try {
      const central = await callCentral("consultar");
      if (!central) return;
      setPresence(mapCentralPresenca(central, hass.states));
      setCinemaMode(mapModoCinema(central));
      const entidades = Array.isArray(central.casa?.entidades) ? central.casa.entidades : [];
      const luzCentral = entidades.find((e: any) => e.id === LIGHT_ENTITY_ID) || entidades[0];
      if (luzCentral && Date.now() - lightScrubLockRef.current > 2500) {
        const isOn = luzCentral.estado === "on";
        const pct = typeof luzCentral.brilho_pct === "number" ? Math.round(luzCentral.brilho_pct) : isOn ? 100 : 0;
        const kelvin =
          typeof luzCentral.temperatura_kelvin === "number" ? Math.round(luzCentral.temperatura_kelvin) : undefined;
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
          positionSec: typeof m.posicao === "number" ? Math.round(m.posicao) : prev.positionSec,
        }));
      }
    } catch {
      // ignore transient WS error
    }
  }, [callCentral, getHass]);

  // 3. Real Production Sync: aurora_conversa/plataforma (Computers, Docker, Agenda, Memories, Audit) every 10s
  const syncPlataforma = useCallback(async () => {
    if (demo) return;
    try {
      const snap = await callPlataforma("consultar");
      if (!snap || typeof snap !== "object") return;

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
      // ignore transient WS error
    }
  }, [callPlataforma, demo]);

  // 4. Real Media History Sync (replaces demo/old items and updates active selection when Kodi is idle)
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
            (r) => r.id !== liveItem.id && r.title.toLowerCase() !== liveItem.title.toLowerCase()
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

  // 5. Real 3h Telemetry History for Splines + Media History
  const syncHistoricos = useCallback(async () => {
    if (demo) return;
    try {
      const hist = await callPlataforma("historico", { horas: 3 });
      if (Array.isArray(hist?.amostras) && hist.amostras.length >= 2) {
        const samples = hist.amostras.slice(-16);
        const cpuH = samples.map((a: any) => (typeof a.cpu_pct === "number" ? Math.round(a.cpu_pct) : 0));
        const ramH = samples.map((a: any) => (typeof a.ram_pct === "number" ? Math.round(a.ram_pct) : 0));
        const tempH = samples.map((a: any) => (typeof a.temp_cpu_c === "number" ? Math.round(a.temp_cpu_c) : 0));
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
  }, [callPlataforma, demo, syncHistoricoMidia]);

  // Re-sync media history immediately when Kodi goes from playing/paused -> idle/off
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

  useEffect(() => {
    if (demo) return;
    void syncCentral();
    void syncPlataforma();
    void syncHistoricos();
    const t1 = window.setInterval(() => {
      if (!document.hidden) void syncCentral();
    }, 5000);
    const t2 = window.setInterval(() => {
      if (!document.hidden) void syncPlataforma();
    }, 10000);
    const t3 = window.setInterval(() => {
      if (!document.hidden) void syncHistoricos();
    }, 60000);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
      clearInterval(t3);
    };
  }, [demo, syncCentral, syncPlataforma, syncHistoricos]);

  // GSAP smooth architectural entrance when switching top tabs
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    gsap.fromTo(
      el,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.34, ease: "power3.out", clearProps: "transform" }
    );
  }, [activeTab]);

  // Derived active media & quick resume items
  const activeMedia: MediaItem | null = useMemo(
    () => mediaCatalog.find((m) => m.id === player.activeId) ?? mediaCatalog[0] ?? null,
    [mediaCatalog, player.activeId]
  );

  const quickResumeItems = useMemo(() => {
    if (!activeMedia) return [];
    const others = mediaCatalog.filter((m) => m.id !== activeMedia.id);
    return others.slice(0, 2);
  }, [mediaCatalog, activeMedia]);

  const activeLightHex = useMemo(
    () => getActiveLightHex(light.isOn, light.colorMode, light.kelvin, light.colorHex),
    [light.isOn, light.colorMode, light.kelvin, light.colorHex]
  );

  const selectedComputer = useMemo(
    () => computers.find((c) => c.id === selectedComputerId) ?? null,
    [computers, selectedComputerId]
  );

  // Real Living House Summary
  const houseSummary = useMemo(() => {
    const lightPart = light.isOn
      ? activeSceneId
        ? `Cena ${SCENE_PRESETS.find((s) => s.id === activeSceneId)?.name ?? ""} ativa com quarto em ${light.brightness}%.`
        : `Quarto iluminado em ${light.brightness}% (${light.colorMode === "kelvin" ? `${light.kelvin}K` : "cor personalizada"}).`
      : "Luz do quarto apagada.";

    const mediaPart = activeMedia
      ? player.isPlaying
        ? `${activeMedia.title} em reprodução na TV.`
        : `${activeMedia.title} na TV do Quarto.`
      : "TV do Quarto em espera.";

    const activeStacks = stacks.filter((s) => s.status === "ativo").length;
    const serverOnline = computers.find((c) => c.id === "servidor-homelab")?.status === "online";
    const infraPart =
      stacks.length > 0
        ? serverOnline
          ? `HomeLab estável com ${activeStacks} de ${stacks.length} containers ativos.`
          : "Servidor HomeLab sem coleta recente."
        : "Consultando serviços do HomeLab.";

    return `${lightPart} ${mediaPart} ${infraPart}`;
  }, [light, activeSceneId, player.isPlaying, activeMedia, stacks, computers]);

  // REAL HANDLERS — Bedroom Light & Scenes
  const handleToggleLight = useCallback(() => {
    lightScrubLockRef.current = Date.now();
    setLight((prev) => {
      const nextOn = !prev.isOn;
      const nextBrightness = nextOn ? Math.max(10, prev.lastOnBrightness || 65) : 0;
      setActiveSceneId(nextOn ? null : "dormir");
      void callCentral("luz", { operacao: nextOn ? "ligar" : "desligar" }).then(() => syncCentral());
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
          void callCentral("luz", { operacao: "brilho_absoluto", brilho_pct: brightness }).then(() =>
            syncCentral()
          );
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

  const handleSelectScene = useCallback(
    (scene: ScenePreset) => {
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
      void callCentral("luz", { operacao: "cena", cena: scene.id }).then(() => syncCentral());
      pushAuditLocal(
        "Iluminação",
        `Cena ${scene.name} ativada`,
        "Comando enviado ao Home Assistant"
      );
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
        lastOnBrightness: prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "kelvin",
        kelvin,
        colorHex: kelvinToHex(kelvin),
      }));
      void callCentral("luz", { operacao: "temperatura", temperatura_kelvin: kelvin }).then(() =>
        syncCentral()
      );
      pushAuditLocal("Iluminação", `Temperatura ajustada para ${kelvin}K`, "Ajuste enviado ao Home Assistant");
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
        lastOnBrightness: prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "color",
        colorHex: hex,
        hue,
        saturation,
      }));
      const hass = getHass();
      if (hass && typeof hass.callService === "function") {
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
        lastOnBrightness: prev.isOn && prev.brightness > 0 ? prev.brightness : prev.lastOnBrightness,
        colorMode: "color",
        colorHex: hex,
        hue: normalizedHue,
        saturation: clampedSat,
      }));
      const hass = getHass();
      if (hass && typeof hass.callService === "function") {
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
    handleConfirmShutdown,
    handleDesistShutdown,
    handleCancelScheduledShutdown,
    handleWakeComputer,
    handlePrepareStackOp,
    handleConfirmStackOp,
    handleAddAgenda,
    handleCompleteAgenda,
    handleCancelAgenda,
    handleUpdateCinemaMode,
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

  const handleSeek = useCallback(
    (seconds: number) => {
      setPlayer((prev) => ({ ...prev, positionSec: seconds }));
      const hass = getHass();
      if (hass && typeof hass.callService === "function") {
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
      pushAuditLocal("Cinema", dir > 0 ? "Solicitando próximo episódio" : "Solicitando episódio anterior", "Kodi");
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
    [callCentral, pushAuditLocal, syncCentral]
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
        pushAuditLocal("Cinema", `Volume da TV ${delta > 0 ? "aumentado" : "reduzido"}`, "Controle Kodi");
        return { ...prev, volume: nextVol, muted: nextVol === 0 };
      });
    },
    [callCentral, pushAuditLocal, syncCentral]
  );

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
      try {
        await callPlataforma("memorias", { operacao: "salvar", texto: fact, categoria: category });
        pushAuditLocal("Luna", "Memória autorizada salva no HomeLab", fact);
      } catch {
        pushAuditLocal("Luna", "Erro ao salvar memória", fact);
      }
      void syncPlataforma();
    },
    [callPlataforma, pushAuditLocal, syncPlataforma]
  );

  const handleDeleteMemory = useCallback(
    async (id: string) => {
      try {
        await callPlataforma("memorias", { operacao: "excluir", id });
        pushAuditLocal("Luna", "Memória excluída do HomeLab", id);
      } catch {
        // ignore
      }
      void syncPlataforma();
    },
    [callPlataforma, pushAuditLocal, syncPlataforma]
  );

  const openChatDrawer = () => {
    setChatDrawerOpen(true);
    setUnreadChatCount(0);
  };

  const showLight = activeTab === "visao-geral" || activeTab === "quarto-luz";
  const showCinema = activeTab === "visao-geral" || activeTab === "cinema-tv";
  const showComputers = activeTab === "visao-geral" || activeTab === "computadores";
  const showEcosystem = activeTab === "visao-geral" || activeTab === "servicos-agenda";

  return (
    <div
      className={`min-h-screen relative text-[#ece8df] flex flex-col lg:flex-row ${
        discreto ? "discreet-mode" : ""
      }`}
      data-discreto={discreto ? "true" : "false"}
    >
      {/* Three.js WebGL2 Dual-Pass Volumetric Backdrop + Particles */}
      <AmbientLightCanvas
        isOn={light.isOn}
        brightness={light.brightness}
        lightHex={activeLightHex}
        mediaAccentHex={activeMedia?.accentTone || "#6c8ab5"}
        voiceActive={lunaLive.isActive}
        voiceSpeaking={lunaLive.isSpeaking}
        paused={discreto && !lunaLive.isActive}
      />

      {/* Left Architectural Obsidian Sidebar */}
      <Sidebar
        houseSummary={houseSummary}
        weather={weather}
        onOpenWeatherModal={() => setWeatherModalOpen(true)}
        lunaAccentHex={activeLightHex}
        voiceStatus={lunaLive.status}
        voiceActive={lunaLive.isActive}
        voiceSpeaking={lunaLive.isSpeaking}
        liveCaption={lunaLive.liveCaption}
        voiceError={lunaLive.errorMessage}
        audioLevelRef={lunaLive.audioLevelRef}
        onToggleVoice={lunaLive.toggleVoice}
        onClearVoiceError={lunaLive.clearError}
        onOpenChatDrawer={openChatDrawer}
        unreadChatCount={unreadChatCount}
        presence={presence}
        discreetMode={discreto}
      />

      {/* Main Content Stage */}
      <main className="flex-1 relative z-10 min-w-0 px-6 sm:px-8 xl:px-10 py-7">
        <div className="w-full space-y-8">
          {/* Top Navigation Bar — Pill Tabs */}
          <header className="flex items-center justify-between gap-4 overflow-x-auto pb-1">
            <nav
              aria-label="Seções do painel Luna Fusion"
              className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[#11141d]/90 border border-[#f2ede4]/8"
            >
              {TOP_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 h-10 rounded-full text-[13px] font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[#f2ede4] text-[#11131a]"
                        : "text-[#9aa1b4] hover:text-[#f2ede4] hover:bg-[#1a1e2a]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="inline-flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleDiscreto}
                aria-pressed={discreto}
                title="Alternar Modo discreto (M)"
                className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-full border text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  discreto
                    ? "bg-[#f2ede4] border-[#f2ede4] text-[#11131a]"
                    : "bg-[#11141d]/90 border-[#f2ede4]/10 hover:bg-[#1a1e2a] text-[#b7bccb] hover:text-[#f2ede4]"
                }`}
              >
                <IconMoon className="w-4 h-4 shrink-0" />
                <span>{discreto ? "Discreto ativo" : "Modo discreto"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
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
                }}
                aria-label={isFullscreen ? "Sair tela cheia" : "Tela cheia"}
                title={isFullscreen ? "Sair tela cheia" : "Tela cheia"}
                className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-full border text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isFullscreen
                    ? "bg-[#1a1e2a] border-[#f2ede4]/40 text-[#f2ede4]"
                    : "bg-[#11141d]/90 border-[#f2ede4]/10 hover:bg-[#1a1e2a] text-[#b7bccb] hover:text-[#f2ede4]"
                }`}
              >
                {isFullscreen ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                )}
                <span>{isFullscreen ? "Sair tela cheia" : "Tela cheia"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  try {
                    window.history.pushState(null, "", "/config/dashboard");
                    window.dispatchEvent(new Event("location-changed"));
                  } catch {
                    window.location.href = "/config/dashboard";
                  }
                }}
                aria-label="Configurações do Home Assistant"
                title="Configurações do Home Assistant"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#11141d]/90 border border-[#f2ede4]/10 hover:bg-[#1a1e2a] text-[#b7bccb] hover:text-[#f2ede4] text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                </svg>
                <span>Configurações</span>
              </button>
            </div>
          </header>

          {/* Animated View Content */}
          <div ref={contentRef} className="space-y-9 pb-10">
            {showLight && (
              <LightSection
                light={light}
                activeSceneId={activeSceneId}
                onToggleLight={handleToggleLight}
                onScrubBrightness={handleScrubBrightness}
                onSelectScene={handleSelectScene}
                onOpenLightModal={() => setLightModalOpen(true)}
                discreetMode={discreto}
              />
            )}

            {showCinema && (
              <CinemaSection
                activeMedia={activeMedia}
                player={player}
                quickResumeItems={quickResumeItems}
                volumeKnown={volumeKnown}
                onTogglePlay={handleTogglePlay}
                onStop={handleStopMedia}
                onSeek={handleSeek}
                onPrev={() => void handleStepMedia(-1)}
                onNext={() => void handleStepMedia(1)}
                onVolumeDelta={handleVolumeDelta}
                onSelectMedia={(item) => void handleSelectMedia(item)}
                onOpenSearchModal={() => setMediaSearchOpen(true)}
                onOpenYouTube={() => void handleOpenYouTube()}
                onOpenKodi={() => void handleOpenKodi()}
                cinemaMode={cinemaMode}
                onUpdateCinemaMode={(patch) => void handleUpdateCinemaMode(patch)}
                discreetMode={discreto}
              />
            )}

            {showComputers && (
              <ComputersSection
                computers={computers}
                onSelectComputer={(c) => setSelectedComputerId(c.id)}
                discreetMode={discreto}
              />
            )}

            {showEcosystem && (
              <EcosystemSection
                stacks={stacks}
                agenda={agenda}
                memories={memories}
                auditEvents={auditEvents}
                onOpenModal={(type) => setEcosystemModal(type)}
                discreetMode={discreto}
              />
            )}
          </div>
        </div>
      </main>

      {/* Luna Text Chat Slide-Over Drawer */}
      <LunaChatDrawer
        open={chatDrawerOpen}
        messages={chatMessages}
        loading={lunaLive.textBusy}
        error={lunaLive.errorMessage}
        voiceActive={lunaLive.isActive}
        onClose={() => setChatDrawerOpen(false)}
        onSendMessage={(txt) => void lunaLive.sendText(txt)}
        onToggleVoice={lunaLive.toggleVoice}
      />

      {/* Modals */}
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
