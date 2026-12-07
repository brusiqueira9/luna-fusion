import { useCallback } from "react";
import {
  AgendaCreateInput,
  AlertMetric,
  AuditEventItem,
  CatalogSearchItem,
  CinemaModeState,
  ComputerNode,
  MediaItem,
  MediaPlayerState,
  MediaPreparationResponse,
} from "../types/home";
import {
  CallWsFn,
  callTarefasCompat,
  inferMediaType,
  normalizeMediaSource,
  sanitizeImageUrl,
} from "../utils/lunaSync";

interface UseLunaActionsOptions {
  demo: boolean;
  getHass: () => any;
  callCentral: CallWsFn;
  callPlataforma: CallWsFn;
  activeMedia: MediaItem | null;
  setPlayer: React.Dispatch<React.SetStateAction<MediaPlayerState>>;
  setComputers: React.Dispatch<React.SetStateAction<ComputerNode[]>>;
  pushAuditLocal: (
    category: AuditEventItem["category"],
    title: string,
    detail: string,
    actor?: AuditEventItem["actor"]
  ) => void;
  syncCentral: () => Promise<void>;
  syncPlataforma: () => Promise<void>;
  syncHistoricoMidia: () => Promise<void>;
}

export function useLunaActions({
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
}: UseLunaActionsOptions) {
  const handleSearchCatalog = useCallback(
    async (params: {
      consulta?: string;
      tipo?: "filme" | "serie" | "todos";
      fonte?: "todos" | "jellyfin" | "brazuca";
      genero?: string;
      limite?: number;
    }): Promise<CatalogSearchItem[]> => {
      const resp = await callCentral("midia", {
        operacao: "pesquisar_catalogo",
        ...(params.consulta ? { consulta: params.consulta } : {}),
        ...(params.tipo ? { tipo: params.tipo } : {}),
        ...(params.fonte ? { fonte: params.fonte } : {}),
        ...(params.genero ? { genero: params.genero } : {}),
        limite: params.limite ?? 24,
      });
      const itens = Array.isArray(resp?.itens) ? resp.itens : [];
      return itens.map((item: any, idx: number) => ({
        id: String(item.id ?? `cat-${idx}`),
        tipo: item.tipo === "serie" ? "serie" : "filme",
        titulo: String(item.titulo || "Título"),
        titulo_original:
          typeof item.titulo_original === "string" ? item.titulo_original : undefined,
        ano: item.ano,
        generos: Array.isArray(item.generos) ? item.generos.map(String) : undefined,
        avaliacao: typeof item.avaliacao === "number" ? item.avaliacao : null,
        sinopse: typeof item.sinopse === "string" ? item.sinopse : undefined,
        fonte: String(item.fonte || "jellyfin"),
        capa_url: sanitizeImageUrl(item.capa_url ?? item.capa),
      }));
    },
    [callCentral]
  );

  const handlePrepareMedia = useCallback(
    async (
      item: { tipo: "filme" | "serie"; titulo: string; fonte?: string },
      opts?: { escolha?: number; temporada?: number; episodio?: number; confirmar?: boolean }
    ): Promise<MediaPreparationResponse | null> => {
      const fonteNormalizada =
        item.fonte === "jellyfin" || item.fonte === "brazuca" ? item.fonte : undefined;
      try {
        if (item.tipo === "filme") {
          const msg = opts?.confirmar
            ? "sim"
            : opts?.escolha !== undefined
              ? String(opts.escolha)
              : item.titulo;
          const dadosFilme: Record<string, unknown> = {
            operacao: "preparar_filme",
            mensagem: msg,
          };
          if (fonteNormalizada && !opts?.confirmar && opts?.escolha === undefined) {
            dadosFilme.fonte = fonteNormalizada;
          }
          return await callCentral("midia", dadosFilme);
        }
        const dados: Record<string, unknown> = {
          operacao: "preparar_serie",
          acao: "selecionar",
        };
        if (opts?.escolha !== undefined) {
          dados.escolha = opts.escolha;
        } else if (opts?.temporada === undefined && opts?.episodio === undefined && !opts?.confirmar) {
          dados.titulo = item.titulo;
          if (fonteNormalizada) {
            dados.fonte = fonteNormalizada;
          }
        }
        if (opts?.temporada !== undefined) dados.temporada = opts.temporada;
        if (opts?.episodio !== undefined) dados.episodio = opts.episodio;
        return await callCentral("midia", dados);
      } catch {
        return {
          estado: "resultado_incerto",
          confirmado: false,
          resposta: "Não foi possível comunicar com o servidor para preparar este título.",
        };
      }
    },
    [callCentral]
  );

  const handleExecuteMedia = useCallback(
    async (revisaoId: string, titulo: string): Promise<{ ok: boolean; resposta?: string }> => {
      try {
        const res = await callCentral("midia", { operacao: "executar", revisao_id: revisaoId });
        const ok = Boolean(res?.confirmado || res?.estado === "reproducao_confirmada");
        if (ok) {
          setPlayer((prev) => ({ ...prev, isPlaying: true }));
          pushAuditLocal("Cinema", `${titulo} reproduzindo na TV`, "Confirmado via Kodi");
          void syncCentral();
          void syncHistoricoMidia();
        }
        return { ok, resposta: res?.resposta };
      } catch {
        return { ok: false, resposta: "Não recebi confirmação da reprodução no Kodi." };
      }
    },
    [callCentral, pushAuditLocal, setPlayer, syncCentral, syncHistoricoMidia]
  );

  const handleCancelPrepare = useCallback(
    async (revisaoId: string): Promise<void> => {
      try {
        await callCentral("midia", { operacao: "cancelar_preparo", revisao_id: revisaoId });
      } catch {
        // ignore
      }
    },
    [callCentral]
  );

  const handleSelectMedia = useCallback(
    async (item: MediaItem) => {
      setPlayer((prev) => ({
        ...prev,
        activeId: item.id,
        positionSec: item.positionSec,
      }));
      pushAuditLocal("Cinema", `Preparando ${item.title} na TV do Quarto`, `Fonte ${item.source}`);
      if (demo) {
        setPlayer((prev) => ({ ...prev, isPlaying: true }));
        return;
      }
      try {
        const tipo = inferMediaType(item) === "serie" ? "serie" : "filme";
        const prep = await handlePrepareMedia({ tipo, titulo: item.title });
        if (prep?.revisao?.id) {
          await handleExecuteMedia(prep.revisao.id, item.title);
        }
      } catch {
        pushAuditLocal("Cinema", `Não foi possível iniciar ${item.title}`, "Verifique o Kodi na TV");
      }
    },
    [demo, handleExecuteMedia, handlePrepareMedia, pushAuditLocal, setPlayer]
  );

  const handleTogglePlay = useCallback(() => {
    const tipo = activeMedia ? inferMediaType(activeMedia) : "auto";
    const title = activeMedia?.title || "mídia na TV";
    setPlayer((prev) => {
      const nextPlaying = !prev.isPlaying;
      if (!demo) {
        void callCentral("midia", {
          operacao: "controlar",
          tipo,
          acao: nextPlaying ? "retomar" : "pausar",
        }).then(() => syncCentral());
      }
      pushAuditLocal(
        "Cinema",
        nextPlaying ? `Retomando na TV: ${title}` : `Pausando na TV: ${title}`,
        "Comando enviado ao Kodi"
      );
      return { ...prev, isPlaying: nextPlaying };
    });
  }, [activeMedia, callCentral, demo, pushAuditLocal, setPlayer, syncCentral]);

  const handleStopMedia = useCallback(() => {
    const tipo = activeMedia ? inferMediaType(activeMedia) : "auto";
    const title = activeMedia?.title || "TV do Quarto";
    setPlayer((prev) => ({ ...prev, isPlaying: false }));
    if (!demo) {
      void callCentral("midia", {
        operacao: "controlar",
        tipo,
        acao: "parar",
      }).then(() => {
        void syncCentral();
        void syncHistoricoMidia();
      });
    }
    pushAuditLocal("Cinema", `Parando reprodução na TV: ${title}`, "Comando enviado ao Kodi");
  }, [activeMedia, callCentral, demo, pushAuditLocal, setPlayer, syncCentral, syncHistoricoMidia]);

  const handleOpenYouTube = useCallback(async () => {
    pushAuditLocal("Cinema", "Abrindo YouTube na TV do Quarto", "TV Box");
    if (demo) return;
    try {
      await callCentral("midia", { operacao: "youtube" });
      void syncCentral();
    } catch {
      pushAuditLocal("Cinema", "Não foi possível abrir o YouTube", "Verifique a TV Box");
    }
  }, [callCentral, demo, pushAuditLocal, syncCentral]);

  const handleOpenKodi = useCallback(async () => {
    pushAuditLocal("Cinema", "Abrindo Kodi na TV do Quarto", "TV Box");
    if (demo) return;
    const hass = getHass();
    if (hass && typeof hass.callService === "function") {
      try {
        await hass.callService("script", "abrir_kodi_na_tv_do_quarto", {});
        void syncCentral();
      } catch {
        pushAuditLocal("Cinema", "Não foi possível abrir o Kodi", "Verifique a TV Box");
      }
    }
  }, [demo, getHass, pushAuditLocal, syncCentral]);

  const handlePrepareShutdown = useCallback(
    async (id: ComputerNode["id"]) => {
      const alvo = id === "servidor-homelab" ? "homelab" : "pc_principal";
      if (demo) {
        return {
          ok: true,
          identificador: `demo-${alvo}`,
          confirmacao: "Tenho certeza",
          resposta: `Modo demonstração: digite "Tenho certeza" para simular o desligamento.`,
        };
      }
      try {
        const res = await callPlataforma("energia", { etapa: "preparar", alvo });
        return {
          ok: Boolean(res?.ok && res?.identificador),
          identificador: res?.identificador,
          confirmacao: res?.confirmacao || "Tenho certeza",
          resposta: res?.resposta,
        };
      } catch {
        return { ok: false, resposta: "Não foi possível iniciar o desligamento protegido." };
      }
    },
    [callPlataforma, demo]
  );

  const handleConfirmShutdown = useCallback(
    async (id: ComputerNode["id"], identificador: string, confirmacao: string) => {
      if (demo) {
        setComputers((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: "shutting-down" } : c))
        );
        return {
          ok: true,
          resposta: "Modo demonstração: desligamento simulado em 60 segundos.",
          agendadoEm: Date.now() + 60000,
        };
      }
      try {
        const res = await callPlataforma("energia", {
          etapa: "confirmar",
          identificador,
          confirmacao,
        });
        const ok = Boolean(res?.ok || res?.confirmado || res?.estado === "agendado");
        if (ok) {
          setComputers((prev) =>
            prev.map((c) => (c.id === id ? { ...c, status: "shutting-down" } : c))
          );
          pushAuditLocal("Computadores", `Desligamento agendado: ${id}`, "Janela de 60s ativa");
        }
        void syncPlataforma();
        return {
          ok,
          resposta: res?.resposta,
          agendadoEm: typeof res?.agendado_em === "number" ? res.agendado_em : null,
        };
      } catch {
        return { ok: false, resposta: "Falha ao confirmar o desligamento no broker." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, setComputers, syncPlataforma]
  );

  const handleDesistShutdown = useCallback(
    async (_id: ComputerNode["id"], identificador: string) => {
      if (demo) return;
      try {
        await callPlataforma("energia", { etapa: "desistir", identificador });
      } catch {
        // ignore
      }
    },
    [callPlataforma, demo]
  );

  const handleCancelScheduledShutdown = useCallback(
    async (id: ComputerNode["id"]) => {
      const alvo = id === "servidor-homelab" ? "homelab" : "pc_principal";
      if (demo) {
        setComputers((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: "online" } : c))
        );
        return { ok: true, resposta: "Modo demonstração: desligamento cancelado." };
      }
      try {
        const res = await callPlataforma("energia", { etapa: "cancelar", alvo });
        const ok = Boolean(res?.ok || res?.confirmado || res?.estado === "cancelado");
        if (ok) {
          pushAuditLocal("Computadores", `Desligamento cancelado: ${id}`, "Cancelamento confirmado");
        }
        void syncPlataforma();
        return { ok, resposta: res?.resposta };
      } catch {
        return { ok: false, resposta: "Não foi possível cancelar o desligamento." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, setComputers, syncPlataforma]
  );

  const handleWakeComputer = useCallback(
    async (id: ComputerNode["id"]) => {
      if (id !== "pc-principal") {
        return { ok: false, resposta: "Wake-on-LAN disponível apenas para o PC Principal." };
      }
      pushAuditLocal("Computadores", "Enviando Wake-on-LAN para PC Principal", "Rede local");
      if (demo) {
        return { ok: true, resposta: "Modo demonstração: pacote Wake-on-LAN simulado." };
      }
      try {
        const res = await callPlataforma("energia", { etapa: "acordar", alvo: "pc_principal" });
        const ok = Boolean(res?.ok || res?.confirmado);
        void syncPlataforma();
        return {
          ok,
          resposta:
            res?.resposta ||
            (ok ? "Pacote Wake-on-LAN enviado ao PC Principal." : "Wake-on-LAN não confirmado."),
        };
      } catch {
        return { ok: false, resposta: "Falha ao enviar Wake-on-LAN pelo Luna Host." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handlePrepareStackOp = useCallback(
    async (id: string, operacao: "iniciar" | "parar" | "reiniciar") => {
      if (demo) {
        return {
          ok: true,
          identificador: `demo-op-${id}-${operacao}`,
          confirmacao: null,
          resposta: `Modo demonstração: confirmar ${operacao} em ${id}?`,
        };
      }
      try {
        const res = await callPlataforma("operacao", {
          etapa: "preparar",
          tipo: "container",
          alvo: id,
          operacao,
        });
        return {
          ok: Boolean(res?.ok && res?.identificador),
          identificador: res?.identificador,
          confirmacao: res?.confirmacao ?? null,
          resposta: res?.resposta,
        };
      } catch {
        return { ok: false, resposta: "Operação recusada ou container protegido pelo broker." };
      }
    },
    [callPlataforma, demo]
  );

  const handleConfirmStackOp = useCallback(
    async (identificador: string, confirmacao: string | null) => {
      if (demo) {
        return { ok: true, resposta: "Modo demonstração: operação executada." };
      }
      try {
        const res = await callPlataforma("operacao", {
          etapa: "confirmar",
          identificador,
          confirmacao,
        });
        const ok = Boolean(res?.ok || res?.confirmado || res?.estado === "concluida");
        if (ok) {
          pushAuditLocal("Sistema", "Operação em container confirmada", res?.resposta || identificador);
        }
        void syncPlataforma();
        return { ok, resposta: res?.resposta || res?.mensagem };
      } catch {
        return { ok: false, resposta: "Não foi possível confirmar a operação no broker." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleAddAgenda = useCallback(
    async (input: AgendaCreateInput) => {
      if (demo) {
        return { ok: true, resposta: "Modo demonstração: salvo na agenda." };
      }
      try {
        const res = await callTarefasCompat(callPlataforma, "criar", { input });
        const ok = Boolean(res?.tarefa || res?.ok);
        if (ok) {
          pushAuditLocal("Sistema", `Agenda salva: ${input.titulo}`, input.tipo);
          void syncPlataforma();
        }
        return {
          ok,
          resposta: res?.resposta || (ok ? "Salvo na agenda do HomeLab." : "Não confirmado."),
        };
      } catch {
        return { ok: false, resposta: "Erro ao salvar tarefa. Confira o horário e o Luna Host." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleCompleteAgenda = useCallback(
    async (id: string) => {
      if (demo) return { ok: true };
      try {
        const res = await callTarefasCompat(callPlataforma, "concluir", { id });
        const ok = Boolean(res?.tarefa?.estado === "concluida" || res?.ok);
        void syncPlataforma();
        return { ok, resposta: res?.resposta };
      } catch {
        return { ok: false, resposta: "Não foi possível concluir a tarefa." };
      }
    },
    [callPlataforma, demo, syncPlataforma]
  );

  const handleCancelAgenda = useCallback(
    async (id: string) => {
      if (demo) return { ok: true };
      try {
        const res = await callTarefasCompat(callPlataforma, "cancelar", { id });
        const ok = Boolean(res?.tarefa?.estado === "cancelada" || res?.ok);
        void syncPlataforma();
        return { ok, resposta: res?.resposta };
      } catch {
        return { ok: false, resposta: "Não foi possível cancelar a tarefa." };
      }
    },
    [callPlataforma, demo, syncPlataforma]
  );

  const handleUpdateCinemaMode = useCallback(
    async (patch: Partial<Pick<CinemaModeState, "habilitado" | "brilhoCinemaPct" | "kelvinCinema" | "restaurarAoPausar" | "somenteANoite">>) => {
      const dados: Record<string, unknown> = {};
      if (typeof patch.habilitado === "boolean") dados.habilitado = patch.habilitado;
      if (typeof patch.brilhoCinemaPct === "number") dados.brilho_cinema_pct = patch.brilhoCinemaPct;
      if (typeof patch.kelvinCinema === "number") dados.kelvin_cinema = patch.kelvinCinema;
      if (typeof patch.restaurarAoPausar === "boolean") dados.restaurar_ao_pausar = patch.restaurarAoPausar;
      if (typeof patch.somenteANoite === "boolean") dados.somente_a_noite = patch.somenteANoite;
      if (demo) {
        pushAuditLocal("Cinema", "Modo Cinema ajustado (demo)", JSON.stringify(dados));
        return { ok: true, resposta: "Modo Cinema atualizado no modo demonstração." };
      }
      try {
        const res = await callCentral("modo_cinema", dados);
        pushAuditLocal(
          "Cinema",
          patch.habilitado === true
            ? "Modo Cinema Automático habilitado"
            : patch.habilitado === false
            ? "Modo Cinema Automático desabilitado"
            : "Modo Cinema Automático ajustado",
          "Kodi e Luz do Quarto"
        );
        void syncCentral();
        return { ok: Boolean(res?.confirmado !== false), modo_cinema: res?.modo_cinema };
      } catch {
        return { ok: false, resposta: "Não foi possível atualizar o Modo Cinema." };
      }
    },
    [callCentral, demo, pushAuditLocal, syncCentral]
  );

  const handleSaveAlertRule = useCallback(
    async (input: { nome: string; metrica: AlertMetric; limiar: number; cooldown: number }) => {
      if (demo) {
        return { ok: false, resposta: "Regras de alerta reais disponíveis apenas conectado ao HomeLab." };
      }
      try {
        const res = await callPlataforma("regras", {
          operacao: "salvar",
          nome: input.nome.trim(),
          metrica: input.metrica,
          limiar: Math.round(input.limiar),
          cooldown: Math.round(input.cooldown),
        });
        pushAuditLocal("Sistema", "Rascunho de regra salvo", `${input.nome} (${input.metrica})`);
        void syncPlataforma();
        return { ok: Boolean(res?.regra?.id), regra: res?.regra, resposta: "Rascunho criado. Simule antes de ativar." };
      } catch {
        return { ok: false, resposta: "Não foi possível salvar a regra de alerta." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleSimulateAlertRule = useCallback(
    async (id: string, versao: number) => {
      if (demo) {
        return { ok: false, resposta: "Simulação disponível apenas conectado ao HomeLab." };
      }
      try {
        const res = await callPlataforma("regras", { operacao: "simular", id, versao });
        void syncPlataforma();
        const sim = res?.simulacao;
        const valTxt = typeof sim?.valor_atual === "number" ? `${sim.valor_atual}` : "sem amostra recente";
        return {
          ok: Boolean(sim?.valida),
          simulacao: sim,
          resposta: sim?.valida
            ? `Simulação ok (leitura atual: ${valTxt}; ${sim.dispararia ? "dispararia agora" : "dentro do limite"}).`
            : "Simulação concluída.",
        };
      } catch {
        return { ok: false, resposta: "Não foi possível simular a regra." };
      }
    },
    [callPlataforma, demo, syncPlataforma]
  );

  const handleToggleAlertRule = useCallback(
    async (id: string, versao: number, nextActive: boolean) => {
      if (demo) {
        return { ok: false, resposta: "Disponível apenas conectado ao HomeLab." };
      }
      try {
        const res = await callPlataforma("regras", {
          operacao: nextActive ? "ativar" : "desativar",
          id,
          versao,
        });
        pushAuditLocal("Sistema", nextActive ? "Regra de alerta ativada" : "Regra de alerta desativada", id);
        void syncPlataforma();
        return {
          ok: Boolean(res?.regra),
          resposta: nextActive ? "Regra ativada." : "Regra desativada.",
        };
      } catch {
        return {
          ok: false,
          resposta: nextActive
            ? "Simule a versão atual da regra antes de ativar."
            : "Não foi possível desativar a regra.",
        };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleDeleteAlertRule = useCallback(
    async (id: string) => {
      if (demo) {
        return { ok: false, resposta: "Disponível apenas conectado ao HomeLab." };
      }
      try {
        await callPlataforma("regras", { operacao: "excluir", id });
        pushAuditLocal("Sistema", "Regra de alerta removida", id);
        void syncPlataforma();
        return { ok: true, resposta: "Regra excluída." };
      } catch {
        return { ok: false, resposta: "Não foi possível excluir a regra." };
      }
    },
    [callPlataforma, demo, pushAuditLocal, syncPlataforma]
  );

  const handleFetchLogs = useCallback(
    async (alvo: string, filtro = "") => {
      if (demo) {
        return { ok: true, linhas: ["[demo] logs sanitizados disponíveis somente com o Luna Host ativo."], erro: null };
      }
      try {
        const res = await callPlataforma("logs", { alvo, filtro: filtro.slice(0, 80) });
        return {
          ok: Boolean(res?.ok),
          linhas: Array.isArray(res?.linhas) ? res.linhas.map((l: unknown) => String(l)) : [],
          erro: typeof res?.erro === "string" ? res.erro : null,
        };
      } catch {
        return { ok: false, linhas: [], erro: "Falha ao consultar logs do serviço." };
      }
    },
    [callPlataforma, demo]
  );

  const handleRunLunaBackup = useCallback(async () => {
    if (demo) {
      return { ok: false, resposta: "Backup disponível apenas conectado ao HomeLab." };
    }
    try {
      const res = await callPlataforma("backup", { confirmar: true });
      const ok = Boolean(res?.confirmado);
      if (ok) {
        pushAuditLocal("Sistema", "Backup do banco Luna verificado", String(res?.identificador || ""));
        void syncPlataforma();
      }
      return {
        ok,
        resposta: ok
          ? `Backup verificado (${res.identificador || "banco Luna"}).`
          : "Não foi possível confirmar o backup.",
      };
    } catch {
      return { ok: false, resposta: "Erro ao gerar backup do banco Luna." };
    }
  }, [callPlataforma, demo, pushAuditLocal, syncPlataforma]);

  return {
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
    normalizeMediaSource,
  };
}
