import { type DataCivil } from "../data-civil/DataCivil.js";
import {
  type MedidaMeta,
  type Meta,
  type PeriodoMeta,
  type VigenciaMeta,
} from "./Meta.js";

/**
 * A meta como a API a mostra: a definicao inteira e as vigencias do valor, em
 * ordem de `desde`. O progresso do periodo entra na fase 57, ao lado destes
 * campos.
 */
export class MetaDto {
  readonly id: number;
  readonly categoriaId: number | null;
  readonly medida: MedidaMeta;
  readonly periodo: PeriodoMeta;
  readonly de: DataCivil;
  readonly ate: DataCivil | null;
  readonly valores: VigenciaMeta[];

  constructor(meta: Meta) {
    this.id = meta.id;
    this.categoriaId = meta.categoriaId;
    this.medida = meta.medida;
    this.periodo = meta.periodo;
    this.de = meta.de;
    this.ate = meta.ate;
    this.valores = meta.valores.map(({ desde, valor }) => ({ desde, valor }));
  }
}
