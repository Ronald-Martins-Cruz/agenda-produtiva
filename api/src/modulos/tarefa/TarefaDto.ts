import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type Tarefa } from "./Tarefa.js";

/**
 * Representacao HTTP da tarefa: sem `usuarioId`, com `concluida` derivada.
 * Numa serie, `data` e a primeira ocorrencia e `concluida` e sempre falsa (a
 * conclusao e de cada ocorrencia, em `GET /ocorrencias`).
 */
export class TarefaDto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly data: DataCivil;
  readonly hora: string | null;
  /** O termino (fase 21): nulo no dia inteiro; menor que `hora` = no dia seguinte. */
  readonly horaFim: string | null;
  readonly peso: number;
  /** A categoria ou subcategoria (fase 22); nula so na tarefa que ainda nao tem. */
  readonly categoriaId: number | null;
  readonly concluida: boolean;
  readonly concluidaEm: string | null;
  /** Estruturada (design 8.3); nula numa avulsa. */
  readonly repeticao: Repeticao | null;

  constructor(tarefa: Tarefa) {
    this.id = tarefa.id;
    this.titulo = tarefa.titulo;
    this.descricao = tarefa.descricao;
    this.data = tarefa.data;
    this.hora = tarefa.hora;
    this.horaFim = tarefa.horaFim;
    this.peso = tarefa.peso;
    this.categoriaId = tarefa.categoriaId;
    this.concluida = tarefa.concluidaEm !== null;
    this.concluidaEm = tarefa.concluidaEm?.toISOString() ?? null;
    this.repeticao = tarefa.repeticao;
  }
}

/**
 * Resposta das rotas que criam, editam, movem, concluem e desmarcam: a tarefa
 * e o `alteracaoId`, a chave de `POST /alteracoes/:id/desfazer`.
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
