import {
  AgendaCreateInput,
  AgendaItem,
  AlertMetric,
  AlertRuleItem,
  AuditEventItem,
  BackupHaStatus,
  BedroomLightState,
  CinemaModeState,
  ComputerNode,
  CopilotoMedida,
  DockerStackItem,
  EnergyTargetStatus,
  LunaMemoryItem,
  MediaItem,
  MemoryCategory,
  PresenceState,
} from "../types/home";
import { INITIAL_LIGHT } from "../data/initialState";
import { formatTimeNow } from "./color";

export const LIGHT_ENTITY_ID = "light.quarto_luz_do_quarto";
export const KODI_ENTITY_ID = "media_player.192_168_3_212";

export const INITIAL_LIVE_LIGHT: BedroomLightState = {
  ...INITIAL_LIGHT,
  isOn: false,
  brightness: 0,
};

export const INITIAL_LIVE_COMPUTERS: ComputerNode[] = [
  {
    id: "pc-principal",
    name: "PC Principal",
    os: "Windows 11",
    specs: "Ryzen 9 5900X · RTX 3060 12GB",
    status: "offline",
    cpu: 0,
    ram: 0,
    secondaryLabel: "GPU",
    secondaryValue: 0,
    temp: 0,
    uptime: "Consultando…",
    cpuHistory: [0, 0],
    ramHistory: [0, 0],
    tempHistory: [0, 0],
    energy: null,
  },
  {
    id: "servidor-homelab",
    name: "Servidor HomeLab",
    os: "Ubuntu",
    specs: "i5-8400 · 16GB RAM",
    status: "offline",
    cpu: 0,
    ram: 0,
    secondaryLabel: "Disco",
    secondaryValue: 0,
    temp: 0,
    uptime: "Consultando…",
    cpuHistory: [0, 0],
    ramHistory: [0, 0],
    tempHistory: [0, 0],
    energy: null,
  },
];

export function isDemoMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("demo") === "1";
  } catch {
    return false;
  }
}

export function formatUptimeSec(sec: unknown): string {
  if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatEpochTime(val: unknown): string {
  if (val === null || val === undefined) return formatTimeNow();
  const ms =
    typeof val === "number"
      ? val > 1e12
        ? val
        : val * 1000
      : Date.parse(String(val));
  if (!Number.isFinite(ms)) return formatTimeNow();
  return new Date(ms).toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatEpochDateTime(val: unknown): string {
  if (val === null || val === undefined) return "Sem agendamento";
  const ms =
    typeof val === "number"
      ? val > 1e12
        ? val
        : val * 1000
      : Date.parse(String(val));
  if (!Number.isFinite(ms)) return "Sem agendamento";
  return new Date(ms).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function classifyContainerCategory(name: string): DockerStackItem["category"] {
  const n = name.toLowerCase();
  if (/jellyfin|kodi|filmes|midia|brazuca|sonarr|radarr|bazarr|immich/.test(n)) return "Mídia";
  if (/homeassistant|n8n|zigbee|mosquitto|mqtt/.test(n)) return "Automação";
  if (/voice|whisper|piper|assistente|luna|aurora|carreiras/.test(n)) return "Core";
  if (/portainer|grafana|prometheus/.test(n)) return "Observabilidade";
  return "Rede & Segurança";
}

export function weatherCodeToPtBr(code: number): string {
  if (code === 0) return "Céu limpo";
  if (code === 1) return "Predominantemente limpo";
  if (code === 2) return "Parcialmente nublado";
  if (code === 3) return "Encoberto";
  if (code === 45 || code === 48) return "Neblina suave";
  if (code >= 51 && code <= 57) return "Garoa leve";
  if (code >= 61 && code <= 67) return "Chuva moderada";
  if (code >= 80 && code <= 82) return "Pancadas de chuva";
  if (code >= 95) return "Tempestade isolada";
  return "Tempo estável";
}

export function normalizeMediaSource(fonte: unknown, origem?: unknown): MediaItem["source"] {
  const raw = `${String(fonte ?? "")} ${String(origem ?? "")}`.toLowerCase();
  if (raw.includes("jellyfin")) return "Jellyfin";
  if (raw.includes("brazuca")) return "BrazucaPlay";
  return "Kodi";
}

export function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") || trimmed.startsWith("./") || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

export function inferMediaType(item: Pick<MediaItem, "mediaType" | "genre" | "subtitle" | "title">): "filme" | "serie" | "auto" {
  if (item.mediaType === "filme" || item.mediaType === "serie") return item.mediaType;
  const g = item.genre.toLowerCase();
  if (g.includes("série") || g.includes("serie")) return "serie";
  if (g.includes("filme")) return "filme";
  if (/temporada|t\d+e\d+/i.test(`${item.subtitle} ${item.title}`)) return "serie";
  return "auto";
}

export function mapHistoricoMidiaItems(itens: unknown[]): MediaItem[] {
  if (!Array.isArray(itens)) return [];
  return itens
    .filter((item): item is Record<string, any> => Boolean(item && typeof item === "object"))
    .map((item, idx) => {
      const tipo = item.tipo === "serie" ? "serie" : "filme";
      const titulo = String(item.titulo || "Mídia");
      const epTitulo = typeof item.episodio_titulo === "string" ? item.episodio_titulo.trim() : "";
      const subtitle =
        tipo === "serie"
          ? `Temporada ${item.temporada ?? "?"} · Episódio ${item.episodio ?? "?"}${epTitulo ? ` · ${epTitulo}` : ""}`
          : epTitulo || (item.ano ? `Filme · ${item.ano}` : "Filme · Retomada salva");

      const dur =
        typeof item.duracao_segundos === "number" && Number.isFinite(item.duracao_segundos) && item.duracao_segundos > 0
          ? Math.round(item.duracao_segundos)
          : 0;
      const pos =
        typeof item.posicao_segundos === "number" && Number.isFinite(item.posicao_segundos) && item.posicao_segundos >= 0
          ? Math.round(item.posicao_segundos)
          : 0;

      const slug = titulo.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
      const id = item.id ? String(item.id) : `real-${idx}-${slug}`;

      return {
        id,
        title: titulo,
        subtitle,
        source: normalizeMediaSource(item.fonte, item.origem),
        genre: tipo === "serie" ? "Série" : "Filme",
        year: item.ano ? String(item.ano) : "",
        durationSec: dur,
        positionSec: pos,
        imageUrl: sanitizeImageUrl(item.capa_url ?? item.capa),
        accentTone: "#d8b482",
        mediaType: tipo,
        estado: typeof item.estado === "string" ? item.estado : undefined,
        origem: typeof item.origem === "string" ? item.origem : undefined,
        retomavel: typeof item.retomavel === "boolean" ? item.retomavel : undefined,
        atualizadoEm: item.atualizado_em,
      };
    });
}

export function mapKodiLiveItem(
  haKodi: any,
  prevCatalog: MediaItem[],
  reproducaoAtual?: Record<string, any> | null
): MediaItem | null {
  const kodiState = String(haKodi?.state || "").toLowerCase();
  const isLiveActive = kodiState === "playing" || kodiState === "paused" || kodiState === "buffering";
  const attrs = haKodi?.attributes || {};
  const rawTitle =
    typeof attrs.media_title === "string" && attrs.media_title.trim()
      ? attrs.media_title.trim()
      : typeof reproducaoAtual?.titulo === "string" && reproducaoAtual.titulo.trim()
      ? reproducaoAtual.titulo.trim()
      : "";

  if (!isLiveActive || !rawTitle) return null;

  const existing = prevCatalog.find((m) => m.title.toLowerCase() === rawTitle.toLowerCase());
  const pos =
    typeof attrs.media_position === "number"
      ? Math.round(attrs.media_position)
      : typeof reproducaoAtual?.posicao_segundos === "number"
      ? Math.round(reproducaoAtual.posicao_segundos)
      : existing?.positionSec ?? 0;
  const dur =
    typeof attrs.media_duration === "number" && attrs.media_duration > 0
      ? Math.round(attrs.media_duration)
      : typeof reproducaoAtual?.duracao_segundos === "number" && reproducaoAtual.duracao_segundos > 0
      ? Math.round(reproducaoAtual.duracao_segundos)
      : existing?.durationSec ?? 0;

  const capaFromAttr = sanitizeImageUrl(reproducaoAtual?.capa_url || attrs.entity_picture);
  const seriesTitle = typeof attrs.media_series_title === "string" ? attrs.media_series_title.trim() : "";
  const isSerie =
    Boolean(seriesTitle) ||
    attrs.media_content_type === "episode" ||
    reproducaoAtual?.tipo === "serie" ||
    existing?.mediaType === "serie";

  if (existing) {
    return {
      ...existing,
      durationSec: dur > 0 ? dur : existing.durationSec,
      positionSec: pos,
      imageUrl: existing.imageUrl || capaFromAttr,
      mediaType: isSerie ? "serie" : existing.mediaType ?? "filme",
    };
  }

  const dynamicId = `live-${rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return {
    id: dynamicId,
    title: rawTitle,
    subtitle: seriesTitle
      ? `${seriesTitle} · T${attrs.media_season ?? "?"}E${attrs.media_episode ?? "?"}`
      : isSerie
      ? `Temporada ${reproducaoAtual?.temporada ?? "?"} · Episódio ${reproducaoAtual?.episodio ?? "?"}`
      : "Em reprodução no Kodi",
    source: normalizeMediaSource(reproducaoAtual?.fonte, "kodi"),
    genre: isSerie ? "Série" : "Filme",
    year: reproducaoAtual?.ano ? String(reproducaoAtual.ano) : "",
    durationSec: dur,
    positionSec: pos,
    imageUrl: capaFromAttr,
    accentTone: "#d8b482",
    mediaType: isSerie ? "serie" : "filme",
  };
}

export function mapEnergyStatus(raw: any): EnergyTargetStatus | null {
  if (!raw || typeof raw !== "object") return null;
  return {
    disponivel: raw.disponivel === true,
    habilitada: raw.habilitada === true,
    estado: String(raw.estado || "indisponivel"),
    agendado_em: typeof raw.agendado_em === "number" ? raw.agendado_em : null,
    cancelavel: raw.cancelavel === true,
    simulacao_disponivel: raw.simulacao_disponivel === true,
  };
}

export function formatAgendaTimeLabel(t: Record<string, any>): string {
  const base = t.quando ? formatEpochDateTime(t.quando) : t.tipo === "temporizador" ? "Temporizador" : "Sem agendamento";
  const rec = t.recorrencia === "diaria" ? " · Diária" : t.recorrencia === "semanal" ? " · Semanal" : "";
  const tipoLabel =
    t.tipo === "alarme"
      ? "Alarme"
      : t.tipo === "lembrete"
      ? "Lembrete"
      : t.tipo === "temporizador"
      ? "Temporizador"
      : "Tarefa";
  return `${tipoLabel} · ${base}${rec}`;
}

export const DEFAULT_PRESENCE_STATE: PresenceState = {
  emCasa: null,
  estado: "desconhecido",
  fonte: null,
  iphoneBateriaPct: null,
  iphoneCarregando: null,
  iphoneConexao: null,
  solEstado: "desconhecido",
  proximoPorDoSol: null,
  proximoNascerDoSol: null,
};

export const DEFAULT_CINEMA_MODE_STATE: CinemaModeState = {
  habilitado: false,
  ativoAgora: false,
  suspensoManual: false,
  brilhoCinemaPct: 15,
  kelvinCinema: 2700,
  restaurarAoPausar: true,
  somenteANoite: false,
  ultimoMotivo: null,
};

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function mapCentralPresenca(
  central?: Record<string, any> | null,
  haStates?: Record<string, any> | null
): PresenceState {
  const p = central?.casa?.presenca;
  const s = central?.casa?.sol;
  if (p && typeof p === "object") {
    const estado =
      p.estado === "em_casa" || p.estado === "fora" ? p.estado : "desconhecido";
    const solEstado =
      s?.estado === "dia" || s?.estado === "noite" ? s.estado : "desconhecido";
    return {
      emCasa: typeof p.em_casa === "boolean" ? p.em_casa : null,
      estado,
      fonte: typeof p.fonte === "string" ? p.fonte : null,
      iphoneBateriaPct: numOrNull(p.iphone_bateria_pct),
      iphoneCarregando: typeof p.iphone_carregando === "boolean" ? p.iphone_carregando : null,
      iphoneConexao: typeof p.iphone_conexao === "string" ? p.iphone_conexao : null,
      solEstado,
      proximoPorDoSol: typeof s?.proximo_por_do_sol === "string" ? s.proximo_por_do_sol : null,
      proximoNascerDoSol: typeof s?.proximo_nascer_do_sol === "string" ? s.proximo_nascer_do_sol : null,
    };
  }
  const pessoa = haStates?.["person.morador"] || haStates?.["device_tracker.smartphone_principal"];
  const rawPres = typeof pessoa?.state === "string" ? pessoa.state.toLowerCase() : null;
  const emCasa =
    rawPres === "home" ? true : rawPres && rawPres !== "unknown" && rawPres !== "unavailable" ? false : null;
  const batRaw = Number(haStates?.["sensor.smartphone_principal_battery_level"]?.state);
  const batPct = Number.isFinite(batRaw) && batRaw >= 0 && batRaw <= 100 ? Math.round(batRaw) : null;
  const solRaw = String(haStates?.["sun.sun"]?.state || "").toLowerCase();
  const solEstado =
    solRaw === "above_horizon" ? "dia" : solRaw === "below_horizon" ? "noite" : "desconhecido";
  return {
    ...DEFAULT_PRESENCE_STATE,
    emCasa,
    estado: emCasa === true ? "em_casa" : emCasa === false ? "fora" : "desconhecido",
    iphoneBateriaPct: batPct,
    solEstado,
  };
}

export function mapModoCinema(central?: Record<string, any> | null): CinemaModeState {
  const mc = central?.modo_cinema;
  if (!mc || typeof mc !== "object") return DEFAULT_CINEMA_MODE_STATE;
  return {
    habilitado: Boolean(mc.habilitado),
    ativoAgora: Boolean(mc.ativo_agora),
    suspensoManual: Boolean(mc.suspenso_manual),
    brilhoCinemaPct: typeof mc.brilho_cinema_pct === "number" ? Math.round(mc.brilho_cinema_pct) : 15,
    kelvinCinema: typeof mc.kelvin_cinema === "number" ? Math.round(mc.kelvin_cinema) : 2700,
    restaurarAoPausar: mc.restaurar_ao_pausar !== false,
    somenteANoite: Boolean(mc.somente_a_noite),
    ultimoMotivo: typeof mc.ultimo_motivo === "string" ? mc.ultimo_motivo : null,
  };
}

const COPILOTO_META: Array<[string, string, string]> = [
  ["cpu_power_w", "Potência CPU", "W"],
  ["cpu_clock_mhz", "Clock CPU", "MHz"],
  ["gpu_hotspot_c", "Hot Spot GPU", "°C"],
  ["gpu_power_w", "Potência GPU", "W"],
  ["gpu_clock_mhz", "Clock GPU", "MHz"],
  ["gpu_fan_pct", "Cooler GPU", "%"],
  ["gpu_fan_rpm", "Rotação Cooler", "RPM"],
  ["disco_atividade_pct", "Atividade SSD", "%"],
  ["disco_saude_pct", "Saúde SSD", "%"],
];

function mapCopilotoMedidas(med: Record<string, any> | undefined): CopilotoMedida[] {
  if (!med || typeof med !== "object") return [];
  const out: CopilotoMedida[] = [];
  for (const [chave, rotulo, unidade] of COPILOTO_META) {
    const val = med[chave];
    if (typeof val !== "number" || !Number.isFinite(val)) continue;
    let nivel: CopilotoMedida["nivel"] = "ok";
    if (chave === "gpu_hotspot_c") {
      if (val >= 95) nivel = "critico";
      else if (val >= 85) nivel = "aviso";
    }
    out.push({
      chave,
      rotulo,
      valor: unidade === "W" ? Number(val.toFixed(1)) : Math.round(val),
      unidade,
      nivel,
    });
  }
  return out;
}

const SCOPE_POR_CATEGORIA: Record<MemoryCategory, LunaMemoryItem["scope"]> = {
  preferencia: "Preferência",
  rotina: "Rotina",
  fato: "Fato",
  projeto: "Projeto",
  seguranca: "Segurança",
};

export function mapPlataformaSnapshot(
  snap: Record<string, any>,
  prevComputers: ComputerNode[]
): {
  computers: ComputerNode[];
  stacks: DockerStackItem[] | null;
  agenda: AgendaItem[] | null;
  memories: LunaMemoryItem[] | null;
  auditEvents: AuditEventItem[] | null;
  alertRules: AlertRuleItem[] | null;
  backupHa: BackupHaStatus | null;
  logTargets: string[] | null;
} {
  const host = snap.host || {};
  const pc = snap.computadores?.pc_principal || {};
  const pcMed = pc.medidas || {};
  const discoRoot = Array.isArray(host.discos)
    ? host.discos.find((d: any) => d.montagem === "/") || host.discos[0]
    : null;

  const energiaPc = mapEnergyStatus(snap.energia?.pc_principal);
  const energiaHl = mapEnergyStatus(snap.energia?.homelab);

  const computers = prevComputers.map((node) => {
    if (node.id === "servidor-homelab") {
      const online = snap.disponivel === true;
      const cpu = typeof host.cpu_pct === "number" ? Math.round(host.cpu_pct) : node.cpu;
      const ram = typeof host.ram_pct === "number" ? Math.round(host.ram_pct) : node.ram;
      const disk = typeof discoRoot?.uso_pct === "number" ? Math.round(discoRoot.uso_pct) : node.secondaryValue;
      const temp = typeof host.temp_cpu_c === "number" ? Math.round(host.temp_cpu_c) : node.temp;
      const status: ComputerNode["status"] =
        energiaHl?.estado === "agendado" ? "shutting-down" : online ? "online" : "offline";
      return {
        ...node,
        status,
        cpu,
        ram,
        secondaryValue: disk,
        temp,
        uptime: online ? formatUptimeSec(host.uptime_s) : "Sem coleta",
        cpuHistory:
          node.cpuHistory.length > 2
            ? [...node.cpuHistory.slice(1), cpu]
            : [...node.cpuHistory, cpu].slice(-12),
        ramHistory:
          node.ramHistory.length > 2
            ? [...node.ramHistory.slice(1), ram]
            : [...node.ramHistory, ram].slice(-12),
        tempHistory:
          node.tempHistory.length > 2
            ? [...node.tempHistory.slice(1), temp]
            : [...node.tempHistory, temp].slice(-12),
        energy: energiaHl,
      };
    }

    if (node.id === "pc-principal") {
      const online = pc.estado === "online";
      const cpu = typeof pcMed.cpu_pct === "number" ? Math.round(pcMed.cpu_pct) : node.cpu;
      const ram = typeof pcMed.ram_pct === "number" ? Math.round(pcMed.ram_pct) : node.ram;
      const gpu = typeof pcMed.gpu_pct === "number" ? Math.round(pcMed.gpu_pct) : node.secondaryValue;
      const temp = typeof pcMed.temp_cpu_c === "number" ? Math.round(pcMed.temp_cpu_c) : node.temp;
      const status: ComputerNode["status"] =
        energiaPc?.estado === "agendado" ? "shutting-down" : online ? "online" : "offline";
      return {
        ...node,
        status,
        cpu,
        ram,
        secondaryValue: gpu,
        temp,
        uptime: online ? "Online" : "Offline",
        cpuHistory:
          node.cpuHistory.length > 2
            ? [...node.cpuHistory.slice(1), cpu]
            : [...node.cpuHistory, cpu].slice(-12),
        ramHistory:
          node.ramHistory.length > 2
            ? [...node.ramHistory.slice(1), ram]
            : [...node.ramHistory, ram].slice(-12),
        tempHistory:
          node.tempHistory.length > 2
            ? [...node.tempHistory.slice(1), temp]
            : [...node.tempHistory, temp].slice(-12),
        energy: energiaPc,
        copilotoMedidas: online ? mapCopilotoMedidas(pc.copiloto?.medidas) : [],
        alertasTermicos: online && Array.isArray(pc.copiloto?.alertas_termicos)
          ? pc.copiloto.alertas_termicos.map((a: unknown) => String(a))
          : [],
        vramUsadaMb: online ? numOrNull(pcMed.vram_usada_mb) : null,
        vramTotalMb: online ? numOrNull(pcMed.vram_total_mb) : null,
        tempGpu: online ? numOrNull(pcMed.temp_gpu_c) : null,
        tempDisco: online ? numOrNull(pcMed.temp_disco_c) : null,
      };
    }

    return node;
  });

  const allowedContainers = new Set<string>(
    Array.isArray(snap.permissoes?.containers)
      ? snap.permissoes.containers.map((c: unknown) => String(c))
      : []
  );

  const stacks: DockerStackItem[] | null = Array.isArray(host.containers)
    ? host.containers.map((c: any) => {
        const id = String(c.nome || c.id || Math.random());
        return {
          id,
          name: String(c.nome || "Container"),
          category: classifyContainerCategory(String(c.nome || "")),
          status:
            c.estado === "running"
              ? "ativo"
              : c.estado === "restarting"
              ? "reiniciando"
              : "parado",
          uptime: c.saude === "healthy" ? "Saudável" : String(c.estado || "—"),
          memoryMb:
            typeof c.memoria_bytes === "number" ? Math.round(c.memoria_bytes / (1024 * 1024)) : 0,
          canControl: allowedContainers.has(id),
        };
      })
    : null;

  const op = snap.operacional || {};
  const agenda: AgendaItem[] | null = Array.isArray(op.tarefas)
    ? op.tarefas.map((t: any) => ({
        id: String(t.id),
        title: String(t.titulo || "Tarefa"),
        timeLabel: formatAgendaTimeLabel(t),
        category:
          t.tipo === "alarme" || t.tipo === "lembrete"
            ? "Alerta"
            : t.recorrencia && t.recorrencia !== "nenhuma"
            ? "Rotina"
            : "Casa",
        completed: t.estado === "concluida" || t.estado === "cancelada",
        tipo: t.tipo,
        recorrencia: t.recorrencia,
        estado: typeof t.estado === "string" ? t.estado : "pendente",
        quando: typeof t.quando === "number" ? t.quando : null,
      }))
    : null;

  const memories: LunaMemoryItem[] | null = Array.isArray(op.memorias)
    ? op.memorias.map((m: any) => {
        const rawCat = String(m.categoria || "preferencia") as MemoryCategory;
        const category: MemoryCategory = rawCat in SCOPE_POR_CATEGORIA ? rawCat : "preferencia";
        const ativa = m.ativa !== false;
        return {
          id: String(m.id),
          fact: String(m.texto || ""),
          scope: SCOPE_POR_CATEGORIA[category],
          category,
          authorized: ativa,
          updatedAt: m.atualizado_em
            ? formatEpochTime(m.atualizado_em)
            : ativa
            ? "Autorizada"
            : "Pausada",
        };
      })
    : null;

  const combinedEvents: AuditEventItem[] = [
    ...(Array.isArray(op.auditoria)
      ? op.auditoria.map((a: any, idx: number) => ({
          id: `aud-${a.id ?? idx}`,
          timestamp: formatEpochTime(a.instante),
          category: "Sistema" as const,
          title: String(a.acao || "Ação operacional"),
          detail: `${a.alvo ?? ""} · ${a.resultado ?? ""}`.trim(),
          actor: "Você" as const,
        }))
      : []),
    ...(Array.isArray(op.incidentes)
      ? op.incidentes.map((inc: any, idx: number) => ({
          id: `inc-${inc.id ?? idx}`,
          timestamp: formatEpochTime(inc.instante),
          category: "Sistema" as const,
          title: String(inc.codigo || "Incidente"),
          detail: String(inc.detalhe || ""),
          actor: "Automação" as const,
        }))
      : []),
    ...(Array.isArray(snap.eventos)
      ? snap.eventos.map((ev: any, idx: number) => ({
          id: `ev-${ev.id ?? idx}`,
          timestamp: formatEpochTime(ev.instante),
          category: "Luna" as const,
          title: String(ev.tipo || "Evento da Luna"),
          detail: String(ev.origem || ""),
          actor: "Luna" as const,
        }))
      : []),
  ].slice(0, 60);

  const METRICAS_VALIDAS = new Set<string>([
    "cpu_pct", "ram_pct", "disco_pct", "temp_cpu_c", "gpu_temp_c",
  ]);
  const alertRules: AlertRuleItem[] | null = Array.isArray(op.regras)
    ? op.regras.map((r: any) => ({
        id: String(r.id),
        nome: String(r.nome || "Regra"),
        metrica: (METRICAS_VALIDAS.has(String(r.metrica)) ? String(r.metrica) : "cpu_pct") as AlertMetric,
        limiar: typeof r.limiar === "number" ? r.limiar : 0,
        cooldown: typeof r.cooldown === "number" ? r.cooldown : 300,
        versao: typeof r.versao === "number" ? r.versao : 1,
        versaoValidada: typeof r.versao_validada === "number" ? r.versao_validada : null,
        ativa: Boolean(r.ativa),
        ultimaExecucao: typeof r.ultima_execucao === "number" ? r.ultima_execucao : null,
      }))
    : null;

  const backupHa: BackupHaStatus | null =
    host.backup_ha && typeof host.backup_ha === "object"
      ? {
          disponivel: Boolean(host.backup_ha.disponivel),
          confirmado: host.backup_ha.confirmado,
          instante: numOrNull(host.backup_ha.instante),
          arquivo: typeof host.backup_ha.arquivo === "string" ? host.backup_ha.arquivo : undefined,
          tamanho_bytes: numOrNull(host.backup_ha.tamanho_bytes),
          arquivos_incluidos: numOrNull(host.backup_ha.arquivos_incluidos),
          sha256_curto: typeof host.backup_ha.sha256_curto === "string" ? host.backup_ha.sha256_curto : undefined,
          escopo: typeof host.backup_ha.escopo === "string" ? host.backup_ha.escopo : undefined,
        }
      : null;

  const logTargets: string[] | null = Array.isArray(snap.permissoes?.logs)
    ? snap.permissoes.logs.map((x: unknown) => String(x)).filter(Boolean)
    : null;

  return {
    computers,
    stacks,
    agenda,
    memories,
    auditEvents: combinedEvents.length > 0 ? combinedEvents : null,
    alertRules,
    backupHa,
    logTargets,
  };
}

export type CallWsFn = (acao: string, dados?: Record<string, unknown>) => Promise<any>;

export async function callTarefasCompat(
  callPlataforma: CallWsFn,
  action: "criar" | "concluir" | "cancelar" | "listar",
  opts: { id?: string; input?: AgendaCreateInput } = {}
): Promise<any> {
  const operacaoPayload: Record<string, unknown> = { operacao: action };
  const acaoPayload: Record<string, unknown> = { acao: action };

  if (action === "criar" && opts.input) {
    operacaoPayload.titulo = opts.input.titulo;
    operacaoPayload.tipo = opts.input.tipo;
    acaoPayload.titulo = opts.input.titulo;
    acaoPayload.tipo = opts.input.tipo;
    if (opts.input.tipo === "temporizador" && typeof opts.input.segundos === "number") {
      operacaoPayload.segundos = opts.input.segundos;
      acaoPayload.segundos = opts.input.segundos;
    } else {
      if (opts.input.quando) {
        operacaoPayload.quando = opts.input.quando;
        acaoPayload.quando = opts.input.quando;
      }
      if (opts.input.recorrencia) {
        operacaoPayload.recorrencia = opts.input.recorrencia;
        acaoPayload.recorrencia = opts.input.recorrencia;
      }
    }
  } else if ((action === "concluir" || action === "cancelar") && opts.id) {
    operacaoPayload.id = opts.id;
    acaoPayload.identificador = opts.id;
  }

  try {
    const res = await callPlataforma("tarefas", operacaoPayload);
    if (res && res.ok !== false) return res;
  } catch {
    // Fallback below if backend expects `acao` / `identificador`
  }
  return callPlataforma("tarefas", acaoPayload);
}
