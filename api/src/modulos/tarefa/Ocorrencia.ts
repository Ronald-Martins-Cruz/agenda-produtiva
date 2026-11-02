import { type DataCivil } from "../data-civil/DataCivil.js";
import { type OrigemBacklogDto } from "./TarefaDto.js";

type DadosOcorrencia = {
  tarefaId: number;
  dataOriginal: DataCivil | null;
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
  duracaoMinutos: number | null;
  titulo: string;
  descricao: string;
  peso: number;
  categoriaId: number;
  concluida: boolean;
  naoFeita: boolean;
  minutosRealizados: number | null;
  repetida: boolean;
  itemBacklogId: number | null;
  origemBacklog: OrigemBacklogDto | null;
};

/**
 * O que `GET /ocorrencias` devolve: uma tarefa avulsa (`dataOriginal` nula,
 * `repetida` falsa) ou, a partir da fase 04, uma ocorrencia de serie. A forma
 * e a mesma que o app consome (fases 04 a 06 dependem dela).
 */
export class Ocorrencia {
  readonly tarefaId: number;
  readonly dataOriginal: DataCivil | null;
  readonly data: DataCivil;
  readonly hora: string | null;
  /** O termino (fase 21): nulo no dia inteiro; menor que `hora` = no dia seguinte. */
  readonly horaFim: string | null;
  /**
   * A duracao da de dia inteiro (fase 53), em minutos: a da editada, na
   * ocorrencia editada; senao, a da tarefa. Nula na com hora e na sem duracao.
   */
  readonly duracaoMinutos: number | null;
  readonly titulo: string;
  readonly descricao: string;
  readonly peso: number;
  /**
   * A categoria (fase 22): a da editada, na ocorrencia editada; senao, a da
   * tarefa.
   */
  readonly categoriaId: number;
  readonly concluida: boolean;
  /**
   * O "Nao fiz" (fase 33): fechada sem ser concluida. Nunca `true` junto com
   * `concluida`.
   */
  readonly naoFeita: boolean;
  /**
   * O tempo realizado (fase 55), em minutos, so na concluida com duracao: o
   * da avulsa ou o da linha da ocorrencia. Nulo = o planejado.
   */
  readonly minutosRealizados: number | null;
  readonly repetida: boolean;
  /** O item do backlog da avulsa ligada (fase 47); nulo na serie e na sem ligacao. */
  readonly itemBacklogId: number | null;
  readonly origemBacklog: OrigemBacklogDto | null;

  constructor(dados: DadosOcorrencia) {
    this.tarefaId = dados.tarefaId;
    this.dataOriginal = dados.dataOriginal;
    this.data = dados.data;
    this.hora = dados.hora;
    this.horaFim = dados.horaFim;
    this.duracaoMinutos = dados.duracaoMinutos;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.peso = dados.peso;
    this.categoriaId = dados.categoriaId;
    this.concluida = dados.concluida;
    this.naoFeita = dados.naoFeita;
    this.minutosRealizados = dados.minutosRealizados;
    this.repetida = dados.repetida;
    this.itemBacklogId = dados.itemBacklogId;
    this.origemBacklog = dados.origemBacklog;
  }
}
