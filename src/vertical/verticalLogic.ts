import {
  BedroomLightState,
  ComputerNode,
  DockerStackItem,
  MediaItem,
  SceneId,
  ScenePreset,
} from "../types/home";

export interface DemoDetectionInput {
  search: string;
  pathname: string;
  hasInjectedHass: boolean;
  hasStoredTokens: boolean;
}

/**
 * Decides whether Luna Vertical should launch in realistic preview/demo mode.
 * - Explicit `?demo=1` always enables demo mode.
 * - Explicit `?demo=0` or `?live=1` always uses live Home Assistant auth.
 * - OAuth callback (`?auth_callback=1`), injected HA shell, stored tokens, or
 *   deployment under `/luna-painel/` always stay in live Home Assistant mode.
 * - Otherwise (standalone preview with no Home Assistant connected), opens in
 *   demo mode with realistic data so the entire cockpit is testable immediately.
 */
export function resolveVerticalDemoMode(input: DemoDetectionInput): boolean {
  const params = new URLSearchParams(input.search || "");
  const demoParam = params.get("demo");
  if (demoParam === "1") return true;
  if (demoParam === "0" || params.get("live") === "1") return false;
  if (params.get("auth_callback") === "1") return false;
  if (input.hasInjectedHass || input.hasStoredTokens) return false;
  if ((input.pathname || "").startsWith("/luna-painel/")) return false;
  return true;
}

export function detectBrowserDemoMode(): boolean {
  if (typeof window === "undefined") return true;
  let hasStoredTokens = false;
  try {
    hasStoredTokens = Boolean(
      window.localStorage.getItem("luna-vertical:autenticacao") ||
        window.sessionStorage.getItem("luna-vertical:autenticacao") ||
        window.localStorage.getItem("hassTokens")
    );
  } catch {
    hasStoredTokens = false;
  }

  return resolveVerticalDemoMode({
    search: window.location.search,
    pathname: window.location.pathname,
    hasInjectedHass: Boolean((window as unknown as { __LUNA_HASS__?: unknown }).__LUNA_HASS__),
    hasStoredTokens,
  });
}

export function pluralPtBr(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function haCondToCode(cond: string): { label: string; code: number } {
  const c = String(cond || "").toLowerCase();
  if (c === "sunny" || c === "clear-night") {
    return { label: c === "sunny" ? "Céu limpo" : "Noite limpa", code: 0 };
  }
  if (c === "partlycloudy") return { label: "Parcialmente nublado", code: 2 };
  if (c === "cloudy") return { label: "Nublado", code: 3 };
  if (c === "fog") return { label: "Neblina", code: 45 };
  if (c === "rainy") return { label: "Chuva", code: 61 };
  if (c === "pouring") return { label: "Chuva forte", code: 65 };
  if (c === "lightning" || c === "lightning-rainy") {
    return { label: "Tempestade", code: 95 };
  }
  return { label: "Estável", code: 1 };
}

export function formatDatePtBr(date: Date): string {
  const raw = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function buildCurvePath(
  values: number[],
  width: number,
  height: number,
  padY = 5,
  fixedMax?: number
): { line: string; area: string; points: Array<{ x: number; y: number }> } {
  if (values.length < 2) return { line: "", area: "", points: [] };
  const minVal = fixedMax !== undefined ? 0 : Math.min(...values) - 1.2;
  const maxVal =
    fixedMax !== undefined
      ? Math.max(fixedMax, ...values) + 8
      : Math.max(...values) + 1.2;
  const range = Math.max(1, maxVal - minVal);
  const innerH = Math.max(1, height - padY * 2);

  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * width,
    y: padY + (1 - Math.max(0, Math.min(1, (v - minVal) / range))) * innerH,
  }));

  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    line += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  return { line, area, points: pts };
}

export function computeDimmerPercent(
  clientX: number,
  rectLeft: number,
  rectWidth: number
): number {
  const ratio = (clientX - rectLeft) / Math.max(1, rectWidth);
  return Math.round(Math.max(0, Math.min(100, ratio * 100)));
}

export interface ShutdownBannerSummary {
  sorted: ComputerNode[];
  primaryName: string;
  extraCount: number;
  remainingSec: number;
  progressPct: number;
}

export function computeShutdownBannerState(
  computers: ComputerNode[],
  nowMs: number
): ShutdownBannerSummary | null {
  const scheduled = computers.filter(
    (c) => c.energy?.estado === "agendado" && typeof c.energy.agendado_em === "number"
  );
  if (scheduled.length === 0) return null;

  const normalizeSec = (val: number) => (val > 1e12 ? val / 1000 : val);
  const sorted = [...scheduled].sort(
    (a, b) =>
      normalizeSec(Number(a.energy?.agendado_em || 0)) -
      normalizeSec(Number(b.energy?.agendado_em || 0))
  );
  const first = sorted[0];
  const targetSec = normalizeSec(Number(first.energy?.agendado_em || 0));
  const remainingSec = Math.max(0, Math.ceil(targetSec - nowMs / 1000));
  const progressPct = Math.max(0, Math.min(100, (remainingSec / 60) * 100));

  return {
    sorted,
    primaryName: first.name,
    extraCount: Math.max(0, sorted.length - 1),
    remainingSec,
    progressPct,
  };
}

export function buildHouseSummary(params: {
  light: BedroomLightState;
  activeSceneId: SceneId | null;
  scenes: ScenePreset[];
  activeMedia: MediaItem | null;
  isPlaying: boolean;
  stacks: DockerStackItem[];
  plataformaDisponivel: boolean;
}): string {
  const { light, activeSceneId, scenes, activeMedia, isPlaying, stacks, plataformaDisponivel } =
    params;

  const lightPart = light.isOn
    ? activeSceneId
      ? `Cena ${scenes.find((s) => s.id === activeSceneId)?.name ?? ""} em ${light.brightness}%.`
      : `Quarto em ${light.brightness}% (${light.colorMode === "kelvin" ? `${light.kelvin}K` : "cor RGB"}).`
    : "Luz do quarto apagada.";

  const mediaPart = activeMedia
    ? isPlaying
      ? `${activeMedia.title} na TV.`
      : `${activeMedia.title} em pausa.`
    : "TV do Quarto em espera.";

  const activeStacks = stacks.filter((s) => s.status === "ativo").length;
  const infraPart =
    stacks.length > 0
      ? plataformaDisponivel
        ? `${activeStacks}/${stacks.length} containers ativos.`
        : "HomeLab sem coleta."
      : "Consultando HomeLab.";

  return `${lightPart} ${mediaPart} ${infraPart}`;
}

export interface DemoChatResolution {
  reply: string;
  actionSummaries?: string[];
  sceneToActivate?: SceneId;
  lightBrightness?: number;
  lightKelvin?: number;
  mediaQuery?: string;
}

export function resolveDemoChatCommand(
  input: string,
  context: {
    houseSummary: string;
    temperaturePtBr: string;
    city: string;
  }
): DemoChatResolution {
  const lower = input.toLowerCase();

  if (lower.includes("cinema")) {
    return {
      reply: "Cena Cinema ativada no quarto: luz aquecida para 3000K em 20% de brilho.",
      actionSummaries: ["Luz do Quarto · Cena Cinema (20% · 3000K)"],
      sceneToActivate: "cinema",
    };
  }
  if (lower.includes("dormir") || lower.includes("boa noite")) {
    return {
      reply:
        "Rotina Dormir iniciada: luz apagada e desligamento dos computadores agendado em 60 segundos.",
      actionSummaries: ["Rotina Dormir · Luz apagada + desligamento 60s"],
      sceneToActivate: "dormir",
    };
  }
  if (lower.includes("leitura")) {
    return {
      reply: "Cena Leitura ajustada: 85% em 4500K para máxima nitidez.",
      actionSummaries: ["Luz do Quarto · Cena Leitura (85% · 4500K)"],
      sceneToActivate: "leitura",
    };
  }
  if (lower.includes("relaxar")) {
    return {
      reply: "Cena Relaxar aplicada no quarto em 40% e 3000K.",
      actionSummaries: ["Luz do Quarto · Cena Relaxar (40% · 3000K)"],
      sceneToActivate: "relaxar",
    };
  }

  const pctMatch = lower.match(/(\d{1,3})\s*%/);
  const kelvinMatch = lower.match(/(\d{4})\s*k/);
  if (lower.includes("luz") && (pctMatch || kelvinMatch)) {
    const pct = pctMatch ? Math.max(0, Math.min(100, Number(pctMatch[1]))) : undefined;
    const kelvin = kelvinMatch ? Math.max(2700, Math.min(6500, Number(kelvinMatch[1]))) : undefined;
    const parts: string[] = [];
    if (pct !== undefined) parts.push(`${pct}%`);
    if (kelvin !== undefined) parts.push(`${kelvin}K`);
    return {
      reply: `Pronto! Ajustei a Luz do Quarto para ${parts.join(" a ")}.`,
      actionSummaries: [`Luz do Quarto · ${parts.join(" · ")}`],
      lightBrightness: pct,
      lightKelvin: kelvin,
    };
  }

  if (lower.includes("breaking bad") || lower.includes("lobo") || lower.includes("visionquest")) {
    const target = lower.includes("breaking bad")
      ? "Breaking Bad"
      : lower.includes("lobo")
      ? "O Lobo de Wall Street"
      : "VisionQuest";
    return {
      reply: `Iniciando ${target} na TV do Quarto pelo Kodi.`,
      actionSummaries: [`Kodi · Reproduzindo ${target}`],
      mediaQuery: target,
    };
  }

  if (lower.includes("casa") || lower.includes("status") || lower.includes("agora")) {
    return {
      reply: `Resumo atual: ${context.houseSummary} Em ${context.city}, faz ${context.temperaturePtBr}.`,
    };
  }

  return {
    reply: `Entendido! No modo demonstração, você pode testar cenas ("Cinema", "Dormir"), ajustar a luz ("80% a 4000K") ou pedir filmes na TV.`,
  };
}
