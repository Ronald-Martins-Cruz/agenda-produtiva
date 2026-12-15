import type {
  ColunaBacklog,
  ItemBacklog,
  ItemReordenacao,
} from "@/entities/backlog";

/**
 * Onde o cartão cairia (fase 50): a lista (o `id` da categoria raiz) e a
 * lacuna entre os cartões dela, contada como estão na tela, com o próprio
 * cartão arrastado se ele é desta lista: 0 é antes do primeiro, e o número de
 * cartões é depois do último.
 */
export type LugarNoQuadro = { colunaId: number; lacuna: number };

/** As listas como ficam depois de soltar e o corpo do reordenar. */
export type Rearranjo = {
  colunas: ColunaBacklog[];
  /** Todos os cartões das listas que mudaram, com a lista e a posição de cada um. */
  pedido: ItemReordenacao[];
};

/** Onde fica a linha do ponto de inserção, em relação a um cartão. */
export type LadoDaQueda = "antes" | "depois";

/** A lacuna sob o ponteiro: quantos cartões têm o meio acima dele. */
export function lacunaSob(meios: readonly number[], y: number): number {
  return meios.filter((meio) => meio < y).length;
}

/**
 * Se o cartão `indice` (de `total`) mostra a linha da `lacuna`, e de que
 * lado: antes do cartão da lacuna, ou depois do último quando ela é a do fim.
 */
export function ladoDaQueda(
  indice: number,
  total: number,
  lacuna: number,
): LadoDaQueda | null {
  if (lacuna < total) {
    return indice === lacuna ? "antes" : null;
  }
  return indice === total - 1 ? "depois" : null;
}

type Origem = { coluna: ColunaBacklog; indice: number; item: ItemBacklog };

function origemDo(
  colunas: readonly ColunaBacklog[],
  itemId: number,
): Origem | null {
  for (const coluna of colunas) {
    const indice = coluna.itens.findIndex((item) => item.id === itemId);
    const item = coluna.itens[indice];
    if (item !== undefined) {
      return { coluna, indice, item };
    }
  }
  return null;
}

function inserir(
  itens: readonly ItemBacklog[],
  indice: number,
  item: ItemBacklog,
): ItemBacklog[] {
  return [...itens.slice(0, indice), item, ...itens.slice(indice)];
}

/**
 * A lista com outros itens e os números do topo acertados pelo cartão que
 * entrou (`sinal` 1) ou saiu (-1). Os números continuam os da API, só
 * mudados pelo que andou, até o quadro recarregar.
 */
function comItens(
  coluna: ColunaBacklog,
  itens: ItemBacklog[],
  sinal: number,
  peso: number,
): ColunaBacklog {
  return {
    ...coluna,
    itens,
    totalItens: coluna.totalItens + sinal,
    somaPesos: Math.round((coluna.somaPesos + sinal * peso) * 1000) / 1000,
  };
}

function pedidoDas(colunas: readonly ColunaBacklog[], ids: readonly number[]): ItemReordenacao[] {
  return colunas
    .filter((coluna) => ids.includes(coluna.id))
    .flatMap((coluna) =>
      coluna.itens.map((item, ordem) => ({ id: item.id, categoriaId: coluna.id, ordem })),
    );
}

function naMesmaLista(
  colunas: readonly ColunaBacklog[],
  origem: Origem,
  lacuna: number,
): Rearranjo | null {
  const restantes = origem.coluna.itens.filter((item) => item.id !== origem.item.id);
  // A lacuna conta o próprio cartão: depois dele, uma posição a menos.
  const indice = Math.min(lacuna > origem.indice ? lacuna - 1 : lacuna, restantes.length);
  if (indice === origem.indice) {
    return null;
  }
  const itens = inserir(restantes, indice, origem.item);
  const novas = colunas.map((coluna) =>
    coluna.id === origem.coluna.id ? { ...coluna, itens } : coluna,
  );
  return { colunas: novas, pedido: pedidoDas(novas, [origem.coluna.id]) };
}

function paraOutraLista(
  colunas: readonly ColunaBacklog[],
  origem: Origem,
  destino: ColunaBacklog,
  lacuna: number,
): Rearranjo {
  const { item } = origem;
  // Na lista de outra categoria, o item fica na raiz dela, sem subcategoria.
  const movido: ItemBacklog = { ...item, categoriaId: destino.id, subcategoria: null };
  const restantes = origem.coluna.itens.filter((outro) => outro.id !== item.id);
  const chegada = inserir(destino.itens, Math.min(lacuna, destino.itens.length), movido);
  const novas = colunas.map((coluna) => {
    if (coluna.id === origem.coluna.id) {
      return comItens(coluna, restantes, -1, item.peso);
    }
    return coluna.id === destino.id ? comItens(coluna, chegada, 1, item.peso) : coluna;
  });
  return { colunas: novas, pedido: pedidoDas(novas, [origem.coluna.id, destino.id]) };
}

/**
 * O quadro depois de soltar o item `itemId` em `lugar`, e o pedido que grava
 * isso, ou `null` se nada muda (o mesmo lugar, ou um item ou uma lista que
 * não estão no quadro). Na mesma lista, só a ordem muda. Noutra lista, o item
 * passa à categoria dela, sem subcategoria, e os números do topo das duas
 * mudam pelo peso dele.
 */
export function rearranjoDaSolta(
  colunas: readonly ColunaBacklog[],
  itemId: number,
  lugar: LugarNoQuadro,
): Rearranjo | null {
  const origem = origemDo(colunas, itemId);
  const destino = colunas.find((coluna) => coluna.id === lugar.colunaId);
  if (origem === null || destino === undefined) {
    return null;
  }
  return destino.id === origem.coluna.id
    ? naMesmaLista(colunas, origem, lugar.lacuna)
    : paraOutraLista(colunas, origem, destino, lugar.lacuna);
}
