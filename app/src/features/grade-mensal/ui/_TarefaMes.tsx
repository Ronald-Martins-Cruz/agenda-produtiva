import { CircleCheck } from "lucide-react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type { AoAbrirTarefa } from "./_interacoes";
import { ALTURA_DA_LINHA_PX } from "./_medidas";
import { nomeDaTarefa } from "./_textos";

type PropsTarefaMes = {
  ocorrencia: Ocorrencia;
  aoAbrir?: AoAbrirTarefa | undefined;
};

/**
 * Uma tarefa numa linha da célula do Mês (e do popover do dia), como no
 * Google: a sem hora num bloco preenchido; a com hora sem fundo, com a hora
 * antes do título. A concluída fica riscada. O título longo é cortado com
 * reticências.
 */
export function TarefaMes({ ocorrencia, aoAbrir }: PropsTarefaMes) {
  const { hora, concluida } = ocorrencia;
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      style={{ height: ALTURA_DA_LINHA_PX }}
      className={cn(
        "flex w-full min-w-0 shrink-0 items-center gap-1 rounded px-1.5 text-left text-xs",
        concluida && "line-through",
        hora === null &&
          (concluida
            ? "bg-tarefa-concluida font-medium text-tarefa-concluida-foreground"
            : "bg-tarefa font-medium text-tarefa-foreground"),
        hora !== null &&
          (concluida
            ? "text-muted-foreground hover:bg-sobreposicao"
            : "text-foreground hover:bg-sobreposicao"),
      )}
    >
      <CircleCheck
        aria-hidden
        className={cn("size-3.5 shrink-0", hora !== null && "text-tarefa")}
      />
      {hora === null ? null : (
        <>
          <span className="shrink-0">{hora}</span>{" "}
        </>
      )}
      <span className={cn("min-w-0 truncate", hora !== null && "font-medium")}>
        {ocorrencia.titulo}
      </span>
    </button>
  );
}
