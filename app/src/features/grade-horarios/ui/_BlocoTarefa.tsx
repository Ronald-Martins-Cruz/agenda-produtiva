import { CircleCheck } from "lucide-react";

import { cn } from "@/shared/lib/tailwind";

import type { Bloco } from "../model";
import type { AoAbrirTarefa } from "./_interacoes";
import { alturaDosMinutos } from "./_medidas";
import { nomeDaTarefa } from "./_textos";

const CEM_POR_CENTO = 100;

type PropsBlocoTarefa = { bloco: Bloco; aoAbrir?: AoAbrirTarefa | undefined };

/**
 * Uma tarefa com hora: bloco de altura fixa (`MINUTOS_BLOCO_TAREFA`) no
 * horário dela, com o ícone, o título e a hora numa linha cortada com
 * reticências. A largura é a da coluna dividida pelas tarefas que se
 * sobrepõem (`disporLadoALado`).
 */
export function BlocoTarefa({ bloco, aoAbrir }: PropsBlocoTarefa) {
  const { ocorrencia } = bloco;
  const largura = CEM_POR_CENTO / bloco.colunas;
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      className={cn(
        "absolute flex min-w-0 items-start gap-1 overflow-hidden rounded border border-background px-1 py-0.5 text-left text-xs",
        ocorrencia.concluida
          ? "bg-tarefa-concluida text-tarefa-concluida-foreground line-through"
          : "bg-tarefa text-tarefa-foreground",
      )}
      style={{
        top: alturaDosMinutos(bloco.inicio),
        height: alturaDosMinutos(bloco.fim - bloco.inicio),
        left: `${String(bloco.coluna * largura)}%`,
        width: `${String(largura)}%`,
      }}
    >
      <CircleCheck aria-hidden className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0 truncate">
        <span className="font-medium">{ocorrencia.titulo}</span>
        {ocorrencia.hora === null ? null : `, ${ocorrencia.hora}`}
      </span>
    </button>
  );
}
