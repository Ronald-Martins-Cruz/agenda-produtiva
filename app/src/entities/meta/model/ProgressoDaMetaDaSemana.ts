import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

/**
 * O período julgado de uma meta no painel "Metas da semana", como
 * `GET /metas/semana` o dá (`ProgressoMeta` no OpenAPI, handoff 57): na
 * semanal, a semana pedida; na fixa, o período inteiro dela (`ate` é o fim,
 * o "até 31/12"). `valor` e `numero` vêm na unidade gravada da medida
 * (percentual, vezes ou minutos); `numero` é nulo só na produtividade sem
 * nada que conte. O veredito é da API: a tela não julga nada.
 */
export class ProgressoDaMetaDaSemana {
  constructor(
    public readonly de: DataCivil,
    public readonly ate: DataCivil,
    public readonly valor: number,
    public readonly numero: number | null,
    public readonly veredito:
      | "atingida"
      | "nao_atingida"
      | "em_andamento"
      | "neutra"
      | "futura",
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    de,
    ate,
    valor,
    numero,
    veredito,
  }: any): ProgressoDaMetaDaSemana {
    const bruto: unknown = numero ?? null;
    return new ProgressoDaMetaDaSemana(
      dataCivil(String(de)),
      dataCivil(String(ate)),
      Number(valor),
      bruto === null ? null : Number(bruto),
      String(veredito) as ProgressoDaMetaDaSemana["veredito"],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
