/**
 * O que a Análise mede (escopo v2 §5): os pesos ("pontos") ou a duração das
 * tarefas com horário ("horas", que a API manda em minutos). Começa em
 * pontos e fica fora da URL.
 */
export const UNIDADES = ["pontos", "horas"] as const;

export type Unidade = (typeof UNIDADES)[number];

export const UNIDADE_INICIAL: Unidade = "pontos";

export function ehUnidade(texto: string): texto is Unidade {
  return UNIDADES.some((unidade) => unidade === texto);
}

/** Uma linha da Análise, com os números nas duas unidades. */
type ComAsDuasUnidades<T> = { pontos: T; minutos: T };

/** Os números de uma linha na unidade escolhida. */
export function numerosNa<T>(unidade: Unidade, linha: ComAsDuasUnidades<T>): T {
  return unidade === "pontos" ? linha.pontos : linha.minutos;
}
