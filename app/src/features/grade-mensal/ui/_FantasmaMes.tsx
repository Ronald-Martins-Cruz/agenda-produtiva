import { nomeDoFantasma, tituloDoRascunho, type Rascunho } from "@/entities/tarefa";

import { ALTURA_DA_LINHA_PX } from "./_medidas";

type PropsFantasmaMes = { rascunho: Rascunho };

/**
 * A tarefa que está sendo criada, na primeira linha da célula do dia dela,
 * enquanto o popover de criação está aberto (como no Google).
 */
export function FantasmaMes({ rascunho }: PropsFantasmaMes) {
  return (
    <div
      role="img"
      aria-label={nomeDoFantasma(rascunho)}
      style={{ height: ALTURA_DA_LINHA_PX }}
      className="pointer-events-none flex w-full min-w-0 shrink-0 items-center gap-1 rounded bg-tarefa px-1.5 text-xs font-medium text-tarefa-foreground shadow-popover"
    >
      {rascunho.hora === null ? null : (
        <span className="shrink-0">{rascunho.hora}</span>
      )}
      <span className="min-w-0 truncate">{tituloDoRascunho(rascunho)}</span>
    </div>
  );
}
