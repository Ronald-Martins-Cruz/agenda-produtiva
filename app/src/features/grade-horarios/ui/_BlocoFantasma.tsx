import { nomeDoFantasma, tituloDoRascunho, type Rascunho } from "@/entities/tarefa";

import type { Intervalo } from "../model";
import { alturaDosMinutos, MINUTOS_PARA_DUAS_LINHAS } from "./_medidas";
import { textoDoIntervalo } from "./_textos";

type PropsBlocoFantasma = {
  rascunho: Rascunho & { hora: string };
  /** O trecho que ele ocupa nesta coluna (`trechoDoFantasma`). */
  trecho: Intervalo;
};

/**
 * O bloco da tarefa que está sendo criada, do início ao término digitados,
 * enquanto o popover de criação está aberto (como no Google). Ocupa a
 * largura toda, por cima das tarefas, e não recebe cliques. O texto é o do
 * bloco de verdade: no alto, o título e o intervalo em duas linhas; no
 * curto, "título, hora" numa linha.
 */
export function BlocoFantasma({ rascunho, trecho }: PropsBlocoFantasma) {
  const titulo = tituloDoRascunho(rascunho);
  return (
    <div
      role="img"
      aria-label={nomeDoFantasma(rascunho)}
      className="pointer-events-none absolute inset-x-0 z-10 flex min-w-0 items-start overflow-hidden rounded border border-background bg-tarefa px-1 py-0.5 text-xs text-tarefa-foreground shadow-popover"
      style={{
        top: alturaDosMinutos(trecho.inicio),
        height: alturaDosMinutos(trecho.fim - trecho.inicio),
      }}
    >
      {trecho.fim - trecho.inicio >= MINUTOS_PARA_DUAS_LINHAS ? (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate font-medium">{titulo}</span>
          <span className="truncate">{textoDoIntervalo(rascunho)}</span>
        </span>
      ) : (
        <span className="min-w-0 truncate">
          <span className="font-medium">{titulo}</span>
          {`, ${rascunho.hora}`}
        </span>
      )}
    </div>
  );
}
