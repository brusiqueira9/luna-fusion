import {
  AuthData,
  Connection,
  HassConfig,
  HassEntities,
  HassServiceTarget,
  HassUser,
  MessageBase,
  UnsubscribeFunc,
  createConnection,
  getAuth,
  getStates,
  getUser,
  subscribeConfig,
  subscribeEntities,
} from "home-assistant-js-websocket";

export type EstadoConexaoVertical =
  | "entrar"
  | "conectando"
  | "conectado"
  | "desconectado"
  | "erro";

export interface HassBridge {
  connection?: Connection;
  states: HassEntities;
  config?: HassConfig;
  user?: HassUser;
  estadosAtualizadosEm: number;
  callWS: <T = any>(mensagem: MessageBase) => Promise<T>;
  callService: (
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>,
    target?: HassServiceTarget,
    returnResponse?: boolean
  ) => Promise<unknown>;
}

const CHAVE_TOKEN = "luna-vertical:autenticacao";
const CHAVE_LEMBRAR = "luna-vertical:lembrar";
const PRAZO_MS = 15000;

function comPrazo<T>(promessa: Promise<T>, ms = PRAZO_MS): Promise<T> {
  let limite: number | undefined;
  return Promise.race([
    promessa,
    new Promise<T>((_, rejeitar) => {
      limite = window.setTimeout(() => rejeitar(new Error("Prazo excedido")), ms);
    }),
  ]).finally(() => {
    if (limite !== undefined) window.clearTimeout(limite);
  });
}

function temRetornoAutenticacao(): boolean {
  try {
    const p = new URL(window.location.href).searchParams;
    return p.get("auth_callback") === "1" && Boolean(p.get("code"));
  } catch {
    return false;
  }
}

export class ClienteVertical {
  public hass: HassBridge;
  private aoEstado: (evento: {
    estado: EstadoConexaoVertical;
    mensagem: string;
    hass: HassBridge;
  }) => void;
  private aoEntidades?: (states: HassEntities) => void;
  private connection?: Connection;
  private cancelarEntities?: UnsubscribeFunc;
  private cancelarConfig?: UnsubscribeFunc;
  private vigiaTimer?: number;
  private encerrado = false;
  private vigiando = false;
  private ignorarHassTokens = false;

  constructor(
    aoEstado: (evento: {
      estado: EstadoConexaoVertical;
      mensagem: string;
      hass: HassBridge;
    }) => void,
    aoEntidades?: (states: HassEntities) => void
  ) {
    this.aoEstado = aoEstado;
    this.aoEntidades = aoEntidades;
    this.hass = {
      connection: undefined,
      states: {},
      config: undefined,
      user: undefined,
      estadosAtualizadosEm: 0,
      callWS: <T = any>(mensagem: MessageBase) => {
        if (!this.connection) {
          return Promise.reject(new Error("Conexão Home Assistant indisponível"));
        }
        return this.connection.sendMessagePromise<T>(mensagem);
      },
      callService: (
        domain: string,
        service: string,
        serviceData: Record<string, unknown> = {},
        target?: HassServiceTarget,
        returnResponse?: boolean
      ) => {
        if (!this.connection) {
          return Promise.reject(new Error("Conexão Home Assistant indisponível"));
        }
        return this.connection.sendMessagePromise({
          type: "call_service",
          domain,
          service,
          service_data: serviceData,
          ...(target ? { target } : {}),
          ...(returnResponse ? { return_response: true } : {}),
        });
      },
    };
  }

  private carregarTokens(): AuthData | undefined {
    const chaves = this.ignorarHassTokens ? [CHAVE_TOKEN] : [CHAVE_TOKEN, "hassTokens"];
    for (const chave of chaves) {
      for (const alvo of [localStorage, sessionStorage]) {
        try {
          const bruto = alvo.getItem(chave);
          if (bruto) return JSON.parse(bruto) as AuthData;
        } catch {
          // armazenamento indisponível ou JSON inválido
        }
      }
    }
    return undefined;
  }

  private salvarTokens(dados: AuthData | null): void {
    try {
      if (dados === null) {
        localStorage.removeItem(CHAVE_TOKEN);
        sessionStorage.removeItem(CHAVE_TOKEN);
        return;
      }
      const lembrar = localStorage.getItem(CHAVE_LEMBRAR) !== "0";
      (lembrar ? localStorage : sessionStorage).setItem(
        CHAVE_TOKEN,
        JSON.stringify(dados)
      );
    } catch {
      // segue apenas em memória
    }
  }

  private publicarGlobal(): void {
    (window as any).__LUNA_HASS__ = this.hass;
  }

  private emitir(estado: EstadoConexaoVertical, mensagem: string): void {
    this.publicarGlobal();
    if (!this.encerrado) {
      this.aoEstado({ estado, mensagem, hass: this.hass });
    }
  }

  private onDesconectar = (): void => {
    this.emitir("desconectado", "Reconectando…");
  };

  private onReconectar = (): void => {
    void this.atualizarIdentidade().then(() => {
      this.emitir("conectado", "Online");
    });
  };

  async iniciar(): Promise<boolean> {
    if (!this.carregarTokens() && !temRetornoAutenticacao()) {
      this.emitir("entrar", "Entre com sua conta administrativa do Home Assistant.");
      return false;
    }
    return this.conectar(false);
  }

  async entrar(lembrar = true): Promise<boolean> {
    try {
      localStorage.setItem(CHAVE_LEMBRAR, lembrar ? "1" : "0");
    } catch {
      // ignore
    }
    return this.conectar(true);
  }

  private async conectar(redirecionar: boolean): Promise<boolean> {
    this.emitir("conectando", "Conectando ao Home Assistant…");
    try {
      const auth = await getAuth({
        hassUrl: window.location.origin,
        limitHassInstance: true,
        loadTokens: async () => this.carregarTokens(),
        saveTokens: (dados) => this.salvarTokens(dados),
      });
      if (this.encerrado) return false;

      this.connection = await comPrazo(
        createConnection({ auth, setupRetry: 0, connectTimeout: 10000 })
      );
      this.hass.connection = this.connection;
      this.publicarGlobal();

      this.connection.addEventListener("disconnected", this.onDesconectar);
      this.connection.addEventListener("ready", this.onReconectar);

      await this.atualizarIdentidade();

      this.cancelarEntities = subscribeEntities(this.connection, (estados) => {
        this.hass.states = estados;
        this.hass.estadosAtualizadosEm = Date.now();
        this.publicarGlobal();
        this.aoEntidades?.(estados);
      });

      this.cancelarConfig = subscribeConfig(this.connection, (cfg) => {
        this.hass.config = cfg;
        this.publicarGlobal();
      });

      if (this.vigiaTimer !== undefined) {
        window.clearInterval(this.vigiaTimer);
      }
      this.vigiaTimer = window.setInterval(() => void this.vigiar(), 30000);

      if (temRetornoAutenticacao()) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.hash
        );
      }
      this.emitir("conectado", "Online");
      return true;
    } catch {
      if (redirecionar && !this.carregarTokens()) {
        return false;
      }
      this.ignorarHassTokens = true;
      this.salvarTokens(null);
      this.emitir(
        "erro",
        "Não foi possível autenticar. Clique em Entrar para tentar novamente."
      );
      return false;
    }
  }

  private async atualizarIdentidade(): Promise<void> {
    if (!this.connection) return;
    const [usuario, estados] = await comPrazo(
      Promise.all([getUser(this.connection), getStates(this.connection)])
    );
    if (usuario?.is_admin !== true) {
      throw new Error("Conta administrativa obrigatória");
    }
    this.hass.user = usuario;
    this.hass.states = Object.fromEntries(
      estados.map((item) => [item.entity_id, item])
    );
    this.hass.estadosAtualizadosEm = Date.now();
    this.publicarGlobal();
    this.aoEntidades?.(this.hass.states);
  }

  private async vigiar(): Promise<void> {
    if (this.encerrado || this.vigiando || !this.connection) return;
    this.vigiando = true;
    try {
      await comPrazo(this.connection.ping(), 8000);
      if (Date.now() - this.hass.estadosAtualizadosEm > 45000) {
        const estados = await comPrazo(getStates(this.connection), 10000);
        this.hass.states = Object.fromEntries(
          estados.map((item) => [item.entity_id, item])
        );
        this.hass.estadosAtualizadosEm = Date.now();
        this.publicarGlobal();
        this.aoEntidades?.(this.hass.states);
      }
    } catch {
      this.onDesconectar();
      this.connection.reconnect(true);
    } finally {
      this.vigiando = false;
    }
  }

  destruir(): void {
    this.encerrado = true;
    if (this.vigiaTimer !== undefined) {
      window.clearInterval(this.vigiaTimer);
      this.vigiaTimer = undefined;
    }
    this.cancelarEntities?.();
    this.cancelarConfig?.();
    this.connection?.removeEventListener("disconnected", this.onDesconectar);
    this.connection?.removeEventListener("ready", this.onReconectar);
    this.connection?.close();
  }
}
