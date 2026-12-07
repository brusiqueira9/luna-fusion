import React from "react";
import { EcosystemModalType } from "../../components/EcosystemSection";
import { pluralPtBr } from "../verticalLogic";
import {
  IconActivity,
  IconCalendar,
  IconChevronRight,
  IconLayers,
  IconMemory,
} from "../../components/Icons";

interface EcosystemDockProps {
  activeStacks: number;
  totalStacks: number;
  pendingAgenda: number;
  authorizedMemories: number;
  auditCount: number;
  plataformaDisponivel: boolean;
  demo: boolean;
  onOpenModal: (modal: EcosystemModalType) => void;
}

export const EcosystemDock: React.FC<EcosystemDockProps> = ({
  activeStacks,
  totalStacks,
  pendingAgenda,
  authorizedMemories,
  auditCount,
  plataformaDisponivel,
  demo,
  onOpenModal,
}) => {
  const items: Array<{
    id: EcosystemModalType;
    title: string;
    metric: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "docker",
      title: "Stacks & Docker",
      metric:
        totalStacks > 0
          ? `${activeStacks}/${pluralPtBr(totalStacks, "ativo", "ativos")}`
          : "—",
      icon: <IconLayers className="w-4 h-4" />,
    },
    {
      id: "agenda",
      title: "Agenda & Alertas",
      metric:
        plataformaDisponivel || demo
          ? pluralPtBr(pendingAgenda, "pendente", "pendentes")
          : "—",
      icon: <IconCalendar className="w-4 h-4" />,
    },
    {
      id: "memory",
      title: "Memória Luna",
      metric:
        plataformaDisponivel || demo
          ? pluralPtBr(authorizedMemories, "ativa", "ativas")
          : "—",
      icon: <IconMemory className="w-4 h-4" />,
    },
    {
      id: "audit",
      title: "Auditoria",
      metric:
        auditCount > 0 ? pluralPtBr(auditCount, "registro", "registros") : "—",
      icon: <IconActivity className="w-4 h-4" />,
    },
  ];

  return (
    <section aria-label="Ecossistema e Operação" className="luna-vertical-band">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenModal(item.id)}
            className="tactile-surface v-surface v-dock-card rounded-[16px] hover:bg-[#161b27] transition-colors text-left flex flex-col justify-between group cursor-pointer min-w-0 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="v-dock-icon rounded-lg bg-[#181c28] group-hover:bg-[#222838] text-[#d6d0c4] flex items-center justify-center shrink-0 transition-colors">
                {item.icon}
              </span>
              <IconChevronRight className="w-3.5 h-3.5 text-[#7c8499] group-hover:text-[#f2ede4] group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>

            <div className="min-w-0">
              <p className="font-mono-tabular text-[11px] leading-tight text-[#b9b4aa] truncate">
                {item.metric}
              </p>
              <p className="mt-0.5 font-display text-[13.5px] leading-tight font-medium text-[#f2ede4] truncate">
                {item.title}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
