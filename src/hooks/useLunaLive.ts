import { useCallback, useEffect, useRef, useState } from "react";
import { ChatMessage } from "../types/home";
import { formatTimeNow } from "../utils/color";

export type VoiceStatus = "idle" | "connecting" | "listening" | "speaking" | "error";

interface UseLunaLiveOptions {
  onMessagesSync?: (messages: ChatMessage[]) => void;
  onToolActivity?: (title: string, detail: string) => void;
}

function getHaInstance(): any {
  const win = window as any;
  if (win.__LUNA_HASS__) return win.__LUNA_HASS__;
  try {
    const haEl = document.querySelector("home-assistant") as any;
    if (haEl?.hass) return haEl.hass;
    const parentHa = window.parent?.document?.querySelector("home-assistant") as any;
    if (parentHa?.hass) return parentHa.hass;
  } catch {
    // cross-frame or standalone
  }
  return null;
}

export function useLunaLive({ onMessagesSync, onToolActivity }: UseLunaLiveOptions = {}) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [liveCaption, setLiveCaption] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [textBusy, setTextBusy] = useState(false);

  const audioLevelRef = useRef<number>(0);
  const controladorRef = useRef<any>(null);
  const rmsTimerRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onMessagesSync, onToolActivity });

  useEffect(() => {
    callbacksRef.current = { onMessagesSync, onToolActivity };
  }, [onMessagesSync, onToolActivity]);

  const ensureControlador = useCallback(async () => {
    const hass = getHaInstance();
    if (!hass) return null;

    if (!controladorRef.current) {
      const modPath = "/luna-painel/central/voz.js";
      const mod = await import(/* @vite-ignore */ modPath);
      const ControladorVoz = mod.ControladorVoz;
      if (!ControladorVoz) return null;

      controladorRef.current = new ControladorVoz({
        aoEstado: (estado: string, detalhe: string) => {
          if (estado === "conectando") {
            setStatus("connecting");
            setLiveCaption(detalhe || "Conectando voz...");
            setErrorMessage(null);
          } else if (estado === "ouvindo" || estado === "processando" || estado === "ferramenta") {
            setStatus("listening");
            setLiveCaption(detalhe || "Ouvindo você...");
            setErrorMessage(null);
          } else if (estado === "respondendo") {
            setStatus("speaking");
            setLiveCaption(detalhe || "Luna respondendo...");
            setErrorMessage(null);
          } else if (estado === "erro") {
            setStatus("error");
            setErrorMessage(detalhe || "Não foi possível concluir a conversa.");
          } else {
            setStatus("idle");
            setLiveCaption(detalhe && estado !== "disponivel" ? detalhe : "");
            setTextBusy(false);
          }
        },
        aoMensagens: (mensagens: Array<{ id: string; autor: "usuario" | "luna"; texto: string; instante: number }>) => {
          const mapped: ChatMessage[] = mensagens.map((m) => ({
            id: m.id,
            role: m.autor === "usuario" ? "user" : "model",
            text: m.texto,
            timestamp: m.instante
              ? new Date(m.instante * 1000).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : formatTimeNow(),
          }));
          if (mapped.length > 0) {
            setLiveCaption(mapped[mapped.length - 1].text);
          }
          callbacksRef.current.onMessagesSync?.(mapped);
        },
        aoEvento: (evento: { titulo?: string; detalhe?: string }) => {
          if (evento?.titulo) {
            callbacksRef.current.onToolActivity?.(evento.titulo, evento.detalhe || "");
          }
        },
      });
    }

    controladorRef.current.atualizar(hass);

    if (!rmsTimerRef.current) {
      rmsTimerRef.current = window.setInterval(() => {
        const ctrl = controladorRef.current;
        if (!ctrl) return;
        const hassAtual = getHaInstance();
        if (hassAtual) ctrl.atualizar(hassAtual);
        const nivel = ctrl.nivelAudio?.();
        audioLevelRef.current = typeof nivel === "number" ? nivel : 0;
      }, 60);
    }

    return controladorRef.current;
  }, []);

  // Pre-bind ControladorVoz as soon as hass is ready
  useEffect(() => {
    void ensureControlador();
    const t = window.setInterval(() => {
      if (!controladorRef.current && getHaInstance()) {
        void ensureControlador();
      }
    }, 2000);
    return () => {
      clearInterval(t);
    };
  }, [ensureControlador]);

  const stopVoice = useCallback(() => {
    if (controladorRef.current) {
      try {
        controladorRef.current.parar?.();
      } catch {
        // ignore
      }
    }
    audioLevelRef.current = 0;
    setStatus("idle");
    setLiveCaption("");
  }, []);

  const toggleVoice = useCallback(async () => {
    const ctrl = await ensureControlador();
    if (!ctrl) {
      setErrorMessage("Home Assistant desconectado. Recarregue a sessão autenticada.");
      setStatus("error");
      return;
    }

    if (ctrl.ativa || status === "connecting" || status === "listening" || status === "speaking") {
      ctrl.parar?.();
      setStatus("idle");
      setLiveCaption("");
      return;
    }

    setErrorMessage(null);
    await ctrl.iniciar();
  }, [ensureControlador, status]);

  const sendText = useCallback(
    async (text: string) => {
      const ctrl = await ensureControlador();
      if (!ctrl) {
        setErrorMessage("Home Assistant desconectado. Não foi possível enviar a mensagem.");
        return;
      }
      setErrorMessage(null);
      setTextBusy(true);
      try {
        if (ctrl.ocupada) {
          setErrorMessage("Aguarde a resposta de voz terminar ou encerre o microfone antes de enviar texto.");
          return;
        }
        await ctrl.enviarTexto(text);
      } finally {
        setTextBusy(false);
      }
    },
    [ensureControlador]
  );

  useEffect(() => {
    return () => {
      if (rmsTimerRef.current) {
        clearInterval(rmsTimerRef.current);
        rmsTimerRef.current = null;
      }
      if (controladorRef.current) {
        try {
          controladorRef.current.destruir?.();
        } catch {
          // ignore
        }
        controladorRef.current = null;
      }
    };
  }, []);

  return {
    status,
    isActive: status === "connecting" || status === "listening" || status === "speaking",
    isSpeaking: status === "speaking",
    liveCaption,
    errorMessage,
    textBusy,
    audioLevelRef,
    toggleVoice,
    sendText,
    stopVoice,
    clearError: () => {
      setErrorMessage(null);
      if (status === "error") setStatus("idle");
    },
  };
}
