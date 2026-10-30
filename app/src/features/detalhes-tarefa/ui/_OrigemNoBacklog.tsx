import { KanbanIcon } from "lucide-react";

import { dataDaEntrada } from "@/entities/backlog";
import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * Na tarefa agendada de um item do backlog (fase 49), a linha "Do backlog ·
 * entrou em 06/09/2026": o dia em que o item entrou no backlog. Na tarefa
 * sem ligação, nada.
 */
export function OrigemNoBacklog({ ocorrencia }: { ocorrencia: Ocorrencia }) {
  const { origemBacklog } = ocorrencia;
  if (origemBacklog === null) {
    return null;
  }
  return (
    <div className="flex items-center gap-4">
      <KanbanIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <p className="text-sm">{`Do backlog · entrou em ${dataDaEntrada(origemBacklog.criadoEm)}`}</p>
    </div>
  );
}
