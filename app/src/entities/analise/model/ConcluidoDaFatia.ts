/**
 * O concluído de uma categoria (ou, no detalhe, de uma subcategoria, com a
 * "geral" no id da própria categoria) numa fatia do período, em pontos e em
 * minutos, como `GET /analise/fatias` o devolve (handoff 29). Só vem quem
 * concluiu algo na fatia; o nome e a cor se juntam pelo `id`, com o
 * `GET /analise` do mesmo período.
 */
export class ConcluidoDaFatia {
  constructor(
    public readonly id: number,
    public readonly pontos: number,
    /** A duração das concluídas com hora; a de dia inteiro dá pontos e 0 minutos. */
    public readonly minutos: number,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, pontos, minutos }: any): ConcluidoDaFatia {
    return new ConcluidoDaFatia(Number(id), Number(pontos), Number(minutos));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
