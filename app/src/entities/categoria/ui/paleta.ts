import type { CorCategoria } from "../model";

/** O nome de cada cor da paleta em pt-BR, como o seletor de cor o mostra. */
export const NOME_DA_COR: Readonly<Record<CorCategoria, string>> = {
  vermelho: "Vermelho",
  laranja: "Laranja",
  amarelo: "Amarelo",
  verde: "Verde",
  turquesa: "Turquesa",
  azul: "Azul",
  anil: "Anil",
  roxo: "Roxo",
  rosa: "Rosa",
  cinza: "Cinza",
};

/** Os dois tokens de uma cor, como valores CSS que seguem o tema em vigor. */
export type TokensDaCor = {
  /** O fundo do bloco, da amostra e da fatia: `var(--categoria-verde)`. */
  fundo: string;
  /** O texto sobre o fundo (contraste de 4,5:1 ou mais): `var(--categoria-verde-foreground)`. */
  texto: string;
};

/**
 * Os tokens CSS de uma cor da paleta (`index.css`, um par por tema). Servem
 * em `style` (`backgroundColor`, `color`) e em atributos de SVG (`fill`).
 */
export function tokensDaCor(cor: CorCategoria): TokensDaCor {
  return {
    fundo: `var(--categoria-${cor})`,
    texto: `var(--categoria-${cor}-foreground)`,
  };
}

/** As cores de uma tarefa na agenda: o fundo e o texto, como valores CSS. */
export type CorDaTarefa = TokensDaCor;

/**
 * Quanto da cor da categoria fica no fundo da tarefa concluída; o resto é o
 * fundo da página (`--background`). Assim ela esmaece seguindo o tema, como a
 * concluída de antes (`--tarefa-concluida`): no claro, um tom pastel; no
 * escuro, um tom apagado. Com 25 %, o texto dela fica com contraste de 4,5:1
 * ou mais nas dez cores, nos dois temas (design §6).
 */
const PORCENTAGEM_DA_COR_NA_CONCLUIDA = 25;

/** O texto da concluída, sobre a cor esmaecida: o mesmo da concluída de antes. */
const TEXTO_DA_CONCLUIDA = "var(--tarefa-concluida-foreground)";

/**
 * A cor neutra de antes das categorias, com a concluída dela. Vale para a
 * tarefa sem categoria (só até a fase 27, enquanto o `categoriaId` pode ser
 * nulo) e enquanto as categorias da sessão não chegaram.
 */
const COR_NEUTRA: CorDaTarefa = {
  fundo: "var(--tarefa)",
  texto: "var(--tarefa-foreground)",
};
const COR_NEUTRA_CONCLUIDA: CorDaTarefa = {
  fundo: "var(--tarefa-concluida)",
  texto: TEXTO_DA_CONCLUIDA,
};

/**
 * As cores de uma tarefa a partir da cor da categoria dela: os tokens da cor
 * e, na concluída, a cor esmaecida (`color-mix` com o fundo da página) com o
 * texto da concluída. Sem cor (`null`), a neutra.
 */
export function corDaTarefa(
  cor: CorCategoria | null,
  concluida: boolean,
): CorDaTarefa {
  if (cor === null) {
    return concluida ? COR_NEUTRA_CONCLUIDA : COR_NEUTRA;
  }
  const tokens = tokensDaCor(cor);
  if (!concluida) {
    return tokens;
  }
  return {
    fundo: `color-mix(in srgb, ${tokens.fundo} ${String(PORCENTAGEM_DA_COR_NA_CONCLUIDA)}%, var(--background))`,
    texto: TEXTO_DA_CONCLUIDA,
  };
}
