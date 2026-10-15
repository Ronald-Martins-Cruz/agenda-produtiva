/** As visões da agenda (design §5.2). A URL usa estes mesmos nomes. */
export const VISOES = ["dia", "semana", "mes"] as const;

export type Visao = (typeof VISOES)[number];

export function ehVisao(texto: string | undefined): texto is Visao {
  return VISOES.some((visao) => visao === texto);
}
