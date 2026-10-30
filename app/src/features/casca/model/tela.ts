/**
 * As telas que a gaveta de navegação lista, na ordem em que aparecem (escopo
 * da v2, §4; o Backlog, entre a Agenda e a Análise, desde a v3.1). A casca é
 * a moldura comum das quatro.
 */
export const TELAS = ["agenda", "backlog", "analise", "categorias"] as const;

export type Tela = (typeof TELAS)[number];

/** Para onde o link de cada tela da gaveta leva (a rota de layout monta). */
export type DestinosDaGaveta = Record<Tela, string>;
