import { type DataCivil } from "../data-civil/DataCivil.js";

export const MEDIDAS_META = ["produtividade", "vezes", "horas"] as const;
export const PERIODOS_META = ["semanal", "fixo"] as const;

export type MedidaMeta = (typeof MEDIDAS_META)[number];
export type PeriodoMeta = (typeof PERIODOS_META)[number];

/** O valor vale desde `desde` (na semanal, o domingo da semana em que comecou). */
export type VigenciaMeta = {
  desde: DataCivil;
  valor: number;
};

type DadosMeta = {
  id: number;
  usuarioId: number;
  categoriaId: number | null;
  medida: MedidaMeta;
  periodo: PeriodoMeta;
  de: DataCivil;
  ate: DataCivil | null;
  valores: VigenciaMeta[];
};

/**
 * Uma meta (escopo v3.2 3): o alvo (`categoriaId`, nulo = todas as tarefas),
 * a medida, o periodo e as vigencias do valor, em ordem de `desde`. Na
 * semanal, `ate` nulo = em andamento.
 */
export class Meta {
  readonly id: number;
  readonly usuarioId: number;
  readonly categoriaId: number | null;
  readonly medida: MedidaMeta;
  readonly periodo: PeriodoMeta;
  readonly de: DataCivil;
  readonly ate: DataCivil | null;
  readonly valores: VigenciaMeta[];

  constructor(dados: DadosMeta) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.categoriaId = dados.categoriaId;
    this.medida = dados.medida;
    this.periodo = dados.periodo;
    this.de = dados.de;
    this.ate = dados.ate;
    this.valores = dados.valores;
  }

  /** A semanal encerrada: a que ja tem o sabado da ultima semana. */
  get semanalEncerrada(): boolean {
    return this.periodo === "semanal" && this.ate !== null;
  }
}
