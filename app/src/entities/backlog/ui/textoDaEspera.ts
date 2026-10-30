import type { Espera } from "../model";

/** O número com a palavra no singular (1) ou no plural. */
function contagem(quantidade: number, singular: string, plural: string): string {
  return `${String(quantidade)} ${quantidade === 1 ? singular : plural}`;
}

/** "hoje", "há 1 dia", "há 12 dias", "há 1 mês", "há 3 meses", "há 2 anos". */
export function textoDaEspera(espera: Espera): string {
  switch (espera.unidade) {
    case "hoje":
      return "hoje";
    case "dias":
      return `há ${contagem(espera.quantidade, "dia", "dias")}`;
    case "meses":
      return `há ${contagem(espera.quantidade, "mês", "meses")}`;
    case "anos":
      return `há ${contagem(espera.quantidade, "ano", "anos")}`;
  }
}
