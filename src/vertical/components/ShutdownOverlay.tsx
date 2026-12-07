import React from "react";
import { ComputerNode } from "../../types/home";
import { EstadoConexaoVertical } from "../haClient";
import { ShutdownBannerSummary } from "../verticalLogic";
import { LunaWordmark } from "./TopBar";

interface ShutdownBannerProps {
  summary: ShutdownBannerSummary | null;
  tick: number;
  onCancelAll: (targets: ComputerNode[]) => void;
}

export const ShutdownBanner: React.FC<ShutdownBannerProps> = ({
  summary,
  tick,
  onCancelAll,
}) => {
  if (!summary) return null;
  const extra = summary.extraCount > 0 ? ` (+${summary.extraCount})` : "";

  return (
    <div
      role="alert"
      data-tick={tick}
      className="fixed top-3 left-3 right-3 z-50 max-w-[1088px] mx-auto rounded-2xl bg-[#1f1216]/96 border border-[#f25c54]/55 shadow-2xl overflow-hidden"
    >
      <div className="h-[3px] w-full bg-[#f2ede4]/10">
        <div
          className="h-full bg-[#f25c54] transition-[width] duration-500 ease-linear"
          style={{ width: `${summary.progressPct.toFixed(1)}%` }}
        />
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-[#f8f5ef] truncate">
            {summary.primaryName}
            {extra} desligando em{" "}
            <span className="font-mono-tabular font-semibold text-[#ff8b85]">
              {summary.remainingSec}s
            </span>
          </p>
          <p className="text-[11.5px] text-[#e8b3af] truncate">
            Toque em cancelar para interromper o desligamento agendado
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCancelAll(summary.sorted)}
          className="shrink-0 h-9 px-4 rounded-xl bg-[#f25c54] hover:bg-[#ff6e66] text-[#ffffff] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {summary.sorted.length > 1 ? "Cancelar todos" : "Cancelar desligamento"}
        </button>
      </div>
    </div>
  );
};

interface GoodNightNoticeProps {
  message: string | null;
  onDismiss: () => void;
}

export const GoodNightNotice: React.FC<GoodNightNoticeProps> = ({
  message,
  onDismiss,
}) => {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 z-50 max-w-[1088px] mx-auto rounded-2xl bg-[#111520]/96 border border-[#f2ede4]/18 px-4 py-3.5 shadow-2xl flex items-center justify-between gap-4"
    >
      <div className="min-w-0">
        <p className="font-display text-[13px] font-medium text-[#e9c893]">
          Boa noite
        </p>
        <p className="mt-0.5 text-[13px] text-[#ece8df] leading-snug">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 h-8 px-3.5 rounded-lg bg-[#f2ede4]/12 hover:bg-[#f2ede4]/20 text-[#f2ede4] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
      >
        OK
      </button>
    </div>
  );
};

interface VerticalAuthGateProps {
  authStatus: EstadoConexaoVertical;
  authMessage: string;
  rememberAuth: boolean;
  onChangeRemember: (value: boolean) => void;
  onSignIn: () => void;
}

export const VerticalAuthGate: React.FC<VerticalAuthGateProps> = ({
  authStatus,
  authMessage,
  rememberAuth,
  onChangeRemember,
  onSignIn,
}) => {
  const showLoginForm = authStatus === "entrar" || authStatus === "erro";

  return (
    <div className="min-h-screen bg-[#07080b] text-[#ece8df] flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] rounded-[22px] bg-[#0f131c] border border-[#f2ede4]/10 overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-[#141824] border-b border-[#f2ede4]/[0.07] flex items-center justify-between gap-4">
          <LunaWordmark />
          <span className="text-[12px] text-[#8d94a7]">Monitor Vertical</span>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h1 className="font-display text-[22px] font-medium text-[#f2ede4]">
              {showLoginForm
                ? "Conectar ao Home Assistant"
                : "Conectando ao Home Assistant"}
            </h1>
            <p
              className={`mt-2 text-[14px] leading-relaxed ${
                authStatus === "erro" ? "text-[#f0a599]" : "text-[#9aa1b4]"
              }`}
            >
              {authMessage}
            </p>
          </div>

          {showLoginForm && (
            <>
              <label className="flex items-center gap-3 text-[14px] text-[#d6d0c4] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberAuth}
                  onChange={(e) => onChangeRemember(e.target.checked)}
                  className="w-4 h-4 accent-[#f2ede4] rounded cursor-pointer"
                />
                <span>Manter conectado neste monitor</span>
              </label>

              <button
                type="button"
                onClick={onSignIn}
                className="w-full h-11 rounded-xl bg-[#f2ede4] hover:bg-[#e5dfd3] text-[#0c0e14] text-[14px] font-medium transition-colors cursor-pointer"
              >
                Entrar no Home Assistant
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
