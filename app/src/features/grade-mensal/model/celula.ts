/** Quantas tarefas de um dia aparecem na célula e quantas ficam no "+N mais". */
export type DivisaoDaCelula = { visiveis: number; ocultas: number };

/**
 * Quantas linhas de `alturaDaLinha` cabem em `altura`, com `espaco` entre
 * uma linha e a seguinte (todas as medidas em px).
 */
export function linhasQueCabem(
  altura: number,
  alturaDaLinha: number,
  espaco: number,
): number {
  return Math.max(0, Math.floor((altura + espaco) / (alturaDaLinha + espaco)));
}

/**
 * Como no Google: se todas as tarefas cabem nas `linhas` da célula, aparecem
 * todas; se não, a última linha vira "+N mais", e N é o que não apareceu.
 */
export function divisaoDaCelula(total: number, linhas: number): DivisaoDaCelula {
  if (total <= linhas) {
    return { visiveis: total, ocultas: 0 };
  }
  const visiveis = Math.max(0, linhas - 1);
  return { visiveis, ocultas: total - visiveis };
}
