import { NOME_CATEGORIA_MAXIMO } from "@/shared/config/constantes";

import type { AcaoDaLinha } from "../model";

/** O rótulo de cada ação no menu da linha. */
export const ROTULO_DA_ACAO: Readonly<Record<AcaoDaLinha, string>> = {
  renomear: "Renomear",
  cor: "Trocar a cor",
  mover: "Mover",
  arquivar: "Arquivar",
  desarquivar: "Desarquivar",
  excluir: "Excluir",
};

export const ID_ARQUIVADAS = "categorias-arquivadas";

export const TEXTOS = {
  ativas: "Categorias ativas",
  arquivadas: "Categorias arquivadas",
  nenhumaAtiva: "Nenhuma categoria ativa.",
  falhaCarga: "Não foi possível carregar as categorias.",
  falhaGenerica: "Não foi possível salvar a categoria.",
  novaCategoria: "Nova categoria",
  novaSubcategoria: "Nova subcategoria",
  nome: "Nome",
  cor: "Cor",
  para: "Para",
  semDestino: "Não há outra categoria ativa para onde mover.",
  nomeLongo: `O nome tem no máximo ${String(NOME_CATEGORIA_MAXIMO)} caracteres.`,
  semDesfazer: "Não é possível desfazer.",
  cancelar: "Cancelar",
  salvar: "Salvar",
  excluir: "Excluir",
} as const;

/** "Arquivadas (3)". */
export function rotuloDasArquivadas(total: number): string {
  return `Arquivadas (${String(total)})`;
}

/** "Ações de Saúde", o nome do botão do menu da linha. */
export function rotuloDasAcoes(nome: string): string {
  return `Ações de ${nome}`;
}

/** "Subcategorias de Saúde", a lista embaixo da categoria. */
export function rotuloDasSubcategorias(nome: string): string {
  return `Subcategorias de ${nome}`;
}

/** O título do diálogo de cada ação. */
export const TITULO = {
  novaSubcategoria: (pai: string) => `Nova subcategoria em ${pai}`,
  renomear: (nome: string) => `Renomear "${nome}"`,
  cor: (nome: string) => `Cor de "${nome}"`,
  mover: (nome: string) => `Mover "${nome}"`,
  excluir: (nome: string) => `Excluir "${nome}"?`,
} as const;

/** Quantas subcategorias saem junto ao excluir a categoria, ou `null` se nenhuma. */
export function textoDasQueSaemJunto(total: number): string | null {
  if (total === 0) {
    return null;
  }
  return total === 1
    ? "1 subcategoria sai junto."
    : `${String(total)} subcategorias saem junto.`;
}
