import { LINHAS_FAIXA_RECOLHIDA } from "@/shared/config/constantes";

/** Quantas tarefas sem hora de um dia aparecem e quantas ficam no "+N mais". */
export type DivisaoDaFaixa = { visiveis: number; ocultas: number };

/**
 * A faixa "dia inteiro" cresce com as tarefas até `LINHAS_FAIXA_RECOLHIDA`
 * linhas. Num dia com mais do que isso, a faixa recolhida mostra uma tarefa
 * a menos e, na última linha, "+N mais" com as que sobraram. Expandida,
 * mostra todas.
 */
export function divisaoDaFaixa(total: number, expandida: boolean): DivisaoDaFaixa {
  if (expandida || total <= LINHAS_FAIXA_RECOLHIDA) {
    return { visiveis: total, ocultas: 0 };
  }
  const visiveis = LINHAS_FAIXA_RECOLHIDA - 1;
  return { visiveis, ocultas: total - visiveis };
}

/** Algum dia tem mais tarefas sem hora do que cabem na faixa recolhida. */
export function faixaTransborda(totais: readonly number[]): boolean {
  return totais.some((total) => total > LINHAS_FAIXA_RECOLHIDA);
}
