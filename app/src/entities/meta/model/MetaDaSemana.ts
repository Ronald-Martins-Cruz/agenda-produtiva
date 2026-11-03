import { ProgressoDaMetaDaSemana } from "./ProgressoDaMetaDaSemana";

/**
 * Uma meta no painel "Metas da semana", como `GET /metas/semana` a dá
 * (handoff 57), só com o que o painel usa: o alvo (`categoriaId`; nulo =
 * todas as tarefas, e o nome e a cor vêm de `GET /categorias`), a medida, o
 * período e o progresso dela na semana (na fixa, o do período inteiro). As
 * vigências e as datas da meta ficam de fora: o valor que vale na semana e
 * o fim da fixa já vêm no `progresso`.
 */
export class MetaDaSemana {
  constructor(
    public readonly id: number,
    public readonly categoriaId: number | null,
    public readonly medida: "produtividade" | "vezes" | "horas",
    public readonly periodo: "semanal" | "fixo",
    public readonly progresso: ProgressoDaMetaDaSemana,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    categoriaId,
    medida,
    periodo,
    progresso,
  }: any): MetaDaSemana {
    const alvo: unknown = categoriaId ?? null;
    return new MetaDaSemana(
      Number(id),
      alvo === null ? null : Number(alvo),
      String(medida) as MetaDaSemana["medida"],
      String(periodo) as MetaDaSemana["periodo"],
      ProgressoDaMetaDaSemana.deObjeto(progresso),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
