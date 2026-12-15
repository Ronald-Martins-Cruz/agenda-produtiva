import { type DataCivil } from "../data-civil/DataCivil.js";
import { emPontos, pesoEmMilesimos } from "../produtividade/Produtividade.js";
import { type CamposContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type Ocorrencia } from "../tarefa/Ocorrencia.js";
import { minutosDe } from "./Analise.js";

/**
 * A carga planejada de cada dia (design 4.4), pura: o planejado da Analise,
 * dia a dia. Recebe as ocorrencias ja montadas pelo percurso da Analise (so
 * as do periodo exato, sem a vespera, as excluidas fora, a movida na data
 * nova): quem decide o que entra no periodo e o percurso, nao a carga.
 *
 * Soma todas as ocorrencias, de qualquer estado: o planejado nao depende da
 * conclusao nem do "hoje", e por isso a carga nao le nenhum dos dois.
 */

/** O que a carga le de uma ocorrencia: a data e os campos contaveis. */
type OcorrenciaDaCarga = Pick<Ocorrencia, "data"> & CamposContaveis;

export class CargaDoDia {
  readonly data: DataCivil;
  /** A soma dos pesos de todas as ocorrencias do dia. */
  readonly pontos: number;
  /**
   * A soma das duracoes das que tem hora, inteiras no dia do inicio, e das de
   * dia inteiro com duracao (fase 53), no dia delas.
   */
  readonly minutos: number;
  /** Quantas nao tem duracao: entram nos pontos e ficam fora dos minutos. */
  readonly diaInteiro: number;

  constructor(data: DataCivil, { pontos, minutos, diaInteiro }: Carga) {
    this.data = data;
    this.pontos = pontos;
    this.minutos = minutos;
    this.diaInteiro = diaInteiro;
  }
}

/** A carga dos dias com alguma ocorrencia, em ordem de data. */
export function cargaDosDias(ocorrencias: readonly OcorrenciaDaCarga[]): CargaDoDia[] {
  const soma = new SomaDaCarga();
  for (const ocorrencia of ocorrencias) soma.somar(ocorrencia.data, ocorrencia);
  return soma.resultado();
}

type Carga = { pontos: number; minutos: number; diaInteiro: number };

/** Cada ocorrencia de dia inteiro soma um na contagem. */
const UMA_OCORRENCIA = 1;

/**
 * A carga uma ocorrencia por vez, sem guardar a lista (como a `SomaDaAnalise`).
 * Recebe a visita do percurso sem a conclusao, que ela nao le.
 */
export class SomaDaCarga {
  private readonly porDia = new Map<DataCivil, Carga>();

  somar(data: DataCivil, campos: CamposContaveis): void {
    const carga = this.porDia.get(data) ?? { pontos: 0, minutos: 0, diaInteiro: 0 };
    carga.pontos += pesoEmMilesimos(campos.peso);
    const minutos = minutosDe(campos);
    if (minutos === null) {
      carga.diaInteiro += UMA_OCORRENCIA;
    } else {
      carga.minutos += minutos;
    }
    this.porDia.set(data, carga);
  }

  /** Como `somar` em cada uma. */
  somarVarias(datas: readonly DataCivil[], campos: CamposContaveis): void {
    for (const data of datas) this.somar(data, campos);
  }

  resultado(): CargaDoDia[] {
    return [...this.porDia]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(
        ([data, carga]) =>
          new CargaDoDia(data, { ...carga, pontos: emPontos(carga.pontos) }),
      );
  }
}
