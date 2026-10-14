import {
  SEPARADOR_DO_CAMINHO,
  type Categoria,
  type CorCategoria,
} from "@/entities/categoria";

/**
 * Uma linha de primeiro nível de uma seção da tela: a categoria (ou a
 * subcategoria arquivada sozinha), o nome que a linha mostra, a cor da
 * amostra (só na categoria) e as subcategorias que aparecem embaixo dela.
 */
export type LinhaDaSecao = {
  categoria: Categoria;
  /** O nome; na subcategoria arquivada sozinha, o caminho ("Saúde › Sono"). */
  nome: string;
  /** A cor da amostra; nula na subcategoria. */
  cor: CorCategoria | null;
  subcategorias: readonly Categoria[];
};

/** As duas seções da tela, na ordem da API. */
export type SecoesDaTela = {
  /** As categorias ativas, cada uma com as subcategorias ativas dela. */
  ativas: readonly LinhaDaSecao[];
  /**
   * As arquivadas: a categoria arquivada, com as subcategorias dela, e a
   * subcategoria arquivada de uma categoria ativa, sozinha, com o caminho.
   */
  arquivadas: readonly LinhaDaSecao[];
  /** Quantas categorias e subcategorias estão arquivadas (o N de "Arquivadas (N)"). */
  totalArquivadas: number;
};

/**
 * Separa a árvore da API nas duas seções da tela pelo `arquivada` de cada
 * uma, sem reordenar nada. Não decide regra: arquivar e desarquivar são da
 * API, que já devolve marcadas as que saíram junto.
 */
export function secoesDaTela(arvore: readonly Categoria[]): SecoesDaTela {
  const ativas: LinhaDaSecao[] = [];
  const arquivadas: LinhaDaSecao[] = [];
  let totalArquivadas = 0;

  for (const categoria of arvore) {
    const subArquivadas = categoria.subcategorias.filter((sub) => sub.arquivada);
    totalArquivadas += subArquivadas.length + (categoria.arquivada ? 1 : 0);

    if (categoria.arquivada) {
      arquivadas.push({
        categoria,
        nome: categoria.nome,
        cor: categoria.cor,
        subcategorias: categoria.subcategorias,
      });
      continue;
    }
    ativas.push({
      categoria,
      nome: categoria.nome,
      cor: categoria.cor,
      subcategorias: categoria.subcategorias.filter((sub) => !sub.arquivada),
    });
    for (const sub of subArquivadas) {
      arquivadas.push({
        categoria: sub,
        nome: `${categoria.nome}${SEPARADOR_DO_CAMINHO}${sub.nome}`,
        cor: null,
        subcategorias: [],
      });
    }
  }

  return { ativas, arquivadas, totalArquivadas };
}
