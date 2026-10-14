import { useCorDaTarefa } from "@/entities/categoria";
import { cn } from "@/shared/lib/tailwind";

import type { Fantasma } from "./_LojaFantasma";
import { nomeDoFantasma } from "./_textos";

/**
 * O bloco do fantasma do arraste, na cor da tarefa pega (a da categoria,
 * esmaecida e riscada na concluída), no tamanho e no lugar que a loja dá,
 * com a hora de destino.
 */
export function CaixaDoFantasma({ fantasma }: { fantasma: Fantasma }) {
  const { ocorrencia, destino } = fantasma;
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <div
      role="img"
      aria-label={nomeDoFantasma(ocorrencia.titulo, destino.hora)}
      className={cn(
        "pointer-events-none fixed z-50 flex min-w-0 items-start overflow-hidden rounded border border-background px-1.5 py-0.5 text-xs shadow-popover",
        ocorrencia.concluida && "line-through",
      )}
      style={{
        left: fantasma.esquerda,
        top: fantasma.topo,
        width: fantasma.largura,
        height: fantasma.altura,
        backgroundColor: cor.fundo,
        color: cor.texto,
      }}
    >
      <span className="min-w-0 truncate">
        <span className="font-medium">{ocorrencia.titulo}</span>
        {destino.hora === null ? null : `, ${destino.hora}`}
      </span>
    </div>
  );
}
