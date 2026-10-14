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
