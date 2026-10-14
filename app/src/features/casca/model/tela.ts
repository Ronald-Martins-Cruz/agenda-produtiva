/**
 * As telas que a gaveta de navegação lista, na ordem em que aparecem (escopo
 * da v2, §4). A casca é a moldura comum das três.
 */
export const TELAS = ["agenda", "analise", "categorias"] as const;

export type Tela = (typeof TELAS)[number];

/** Para onde o link de cada tela da gaveta leva (a rota de layout monta). */
export type DestinosDaGaveta = Record<Tela, string>;
