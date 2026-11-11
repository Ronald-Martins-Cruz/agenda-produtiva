import {
  FATIA_DIARIA_MAXIMA_DIAS,
  FATIA_SEMANAL_MAXIMA_DIAS,
} from "../../config/constantes.js";
import { type Categoria } from "../categoria/Categoria.js";
import {
  type DataCivil,
  diasEntre,
  inicioDaSemana,
  somarDias,
  ultimoDoMes,
} from "../data-civil/DataCivil.js";
import { type CamposContaveis } from "../tarefa/MontagemOcorrencias.js";
import {
  type Agora,
  emPontos,
  pontosEmMilesimos,
  tempoDe,
  Terminadas,
} from "../produtividade/Produtividade.js";
import { minutosFeitos, type OcorrenciaDaAnalise, ramosDe } from "./Analise.js";

/**
 * As fatias das barras da Analise (design 4.4), puras: o concluido de cada
 * categoria em cada fatia do periodo. Como na tabela, so a concluida que ja
 * terminou no "agora" do navegador (design 4.1, 2).
 */

type TipoDeFatia = "dia" | "semana" | "mes";

type Periodo = { de: DataCivil; ate: DataCivil };

/** O concluido de uma categoria (ou subcategoria, ou a "geral") numa fatia. */
type ConcluidoNaFatia = { id: number; pontos: number; minutos: number };

type Fatia = Periodo & { concluido: ConcluidoNaFatia[] };

export class FatiasDaAnalise {
  readonly tipo: TipoDeFatia;
  readonly fatias: Fatia[];

  constructor(tipo: TipoDeFatia, fatias: Fatia[]) {
    this.tipo = tipo;
    this.fatias = fatias;
  }
}

/** Domingo mais seis dias: a semana do design 4.2. */
const DIAS_DEPOIS_DO_DOMINGO = 6;

/**
 * O tipo de fatia sai do tamanho do periodo, em dias contando as pontas: ate
 * `FATIA_DIARIA_MAXIMA_DIAS`, por dia; ate `FATIA_SEMANAL_MAXIMA_DIAS`, por
 * semana de domingo a sabado; acima, por mes. A primeira e a ultima fatia sao
 * cortadas nas bordas do periodo.
 */
export function fatiar(de: DataCivil, ate: DataCivil): { tipo: TipoDeFatia; fatias: Periodo[] } {
  const tipo = tipoDaFatia(diasEntre(de, ate) + 1);
  const fatias: Periodo[] = [];
  let inicio = de;
  for (;;) {
    const fim = fimDaFatia(tipo, inicio);
    if (fim >= ate) {
      fatias.push({ de: inicio, ate });
      return { tipo, fatias };
    }
    fatias.push({ de: inicio, ate: fim });
    inicio = somarDias(fim, 1);
  }
}

function tipoDaFatia(dias: number): TipoDeFatia {
  if (dias <= FATIA_DIARIA_MAXIMA_DIAS) return "dia";
  if (dias <= FATIA_SEMANAL_MAXIMA_DIAS) return "semana";
  return "mes";
}

function fimDaFatia(tipo: TipoDeFatia, inicio: DataCivil): DataCivil {
  switch (tipo) {
    case "dia":
      return inicio;
    case "semana":
      return somarDias(inicioDaSemana(inicio), DIAS_DEPOIS_DO_DOMINGO);
    case "mes":
      return ultimoDoMes(inicio);
  }
}

/** As fatias de `[de, ate]` sobre uma lista ja montada. */
export function fatiarConcluido(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  categorias: readonly Categoria[],
  de: DataCivil,
  ate: DataCivil,
  agora: Agora,
  pedida: Categoria | null,
): FatiasDaAnalise {
  const soma = new SomaDasFatias(de, ate, agora);
  for (const ocorrencia of ocorrencias) {
    soma.somar(ocorrencia.data, ocorrencia, ocorrencia.concluida, ocorrencia.minutosRealizados);
  }
  return soma.resultado(categorias, pedida);
}

/** Os pontos em milesimos (fase 55), como no painel. */
type Concluido = { pontos: number; minutos: number };

/**
 * As fatias uma ocorrencia por vez, sem guardar a lista. Soma por categoria da
 * ocorrencia; a arvore so entra no `resultado`.
 */
export class SomaDasFatias {
  private readonly tipo: TipoDeFatia;
  private readonly periodos: Periodo[];
  /** Por fatia, o concluido de cada categoria da ocorrencia. */
  private readonly somas: Map<number, Concluido>[];
  private readonly terminadas: Terminadas;

  constructor(de: DataCivil, ate: DataCivil, agora: Agora) {
    const { tipo, fatias } = fatiar(de, ate);
    this.tipo = tipo;
    this.periodos = fatias;
    this.somas = fatias.map(() => new Map<number, Concluido>());
    this.terminadas = new Terminadas(agora);
  }

  /**
   * Com o tempo realizado (fase 55): os pontos proporcionais, com teto no peso,
   * e os minutos realizados, sem teto. O "Nao fiz" nao entra: so a concluida,
   * e so depois que termina.
   */
  somar(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    minutosRealizados: number | null,
  ): void {
    if (!concluida || data > this.terminadas.ultimoDia(campos)) return;
    const daFatia = this.somas[this.indiceDa(data) ?? -1];
    if (daFatia === undefined) return;
    const soma = daFatia.get(campos.categoriaId) ?? { pontos: 0, minutos: 0 };
    const tempo = tempoDe(campos, minutosRealizados);
    soma.pontos += pontosEmMilesimos(campos.peso, tempo).feito;
    if (tempo.planejado !== null) {
      soma.minutos += minutosFeitos(tempo.planejado, tempo.realizado).feito;
    }
    daFatia.set(campos.categoriaId, soma);
  }

  /** Como `somar` em cada uma, sem tempo informado (o planejado). */
  somarVarias(datas: readonly DataCivil[], campos: CamposContaveis, concluida: boolean): void {
    if (!concluida) return;
    for (const data of datas) this.somar(data, campos, concluida, null);
  }

  /**
   * Sem `pedida`, uma entrada por categoria (ela e as subcategorias juntas);
   * com ela, a "geral" (o id dela) e cada subcategoria. Na ordem da arvore,
   * so as que tem algo concluido na fatia.
   */
  resultado(categorias: readonly Categoria[], pedida: Categoria | null): FatiasDaAnalise {
    const chaves = chavesDe(categorias, pedida);
    const fatias = this.periodos.map((periodo, i) => {
      const daFatia = this.somas[i];
      const concluido = chaves.flatMap(({ id, ids }) => {
        let pontos = 0;
        let minutos = 0;
        for (const deUma of ids) {
          const soma = daFatia?.get(deUma);
          pontos += soma?.pontos ?? 0;
          minutos += soma?.minutos ?? 0;
        }
        // Toda concluida soma algo: os pontos, ou os minutos da feita em tao
        // pouco tempo que os milesimos dela dao zero (fase 55).
        return pontos > 0 || minutos > 0 ? [{ id, pontos: emPontos(pontos), minutos }] : [];
      });
      return { de: periodo.de, ate: periodo.ate, concluido };
    });
    return new FatiasDaAnalise(this.tipo, fatias);
  }

  /** A fatia de `data`, por busca binaria nos inicios; nula fora do periodo. */
  private indiceDa(data: DataCivil): number | null {
    const ultima = this.periodos.length - 1;
    const primeira = this.periodos[0];
    if (primeira === undefined || data < primeira.de || data > (this.periodos[ultima]?.ate ?? data)) {
      return null;
    }
    let baixo = 0;
    let alto = ultima;
    while (baixo < alto) {
      const meio = Math.ceil((baixo + alto) / 2);
      if ((this.periodos[meio]?.de ?? data) <= data) baixo = meio;
      else alto = meio - 1;
    }
    return baixo;
  }
}

/** Cada entrada da fatia e quais categorias de ocorrencia ela junta. */
function chavesDe(
  categorias: readonly Categoria[],
  pedida: Categoria | null,
): { id: number; ids: number[] }[] {
  const ramos = ramosDe(categorias);
  if (pedida === null) {
    return ramos.map(({ categoria, subcategorias }) => ({
      id: categoria.id,
      ids: [categoria.id, ...subcategorias.map((s) => s.id)],
    }));
  }
  const ramo = ramos.find(({ categoria }) => categoria.id === pedida.id);
  return [pedida, ...(ramo?.subcategorias ?? [])].map(({ id }) => ({ id, ids: [id] }));
}
