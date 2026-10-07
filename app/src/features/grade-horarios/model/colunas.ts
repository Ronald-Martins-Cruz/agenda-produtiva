import type { Intervalo } from "./horario";

/** A coluna do bloco (0 é a da esquerda) entre `colunas` de mesma largura. */
export type Disposicao = { coluna: number; colunas: number };

/**
 * O algoritmo de colunas que põe lado a lado os blocos que se sobrepõem.
 *
 * 1. Os blocos são visitados por início (no empate, na ordem recebida, que é
 *    a da API).
 * 2. Um **grupo** é uma sequência de blocos ligados por sobreposição: um
 *    bloco que começa quando (ou depois que) todos os anteriores do grupo
 *    terminaram abre um grupo novo. Encostar (fim = início) não sobrepõe.
 * 3. Dentro do grupo, cada bloco vai para a primeira coluna já livre (cujo
 *    último bloco terminou até o início dele); sem coluna livre, abre outra.
 * 4. Todos os blocos do grupo dividem a largura pelo número de colunas que o
 *    grupo usou. Um bloco sozinho fica com a largura toda.
 *
 * Devolve os itens na ordem recebida, cada um com a sua disposição.
 */
export function disporLadoALado<T extends Intervalo>(
  itens: readonly T[],
): (T & Disposicao)[] {
  const ordem = itens
    .map((item, indice) => ({ item, indice }))
    .sort((a, b) => a.item.inicio - b.item.inicio || a.indice - b.indice);
  const disposicoes: Disposicao[] = itens.map(() => ({ coluna: 0, colunas: 1 }));

  let grupo: { indice: number; coluna: number }[] = [];
  let fimDasColunas: number[] = [];
  let fimDoGrupo = Number.NEGATIVE_INFINITY;

  const fecharGrupo = (): void => {
    for (const { indice, coluna } of grupo) {
      disposicoes[indice] = { coluna, colunas: fimDasColunas.length };
    }
    grupo = [];
    fimDasColunas = [];
  };

  for (const { item, indice } of ordem) {
    if (item.inicio >= fimDoGrupo) {
      fecharGrupo();
    }
    let coluna = fimDasColunas.findIndex((fim) => fim <= item.inicio);
    if (coluna === -1) {
      coluna = fimDasColunas.length;
      fimDasColunas.push(item.fim);
    } else {
      fimDasColunas[coluna] = item.fim;
    }
    grupo.push({ indice, coluna });
    fimDoGrupo = Math.max(fimDoGrupo, item.fim);
  }
  fecharGrupo();

  return itens.map((item, indice) => ({
    ...item,
    ...(disposicoes[indice] ?? { coluna: 0, colunas: 1 }),
  }));
}
