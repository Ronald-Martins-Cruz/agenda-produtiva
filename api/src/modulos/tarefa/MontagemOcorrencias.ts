import { comparar, type DataCivil } from "../data-civil/DataCivil.js";
import { expandir, ocorrenciaExiste } from "../repeticao/MotorRepeticao.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type EdicaoOcorrencia, type ExcecaoOcorrencia } from "./ExcecaoOcorrencia.js";
import { Ocorrencia } from "./Ocorrencia.js";
import { type DadosDoPeriodo } from "./RepositorioTarefa.js";
import { origemBacklogDto } from "./TarefaDto.js";
import { type Tarefa } from "./Tarefa.js";

/**
 * Monta o que `GET /ocorrencias` devolve (design 3 e 8.3), de forma pura: as
 * ocorrencias que `percorrer` visita, inteiras. A ordem sai daqui, de um
 * lugar so.
 */
export function montarOcorrencias(
  dados: DadosDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
): Ocorrencia[] {
  const saida: Ocorrencia[] = [];
  percorrer(dados, de, ate, (tarefa, dataOriginal, excecao) => {
    saida.push(
      dataOriginal === null
        ? ocorrenciaAvulsa(tarefa)
        : ocorrenciaDaSerie(tarefa, dataOriginal, excecao),
    );
  });

  return saida.sort(compararOcorrencias);
}

/**
 * As mesmas ocorrencias de `montarOcorrencias`, pelas mesmas regras, so com o
 * que se soma de cada uma: a data efetiva, os campos contaveis (os da edicao
 * "Esta tarefa", se houver), a conclusao, o "Nao fiz" (fase 33) e o tempo
 * realizado (fase 55). Sem montar a ocorrencia inteira,
 * sem lista e sem ordem. E o que a produtividade (fase 06) e a Analise (fase
 * 29) somam, sem pagar a lista e a ordenacao de centenas de milhares de
 * ocorrencias num periodo de 10 anos.
 */
export function percorrerContaveis(
  dados: DadosDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
  contaveis: VisitaDeContaveis,
): void {
  percorrer(
    dados,
    de,
    ate,
    (tarefa, dataOriginal, excecao) => {
      contaveis.uma(
        dataEfetiva(tarefa, dataOriginal, excecao),
        camposDe(tarefa, excecao),
        concluida(tarefa, excecao),
        naoFeita(tarefa, excecao),
        minutosRealizados(tarefa, excecao),
      );
    },
    (tarefa, datas) => {
      contaveis.varias(
        datas,
        tarefa,
        concluida(tarefa, undefined),
        naoFeita(tarefa, undefined),
      );
    },
  );
}

/**
 * O que se soma de uma ocorrencia, alem da data e da conclusao: com a duracao
 * da de dia inteiro (fase 53), que a poe nas horas.
 */
export type CamposContaveis = Pick<
  Tarefa,
  "peso" | "categoriaId" | "hora" | "horaFim" | "duracaoMinutos"
>;

/**
 * Quem recebe as ocorrencias: uma por vez, com o tempo realizado (fase 55), ou
 * as de uma serie que nao tem linha de `ocorrencia`, todas de uma vez (as
 * datas em ordem crescente, todas no intervalo, com os mesmos campos, a mesma
 * conclusao e o mesmo "Nao fiz", e sem tempo informado: vale o planejado).
 */
type VisitaDeContaveis = {
  uma(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
    minutosRealizados: number | null,
  ): void;
  varias(
    datas: readonly DataCivil[],
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
  ): void;
};

/**
 * Uma ocorrencia visivel: a avulsa (`dataOriginal` nula) ou a de uma serie,
 * com a linha de `ocorrencia` dela, se houver.
 */
type Visita = (
  tarefa: Tarefa,
  dataOriginal: DataCivil | null,
  excecao: ExcecaoOcorrencia | undefined,
) => void;

/**
 * As ocorrencias de uma serie que nao tem linha de `ocorrencia`: as datas da
 * expansao, em ordem crescente, todas no intervalo, que ficam como a serie.
 */
type VisitaDeSerie = (tarefa: Tarefa, datas: readonly DataCivil[]) => void;

/**
 * As regras de quais ocorrencias aparecem em `[de, ate]`, num lugar so, sem
 * ordem: as avulsas, mais cada serie expandida no intervalo, com as excecoes
 * aplicadas pela data original (a excluida some; a editada so fica se a data
 * nova cair no intervalo), mais as editadas de fora do intervalo cuja data
 * nova cai nele. Com `visitarSerie`, as ocorrencias sem linha de cada serie
 * vao juntas, numa visita so, e as outras uma a uma.
 */
function percorrer(
  { tarefas, excecoes }: DadosDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
  visitar: Visita,
  visitarSerie?: VisitaDeSerie,
): void {
  const excecoesPorSerie = agruparPorSerie(excecoes);

  for (const tarefa of tarefas) {
    if (tarefa.repeticao === null) {
      visitar(tarefa, null, undefined);
      continue;
    }

    const excecoesDaSerie = excecoesPorSerie.get(tarefa.id);
    const datas = expandir(tarefa.repeticao, tarefa.data, de, ate);
    if (excecoesDaSerie === undefined && visitarSerie !== undefined) {
      visitarSerie(tarefa, datas);
      continue;
    }

    const semLinha: DataCivil[] | undefined = visitarSerie ? [] : undefined;
    for (const dataOriginal of datas) {
      const excecao = excecoesDaSerie?.get(dataOriginal);
      if (excecao === undefined && semLinha !== undefined) {
        semLinha.push(dataOriginal);
      } else if (
        !excecao?.excluida &&
        dentro(dataEfetiva(tarefa, dataOriginal, excecao), de, ate)
      ) {
        visitar(tarefa, dataOriginal, excecao);
      }
    }
    if (semLinha !== undefined) {
      visitarSerie?.(tarefa, semLinha);
    }

    // A expansao so visita datas originais do intervalo, e a movida para
    // dentro tem a data original fora dele: nenhuma e visitada duas vezes.
    for (const excecao of excecoesDaSerie?.values() ?? []) {
      if (movidaParaDentro(tarefa.repeticao, tarefa.data, excecao, de, ate)) {
        visitar(tarefa, excecao.dataOriginal, excecao);
      }
    }
  }
}

const colador = new Intl.Collator("pt-BR");

/**
 * `data`, `hora` (nula primeiro), `titulo` pelo colador pt-BR, `tarefaId` e
 * `dataOriginal` (nula primeiro).
 */
function compararOcorrencias(a: Ocorrencia, b: Ocorrencia): number {
  return (
    comparar(a.data, b.data) ||
    compararNulaPrimeiro(a.hora, b.hora) ||
    colador.compare(a.titulo, b.titulo) ||
    a.tarefaId - b.tarefaId ||
    compararNulaPrimeiro(a.dataOriginal, b.dataOriginal)
  );
}

/** Para textos de largura fixa (`HH:mm`, `AAAA-MM-DD`), a ordem do texto e a do valor. */
function compararNulaPrimeiro(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}

function dentro(data: DataCivil, de: DataCivil, ate: DataCivil): boolean {
  return comparar(de, data) <= 0 && comparar(data, ate) <= 0;
}

function agruparPorSerie(
  excecoes: ExcecaoOcorrencia[],
): Map<number, Map<DataCivil, ExcecaoOcorrencia>> {
  const porSerie = new Map<number, Map<DataCivil, ExcecaoOcorrencia>>();
  for (const excecao of excecoes) {
    const daSerie = porSerie.get(excecao.tarefaId) ?? new Map<DataCivil, ExcecaoOcorrencia>();
    daSerie.set(excecao.dataOriginal, excecao);
    porSerie.set(excecao.tarefaId, daSerie);
  }
  return porSerie;
}

/**
 * Editada, nao excluida, com a data nova no intervalo e a data original fora
 * dele, sendo uma ocorrencia de verdade da serie (uma linha orfa nao aparece).
 */
function movidaParaDentro(
  repeticao: Repeticao,
  inicio: DataCivil,
  excecao: ExcecaoOcorrencia,
  de: DataCivil,
  ate: DataCivil,
): boolean {
  return (
    !excecao.excluida &&
    excecao.edicao !== null &&
    dentro(excecao.edicao.data, de, ate) &&
    !dentro(excecao.dataOriginal, de, ate) &&
    ocorrenciaExiste(repeticao, inicio, excecao.dataOriginal)
  );
}

function ocorrenciaAvulsa(tarefa: Tarefa): Ocorrencia {
  return new Ocorrencia({
    tarefaId: tarefa.id,
    dataOriginal: null,
    data: tarefa.data,
    hora: tarefa.hora,
    horaFim: tarefa.horaFim,
    duracaoMinutos: tarefa.duracaoMinutos,
    titulo: tarefa.titulo,
    descricao: tarefa.descricao,
    peso: tarefa.peso,
    categoriaId: tarefa.categoriaId,
    concluida: concluida(tarefa, undefined),
    naoFeita: naoFeita(tarefa, undefined),
    minutosRealizados: minutosRealizados(tarefa, undefined),
    repetida: false,
    itemBacklogId: tarefa.origemBacklog?.id ?? null,
    origemBacklog: origemBacklogDto(tarefa.origemBacklog),
  });
}

/** A ocorrencia de uma serie que `percorrer` visitou (nunca a excluida). */
function ocorrenciaDaSerie(
  tarefa: Tarefa,
  dataOriginal: DataCivil,
  excecao: ExcecaoOcorrencia | undefined,
): Ocorrencia {
  const campos = camposDe(tarefa, excecao);

  return new Ocorrencia({
    tarefaId: tarefa.id,
    dataOriginal,
    data: dataEfetiva(tarefa, dataOriginal, excecao),
    hora: campos.hora,
    horaFim: campos.horaFim,
    duracaoMinutos: campos.duracaoMinutos,
    titulo: campos.titulo,
    descricao: campos.descricao,
    peso: campos.peso,
    categoriaId: campos.categoriaId,
    concluida: concluida(tarefa, excecao),
    naoFeita: naoFeita(tarefa, excecao),
    minutosRealizados: minutosRealizados(tarefa, excecao),
    repetida: true,
    itemBacklogId: null,
    origemBacklog: null,
  });
}

/**
 * Os campos que valem na ocorrencia: os da edicao "Esta tarefa", se houver;
 * senao, os da tarefa. Um lugar so para a montagem e para as somas.
 */
function camposDe(
  tarefa: Tarefa,
  excecao: ExcecaoOcorrencia | undefined,
): Omit<EdicaoOcorrencia, "data"> {
  return excecao?.edicao ?? tarefa;
}

/** A data onde a ocorrencia esta: a nova, na editada (movida). */
function dataEfetiva(
  tarefa: Tarefa,
  dataOriginal: DataCivil | null,
  excecao: ExcecaoOcorrencia | undefined,
): DataCivil {
  return excecao?.edicao?.data ?? dataOriginal ?? tarefa.data;
}

/** A avulsa pela tarefa; a ocorrencia de serie pela linha dela. */
function concluida(tarefa: Tarefa, excecao: ExcecaoOcorrencia | undefined): boolean {
  if (tarefa.repeticao === null) {
    return tarefa.concluidaEm !== null;
  }
  return (excecao?.concluidaEm ?? null) !== null;
}

/**
 * O tempo realizado (fase 55), como a conclusao: o da avulsa pela tarefa, o da
 * ocorrencia pela linha. Nulo = o planejado (a serie sem linha tambem).
 */
function minutosRealizados(tarefa: Tarefa, excecao: ExcecaoOcorrencia | undefined): number | null {
  if (tarefa.repeticao === null) {
    return tarefa.minutosRealizados;
  }
  return excecao?.minutosRealizados ?? null;
}

/** O "Nao fiz" (fase 33), como a conclusao: a avulsa pela tarefa, a ocorrencia pela linha. */
function naoFeita(tarefa: Tarefa, excecao: ExcecaoOcorrencia | undefined): boolean {
  if (tarefa.repeticao === null) {
    return tarefa.naoFeitaEm !== null;
  }
  return (excecao?.naoFeitaEm ?? null) !== null;
}
