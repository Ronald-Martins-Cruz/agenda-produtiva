import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/shared/lib/tailwind";

import type { LojaFantasma } from "./_LojaFantasma";
import { nomeDoFantasma } from "./_textos";

/**
 * O bloco que segue o ponteiro durante o arraste, como no Google: do tamanho
 * da tarefa pega, preso ao ponteiro pelo mesmo ponto em que foi pego, com a
 * hora de destino. Fica num portal, `position: fixed`, por cima de tudo e
 * sem receber o ponteiro (o alvo é o que está debaixo dele).
 */
export function FantasmaArraste({ loja }: { loja: LojaFantasma }) {
  const fantasma = useSyncExternalStore(loja.assinar, loja.ler);
  if (fantasma === null) {
    return null;
  }
  const { ocorrencia, destino } = fantasma;
  return createPortal(
    <div
      role="img"
      aria-label={nomeDoFantasma(ocorrencia.titulo, destino.hora)}
      className={cn(
        "pointer-events-none fixed z-50 flex min-w-0 items-start overflow-hidden rounded border border-background px-1.5 py-0.5 text-xs shadow-popover",
        ocorrencia.concluida
          ? "bg-tarefa-concluida text-tarefa-concluida-foreground line-through"
          : "bg-tarefa text-tarefa-foreground",
      )}
      style={{
        left: fantasma.esquerda,
        top: fantasma.topo,
        width: fantasma.largura,
        height: fantasma.altura,
      }}
    >
      <span className="min-w-0 truncate">
        <span className="font-medium">{ocorrencia.titulo}</span>
        {destino.hora === null ? null : `, ${destino.hora}`}
      </span>
    </div>,
    document.body,
  );
}
