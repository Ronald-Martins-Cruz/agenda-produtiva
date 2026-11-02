import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type OrigemBacklog, type Tarefa } from "./Tarefa.js";

/** O item do backlog de que a tarefa veio, na fronteira HTTP (fase 47). */
export type OrigemBacklogDto = {
  id: number;
  /** A entrada do item, em ISO. */
  criadoEm: string;
};

export function origemBacklogDto(origem: OrigemBacklog | null): OrigemBacklogDto | null {
  return origem ? { id: origem.id, criadoEm: origem.criadoEm.toISOString() } : null;
}

/**
 * Representacao HTTP da tarefa: sem `usuarioId`, com `concluida` e `naoFeita`
 * derivadas. Numa serie, `data` e a primeira ocorrencia e `concluida` e
 * `naoFeita` sao sempre falsas (as duas sao de cada ocorrencia, em
 * `GET /ocorrencias`).
 */
export class TarefaDto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly data: DataCivil;
  readonly hora: string | null;
  /** O termino (fase 21): nulo no dia inteiro; menor que `hora` = no dia seguinte. */
  readonly horaFim: string | null;
  /** A duracao da de dia inteiro (fase 53), em minutos; nula na com hora e na sem duracao. */
  readonly duracaoMinutos: number | null;
  readonly peso: number;
  /** A categoria ou subcategoria (fase 22), obrigatoria (fase 27). */
  readonly categoriaId: number;
  readonly concluida: boolean;
  readonly concluidaEm: string | null;
  /** O "Nao fiz" (fase 33): nunca `true` junto com `concluida`. */
  readonly naoFeita: boolean;
  /**
   * O tempo realizado da avulsa concluida (fase 55), em minutos; nulo = o
   * planejado. Na serie, sempre nulo (e de cada ocorrencia, em
   * `GET /ocorrencias`).
   */
  readonly minutosRealizados: number | null;
  /** Estruturada (design 8.3); nula numa avulsa. */
  readonly repeticao: Repeticao | null;
  /** O item do backlog de que a avulsa veio (fase 47); nulo = nenhum. */
  readonly itemBacklogId: number | null;
  readonly origemBacklog: OrigemBacklogDto | null;

  constructor(tarefa: Tarefa) {
    this.id = tarefa.id;
    this.titulo = tarefa.titulo;
    this.descricao = tarefa.descricao;
    this.data = tarefa.data;
    this.hora = tarefa.hora;
    this.horaFim = tarefa.horaFim;
    this.duracaoMinutos = tarefa.duracaoMinutos;
    this.peso = tarefa.peso;
    this.categoriaId = tarefa.categoriaId;
    this.concluida = tarefa.concluidaEm !== null;
    this.concluidaEm = tarefa.concluidaEm?.toISOString() ?? null;
    this.naoFeita = tarefa.naoFeitaEm !== null;
    this.minutosRealizados = tarefa.minutosRealizados;
    this.repeticao = tarefa.repeticao;
    this.itemBacklogId = tarefa.origemBacklog?.id ?? null;
    this.origemBacklog = origemBacklogDto(tarefa.origemBacklog);
  }
}

/**
 * Resposta das rotas que criam, editam, movem, concluem, marcam "Nao fiz" e
 * desmarcam: a tarefa e o `alteracaoId`, a chave de
 * `POST /alteracoes/:id/desfazer`.
 */
export class ResultadoTarefa {
  readonly tarefa: TarefaDto;
  readonly alteracaoId: number;

  constructor(tarefa: Tarefa, alteracaoId: number) {
    this.tarefa = new TarefaDto(tarefa);
    this.alteracaoId = alteracaoId;
  }
}

/** Resposta de `DELETE /tarefas/:id`: so o `alteracaoId`. */
export class ResultadoExclusao {
  readonly alteracaoId: number;

  constructor(alteracaoId: number) {
    this.alteracaoId = alteracaoId;
  }
}
