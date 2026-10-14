import type { Categoria, CorCategoria } from "@/entities/categoria";
import { PALETA_CATEGORIAS } from "@/shared/config/constantes";

/**
 * A cor que "Nova categoria" já traz escolhida: a primeira da paleta que
 * nenhuma categoria ativa usa (as arquivadas não contam); com todas em uso,
 * a primeira da paleta. É só sugestão: a cor que vale é a que o usuário
 * deixar marcada.
 */
export function corSugerida(arvore: readonly Categoria[]): CorCategoria {
  const emUso = new Set(
    arvore
      .filter((categoria) => !categoria.arquivada)
      .map((categoria) => categoria.cor),
  );
  return (
    PALETA_CATEGORIAS.find((cor) => !emUso.has(cor)) ?? PALETA_CATEGORIAS[0]
  );
}
