import { CalendarClockIcon, HistoryIcon, LogInIcon } from "lucide-react";

import { marcaDaAgenda, type AgendamentoDoItem, type ItemBacklog } from "@/entities/backlog";
import { useHoje } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";
import { Button } from "@/shared/shadcn/button";

import { TEXTOS, textoDaEntrada, textoDoAgendamento } from "./_textos";

type PropsAgendaDoItem = {
  item: ItemBacklog;
  /** O histórico, quando já chegou (`null` até lá: a seção não aparece). */
  historico: readonly AgendamentoDoItem[] | null;
  /** Com uma tarefa agendada, "Ver na agenda" vai ao dia dela. */
  aoVerNaAgenda: () => void;
};

/**
 * O que o item viveu: quando entrou ("Entrou em 24/09/2026 (há 12 dias)"), a
 * tarefa agendada, com "Ver na agenda", e o histórico dos agendamentos, o
 * mais recente primeiro ("seg, 05/10 · Não fiz").
 */
export function AgendaDoItem({ item, historico, aoVerNaAgenda }: PropsAgendaDoItem) {
  const hoje = useHoje();
  const marca = item.tarefaAgendada === null ? null : marcaDaAgenda(item);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="flex items-center gap-4">
        <LogInIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        {textoDaEntrada(item.criadoEm, hoje)}
      </p>
      {marca === null ? null : (
        <div className="flex items-center gap-4">
          <CalendarClockIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          <span className={cn(marca.tipo === "atrasado" && "font-medium text-destructive")}>
            {marca.texto}
          </span>
          <Button type="button" variant="ghost" size="sm" className="ml-auto text-primary" onClick={aoVerNaAgenda}>
            {TEXTOS.verNaAgenda}
          </Button>
        </div>
      )}
      {historico === null ? null : (
        <div className="flex items-start gap-4">
          <HistoryIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-medium">{TEXTOS.historico}</p>
            {historico.length === 0 ? (
              <p className="text-muted-foreground">{TEXTOS.semHistorico}</p>
            ) : (
              <ul aria-label={TEXTOS.nomeDoHistorico} className="flex flex-col gap-0.5">
                {historico.map((agendamento) => (
                  <li key={agendamento.id}>{textoDoAgendamento(agendamento)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
