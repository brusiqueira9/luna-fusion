import React, { useEffect, useRef, useState } from "react";
import { ChatMessage } from "../types/home";
import { IconClose, IconMic, IconSend } from "./Icons";

interface LunaChatDrawerProps {
  open: boolean;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  voiceActive: boolean;
  onClose: () => void;
  onSendMessage: (text: string) => void;
  onToggleVoice: () => void;
}

const QUICK_PROMPTS = [
  "Ative a cena Cinema no quarto",
  "Deixe a luz do quarto em 80% a 4000K",
  "Coloque Breaking Bad na TV",
  "Como está a casa agora?",
];

export const LunaChatDrawer: React.FC<LunaChatDrawerProps> = ({
  open,
  messages,
  loading,
  error,
  voiceActive,
  onClose,
  onSendMessage,
  onToggleVoice,
}) => {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput("");
    onSendMessage(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#08090d]/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Conversa por texto com a Luna"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] h-full glass-overlay bg-[#0d0f15] border-l border-[#f2ede4]/10 flex flex-col justify-between shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-5 flex items-center justify-between bg-[#11141d]">
          <div>
            <h2 className="font-display text-[19px] font-medium text-[#f2ede4]">
              Luna · Conversa por texto
            </h2>
            <p className="text-[12px] text-[#8d94a7] mt-0.5">
              Controle iluminação, TV, cenas e lembretes em português
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceActive ? "Encerrar voz" : "Alternar para voz"}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                voiceActive
                  ? "bg-[#f2ede4] text-[#11131a]"
                  : "bg-[#1a1e2a] hover:bg-[#232838] text-[#d6d0c4]"
              }`}
            >
              <IconMic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar conversa com a Luna"
              className="w-10 h-10 rounded-xl bg-[#1a1e2a] hover:bg-[#232838] text-[#d6d0c4] flex items-center justify-center transition-colors cursor-pointer"
            >
              <IconClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                    isUser
                      ? "bg-[#f2ede4] text-[#11131a]"
                      : "bg-[#13161f] text-[#ece8df]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.actionSummaries && msg.actionSummaries.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-[#ffffff]/10 space-y-1">
                      {msg.actionSummaries.map((act, idx) => (
                        <p key={idx} className="text-[12px] text-[#b8c4b5]">
                          Ação aplicada · {act}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 text-[11px] font-mono-tabular text-[#6d7488]">
                  {isUser ? "Você" : "Luna"} · {msg.timestamp}
                </span>
              </div>
            );
          })}

          {loading && (
            <div className="flex flex-col items-start">
              <div className="rounded-2xl px-4 py-3 bg-[#13161f] text-[13px] text-[#9aa1b4]">
                Luna está processando...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-2xl px-4 py-3 bg-[#241619] text-[13px] text-[#e6a497]">
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Quick Prompts + Input Footer */}
        <div className="px-6 py-4 bg-[#11141d] space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(prompt)}
                className="px-3 py-1.5 rounded-lg bg-[#161a25] hover:bg-[#1f2433] text-[12px] text-[#b7bccb] hover:text-[#f2ede4] transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Peça algo para a Luna..."
              className="flex-1 h-11 px-4 rounded-xl bg-[#0d0f15] text-[14px] text-[#f2ede4] placeholder:text-[#6d7488] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Enviar mensagem para a Luna"
              className="h-11 px-4 rounded-xl bg-[#f2ede4] hover:bg-[#e4ded2] text-[#11131a] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <IconSend className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
