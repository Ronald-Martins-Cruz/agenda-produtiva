import { useCategorias } from "@/entities/categoria";

import { TEXTOS } from "./_textos";
import type { AlvoDaMeta } from "./_tipos";

/**
 * O alvo de uma meta pelo `categoriaId` (nulo = todas as tarefas): o caminho
 * ("Saúde › Atividade física") e a cor da categoria, da árvore da sessão
 * (`useCategorias().buscar`, ativa ou arquivada). Enquanto a árvore não
 * chega, o texto fica vazio.
 */
export function useAlvoDaMeta(categoriaId: number | null): AlvoDaMeta {
  const { buscar } = useCategorias();
  if (categoriaId === null) {
    return { texto: TEXTOS.todas, cor: null };
  }
  const categoria = buscar(categoriaId);
  return categoria === null
    ? { texto: "", cor: null }
    : { texto: categoria.caminho, cor: categoria.cor };
}
