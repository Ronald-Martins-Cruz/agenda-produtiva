import type { Categoria } from "./Categoria";
import type { CorCategoria } from "./CorCategoria";

/** O que separa a categoria da subcategoria no caminho ("Saúde › Sono"). */
export const SEPARADOR_DO_CAMINHO = " › ";

/**
 * A API sempre dá cor à categoria (o banco a exige); esta só cobre o tipo,
 * se uma resposta vier sem cor da paleta.
 */
const COR_SEM_PALETA: CorCategoria = "cinza";

/**
 * Uma categoria ou subcategoria pronta para mostrar: o `caminho` ("Saúde",
 * "Saúde › Sono") e a `cor`, que na subcategoria é a da categoria dela.
 */
export type ResumoCategoria = {
  id: number;
  nome: string;
  caminho: string;
  cor: CorCategoria;
  arquivada: boolean;
  /** A categoria da subcategoria; nulo na categoria. */
  paiId: number | null;
  /**
   * A posição da subcategoria entre as irmãs, na ordem da árvore (pt-BR,
   * arquivadas inclusive), a partir de 0; nula na categoria. É o que escolhe
   * o tom dela nos gráficos (`tomDaCor`).
   */
  posicao: number | null;
};

/**
 * A árvore achatada na ordem da API: cada categoria, seguida das
 * subcategorias dela. Não decide nada: só leva a cor do pai para a filha e
 * monta o caminho.
 */
export function resumirCategorias(
  arvore: readonly Categoria[],
): ResumoCategoria[] {
  return arvore.flatMap((categoria) => {
    const cor = categoria.cor ?? COR_SEM_PALETA;
    const daCategoria: ResumoCategoria = {
      id: categoria.id,
      nome: categoria.nome,
      caminho: categoria.nome,
      cor,
      arquivada: categoria.arquivada,
      paiId: null,
      posicao: null,
    };
    const dasSubcategorias = categoria.subcategorias.map(
      (subcategoria, posicao): ResumoCategoria => ({
        id: subcategoria.id,
        nome: subcategoria.nome,
        caminho: `${categoria.nome}${SEPARADOR_DO_CAMINHO}${subcategoria.nome}`,
        cor,
        arquivada: subcategoria.arquivada,
        paiId: categoria.id,
        posicao,
      }),
    );
    return [daCategoria, ...dasSubcategorias];
  });
}
