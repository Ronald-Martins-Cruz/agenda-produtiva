/**
 * As visões da agenda (design §5.2). A URL usa estes mesmos nomes. O Mês
 * saiu na v3 (escopo v3 §8): `/mes/...` só redireciona para a semana.
 */
export const VISOES = ["dia", "semana"] as const;

export type Visao = (typeof VISOES)[number];

export function ehVisao(texto: string | undefined): texto is Visao {
  return VISOES.some((visao) => visao === texto);
}
