export type TabId =
  | "visao-geral"
  | "quarto-luz"
  | "cinema-tv"
  | "computadores"
  | "servicos-agenda";

export type SceneId = "cinema" | "relaxar" | "leitura" | "dormir";

export interface BedroomLightState {
  name: string;
  model: string;
  isOn: boolean;
  brightness: number; // 0 to 100
  lastOnBrightness: number;
  kelvin: number; // 2700 to 6500
  colorMode: "kelvin" | "color";
  colorHex: string;
  hue: number; // 0 to 360
  saturation: number; // 0 to 100
}

export type LightFavoriteSwatch =
  | { kind: "rgb"; rgb: [number, number, number]; hex: string; label: string }
  | { kind: "kelvin"; kelvin: number; hex: string; label: string };

export interface ScenePreset {
  id: SceneId;
  name: string;
  subtitle: string;
  brightness: number;
  isOn: boolean;
  kelvin: number;
  colorMode: "kelvin" | "color";
  colorHex: string;
}

export interface MediaItem {
  id: string;
  title: string;
  subtitle: string;
  source: "Jellyfin" | "BrazucaPlay" | "Kodi";
  genre: string;
  year: string;
  durationSec: number;
  positionSec: number;
  imageUrl: string;
  accentTone: string;
  mediaType?: "filme" | "serie";
  estado?: string;
  origem?: string;
  retomavel?: boolean;
  atualizadoEm?: number | string;
  sinopse?: string;
  avaliacao?: number | null;
}

export interface CatalogSearchItem {
  id: string;
  tipo: "filme" | "serie";
  titulo: string;
  titulo_original?: string;
  ano?: number | string;
  generos?: string[];
  avaliacao?: number | null;
  sinopse?: string;
  fonte: string;
  capa_url?: string;
}

export interface MediaPreparationOption {
  indice: number;
  titulo: string;
  ano?: number;
  temporada?: number;
  episodio?: number;
}

export interface MediaPreparationResponse {
  estado: string;
  confirmado?: boolean;
  resposta?: string;
  opcoes?: MediaPreparationOption[];
  revisao?: {
    id: string;
    tipo: "filme" | "serie";
    titulo: string;
    temporada?: number;
    episodio?: number;
    expira_em?: number;
  };
}

export interface MediaPlayerState {
  activeId: string;
  isPlaying: boolean;
  volume: number; // 0 to 100
  muted: boolean;
  positionSec: number;
}

export interface EnergyTargetStatus {
  disponivel: boolean;
  habilitada: boolean;
  estado: string;
  agendado_em?: number | null;
  cancelavel?: boolean;
  simulacao_disponivel?: boolean;
}

export interface ComputerNode {
  id: "pc-principal" | "servidor-homelab";
  name: string;
  os: string;
  specs: string;
  status: "online" | "shutting-down" | "offline";
  cpu: number;
  ram: number;
  secondaryLabel: "GPU" | "Disco";
  secondaryValue: number;
  temp: number;
  uptime: string;
  cpuHistory: number[];
  ramHistory: number[];
  tempHistory: number[];
  energy?: EnergyTargetStatus | null;
  copilotoMedidas?: CopilotoMedida[];
  alertasTermicos?: string[];
  vramUsadaMb?: number | null;
  vramTotalMb?: number | null;
  tempGpu?: number | null;
  tempDisco?: number | null;
}

export interface DockerStackItem {
  id: string;
  name: string;
  category: "Mídia" | "Automação" | "Rede & Segurança" | "Observabilidade" | "IA";
  status: "ativo" | "reiniciando" | "parado";
  uptime: string;
  memoryMb: number;
  canControl?: boolean;
}

export interface AgendaItem {
  id: string;
  title: string;
  timeLabel: string;
  category: "Casa" | "Rotina" | "Alerta";
  completed: boolean;
  tipo?: "tarefa" | "lembrete" | "alarme" | "temporizador";
  recorrencia?: "nenhuma" | "diaria" | "semanal";
  estado?: string;
  quando?: number | null;
}

export interface AgendaCreateInput {
  titulo: string;
  tipo: "tarefa" | "lembrete" | "alarme" | "temporizador";
  quando?: string;
  segundos?: number;
  recorrencia?: "nenhuma" | "diaria" | "semanal";
}

export type MemoryCategory = "preferencia" | "rotina" | "fato" | "projeto" | "seguranca";

export interface LunaMemoryItem {
  id: string;
  fact: string;
  scope: "Preferência" | "Rotina" | "Fato" | "Projeto" | "Segurança";
  category?: MemoryCategory;
  authorized: boolean;
  updatedAt: string;
}

export interface AuditEventItem {
  id: string;
  timestamp: string;
  category: "Iluminação" | "Cinema" | "Computadores" | "Luna" | "Sistema";
  title: string;
  detail: string;
  actor: "Você" | "Luna" | "Automação";
}

export interface WeatherHour {
  time: string;
  temp: number;
  code: number;
}

export interface WeatherDay {
  date: string;
  dayLabel: string;
  max: number;
  min: number;
  rainChance: number;
  code: number;
}

export interface WeatherData {
  city: string;
  region: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  conditionLabel: string;
  source: string;
  hourly: WeatherHour[];
  daily: WeatherDay[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  actionSummaries?: string[];
}

export interface LunaActionPayload {
  name: string;
  args: Record<string, unknown>;
}
export interface PresenceState {
  emCasa: boolean | null;
  estado: "em_casa" | "fora" | "desconhecido";
  fonte: string | null;
  iphoneBateriaPct: number | null;
  iphoneCarregando: boolean | null;
  iphoneConexao: string | null;
  solEstado: "dia" | "noite" | "desconhecido";
  proximoPorDoSol: string | null;
  proximoNascerDoSol: string | null;
}

export interface CinemaModeState {
  habilitado: boolean;
  ativoAgora: boolean;
  suspensoManual: boolean;
  brilhoCinemaPct: number;
  kelvinCinema: number;
  restaurarAoPausar: boolean;
  somenteANoite: boolean;
  ultimoMotivo: string | null;
}

export interface CopilotoMedida {
  chave: string;
  rotulo: string;
  valor: number;
  unidade: string;
  nivel?: "ok" | "aviso" | "critico";
}

export type AlertMetric = "cpu_pct" | "ram_pct" | "disco_pct" | "temp_cpu_c" | "gpu_temp_c";

export interface AlertRuleItem {
  id: string;
  nome: string;
  metrica: AlertMetric;
  limiar: number;
  cooldown: number;
  versao: number;
  versaoValidada: number | null;
  ativa: boolean;
  ultimaExecucao: number | null;
}

export interface BackupHaStatus {
  disponivel: boolean;
  confirmado?: boolean;
  instante?: number | null;
  arquivo?: string;
  tamanho_bytes?: number | null;
  arquivos_incluidos?: number | null;
  sha256_curto?: string;
  escopo?: string;
}
