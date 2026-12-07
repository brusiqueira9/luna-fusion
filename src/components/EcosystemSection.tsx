import React from "react";
import {
  AgendaItem,
  AuditEventItem,
  DockerStackItem,
  LunaMemoryItem,
} from "../types/home";
import {
  IconActivity,
  IconCalendar,
  IconChevronRight,
  IconLayers,
  IconMemory,
} from "./Icons";
import { TactileCard } from "./TactileCard";

export type EcosystemModalType = "docker" | "agenda" | "memory" | "audit";

interface EcosystemSectionProps {
  stacks: DockerStackItem[];
  agenda: AgendaItem[];
  memories: LunaMemoryItem[];
  auditEvents: AuditEventItem[];
  onOpenModal: (type: EcosystemModalType) => void;
  discreetMode?: boolean;
}

function pluralPtBr(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const EcosystemSection: React.FC<EcosystemSectionProps> = ({
  stacks,
  agenda,
  memories,
  auditEvents,
  onOpenModal,
  discreetMode = false,
}) => {
  const activeStacks = stacks.filter((s) => s.status === "ativo").length;
  const pendingAgenda = agenda.filter((a) => !a.completed);
  const authorizedMemories = memories.filter((m) => m.authorized).length;
  const latestEvent = auditEvents[0];

  const blocks: Array<{
    id: EcosystemModalType;
    title: string;
    metric: string;
    detail: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "docker",
      title: "Stacks & Docker",
      metric: `${activeStacks}/${pluralPtBr(stacks.length, "ativo", "ativos")}`,
      detail: "Serviços de mídia, automação e rede operando no HomeLab",
      icon: <IconLayers className="w-5 h-5" />,
    },
    {
      id: "agenda",
      title: "Agenda & Alertas",
      metric: pluralPtBr(pendingAgenda.length, "pendente", "pendentes"),
      detail: pendingAgenda[0]
        ? `Próximo: ${pendingAgenda[0].title}`
        : "Todos os lembretes concluídos",
      icon: <IconCalendar className="w-5 h-5" />,
    },
    {
      id: "memory",
      title: "Memória Autorizada da Luna",
      metric: pluralPtBr(authorizedMemories, "ativa", "ativas"),
      detail: "Preferências e regras de segurança liberadas para a assistente",
      icon: <IconMemory className="w-5 h-5" />,
    },
    {
      id: "audit",
      title: "Auditoria & Eventos em Tempo Real",
      metric: pluralPtBr(auditEvents.length, "registro", "registros"),
      detail: latestEvent
        ? `${latestEvent.timestamp} · ${latestEvent.title}`
        : "Nenhum evento recente",
      icon: <IconActivity className="w-5 h-5" />,
    },
  ];

  return (
    <section aria-labelledby="section-ecosystem-heading" className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2
          id="section-ecosystem-heading"
          className="font-display text-[19px] font-medium text-[#f2ede4] tracking-[-0.01em]"
        >
          Ecossistema & Agenda
        </h2>
        <span className="text-[12px] text-[#7d8496]">
          Serviços, rotina, memória e histórico
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {blocks.map((block) => (
          <TactileCard
            key={block.id}
            tiltEnabled={!discreetMode}
            maxTilt={1.8}
            className="rounded-[22px] bg-[#13161f]/92 hover:bg-[#1a1e2a] transition-colors duration-200 min-h-[154px]"
          >
            <button
              type="button"
              onClick={() => onOpenModal(block.id)}
              className="relative z-10 w-full h-full p-5 text-left flex flex-col justify-between group cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-10 h-10 rounded-xl bg-[#1a1e2a] group-hover:bg-[#232838] text-[#d6d0c4] flex items-center justify-center transition-colors">
                  {block.icon}
                </div>
                <IconChevronRight className="w-4 h-4 text-[#6d7488] group-hover:text-[#f2ede4] group-hover:translate-x-0.5 transition-all" />
              </div>

              <div className="mt-5">
                <p className="text-[12px] font-mono-tabular text-[#b7bccb]">
                  {block.metric}
                </p>
                <h3 className="mt-1 font-display text-[16px] font-medium text-[#f2ede4] leading-snug">
                  {block.title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#7d8496] line-clamp-2">
                  {block.detail}
                </p>
              </div>
            </button>
          </TactileCard>
        ))}
      </div>
    </section>
  );
};
