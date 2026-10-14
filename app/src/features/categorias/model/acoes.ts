import type { Categoria } from "@/entities/categoria";

/** As ações do menu de uma linha. */
export type AcaoDaLinha =
  | "renomear"
  | "cor"
  | "mover"
  | "arquivar"
  | "desarquivar"
  | "excluir";

/**
 * As ações que valem para a linha, na ordem do menu: a cor é só da
 * categoria, mover é só da subcategoria, e arquivar ou desarquivar segue o
 * estado dela. O que a API ainda pode recusar (desarquivar sob uma categoria
 * arquivada, por exemplo) fica no menu, e a recusa aparece na linha.
 */
export function acoesDaLinha(categoria: Categoria): AcaoDaLinha[] {
  const ehSubcategoria = categoria.paiId !== null;
  return [
    "renomear",
    ehSubcategoria ? "mover" : "cor",
    categoria.arquivada ? "desarquivar" : "arquivar",
    "excluir",
  ];
}

/** O diálogo aberto na tela, com o que ele precisa. */
export type AcaoAberta =
  | { tipo: "nova-categoria" }
  | { tipo: "nova-subcategoria"; pai: Categoria }
  | { tipo: "renomear" | "cor" | "mover" | "excluir"; categoria: Categoria };

/**
 * Para onde a subcategoria pode ir: as categorias ativas, menos a dela, na
 * ordem da API.
 */
export function destinosDoMover(
  arvore: readonly Categoria[],
  subcategoria: Categoria,
): Categoria[] {
  return arvore.filter(
    (categoria) => !categoria.arquivada && categoria.id !== subcategoria.paiId,
  );
}
