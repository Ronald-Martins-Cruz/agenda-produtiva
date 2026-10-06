import { comparar, type DataCivil } from "../data-civil/DataCivil.js";
import { expandir, ocorrenciaExiste } from "../repeticao/MotorRepeticao.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type ExcecaoOcorrencia } from "./ExcecaoOcorrencia.js";
import { Ocorrencia } from "./Ocorrencia.js";
import { type DadosDoPeriodo } from "./RepositorioTarefa.js";
import { type Tarefa } from "./Tarefa.js";

/**
 * Monta o que `GET /ocorrencias` devolve (design 3 e 8.3), de forma pura: as
 * avulsas, mais cada serie expandida no intervalo, com as excecoes aplicadas
 * pela data original (a excluida some; a editada usa os proprios campos e so
 * fica se a data nova cair no intervalo), mais as editadas de fora do
 * intervalo cuja data nova cai nele. A ordem sai daqui, de um lugar so.
 */
export function montarOcorrencias(
  { tarefas, excecoes }: DadosDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
): Ocorrencia[] {
  const excecoesPorSerie = agruparPorSerie(excecoes);
  const saida: Ocorrencia[] = [];

  for (const tarefa of tarefas) {
    if (tarefa.repeticao === null) {
      saida.push(ocorrenciaAvulsa(tarefa));
      continue;
    }

    const excecoesDaSerie = excecoesPorSerie.get(tarefa.id) ??
      new Map<DataCivil, ExcecaoOcorrencia>();
    const expandidas = new Set<DataCivil>();
    for (const dataOriginal of expandir(tarefa.repeticao, tarefa.data, de, ate)) {
      expandidas.add(dataOriginal);
      const ocorrencia = ocorrenciaDaSerie(
        tarefa,
        dataOriginal,
        excecoesDaSerie.get(dataOriginal),
      );
      if (ocorrencia && dentro(ocorrencia.data, de, ate)) {
        saida.push(ocorrencia);
      }
    }

    for (const excecao of excecoesDaSerie.values()) {
      if (
        !expandidas.has(excecao.dataOriginal) &&
        movidaParaDentro(tarefa.repeticao, tarefa.data, excecao, de, ate)
      ) {
        const ocorrencia = ocorrenciaDaSerie(tarefa, excecao.dataOriginal, excecao);
        if (ocorrencia) {
          saida.push(ocorrencia);
        }
      }
    }
  }

  return saida.sort(compararOcorrencias);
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
    titulo: tarefa.titulo,
    descricao: tarefa.descricao,
    peso: tarefa.peso,
    concluida: tarefa.concluidaEm !== null,
    repetida: false,
  });
}

/** `null` para a excluida. */
function ocorrenciaDaSerie(
  tarefa: Tarefa,
  dataOriginal: DataCivil,
  excecao: ExcecaoOcorrencia | undefined,
): Ocorrencia | null {
  if (excecao?.excluida) {
    return null;
  }

  const campos = excecao?.edicao ?? {
    titulo: tarefa.titulo,
    descricao: tarefa.descricao,
    data: dataOriginal,
    hora: tarefa.hora,
    peso: tarefa.peso,
  };

  return new Ocorrencia({
    tarefaId: tarefa.id,
    dataOriginal,
    ...campos,
    concluida: (excecao?.concluidaEm ?? null) !== null,
    repetida: true,
  });
}
