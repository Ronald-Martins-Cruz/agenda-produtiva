import { CircleCheck } from "lucide-react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type { AoAbrirTarefa, EncaixeArraste } from "./_interacoes";
import { nomeDaTarefa } from "./_textos";

type PropsTarefaDiaInteiro = {
  ocorrencia: Ocorrencia;
  aoAbrir?: AoAbrirTarefa | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * Uma tarefa sem hora na faixa "dia inteiro": ícone e título numa linha.
 * Pressionar e arrastar a move (para outro dia da faixa ou para a grade).
 */
export function TarefaDiaInteiro({ ocorrencia, aoAbrir, arraste }: PropsTarefaDiaInteiro) {
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      onPointerDown={(evento) => {
        arraste?.aoPressionar(ocorrencia, evento);
      }}
      className={cn(
        "flex h-5.5 w-full min-w-0 shrink-0 items-center gap-1 rounded px-1.5 text-left text-xs font-medium select-none",
        ocorrencia.concluida
          ? "bg-tarefa-concluida text-tarefa-concluida-foreground line-through"
          : "bg-tarefa text-tarefa-foreground",
        arraste?.arrastada === ocorrencia.chave && "opacity-40",
      )}
    >
      <CircleCheck aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{ocorrencia.titulo}</span>
    </button>
  );
}
