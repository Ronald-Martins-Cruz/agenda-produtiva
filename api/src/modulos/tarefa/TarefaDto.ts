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
  readonly peso: number;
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
    this.peso = tarefa.peso;
    this.concluida = tarefa.concluidaEm !== null;
    this.concluidaEm = tarefa.concluidaEm?.toISOString() ?? null;
    this.repeticao = tarefa.repeticao;
  }
}

/** Resposta de toda rota que altera: a tarefa e o `alteracaoId` (fase 07). */
export class ResultadoTarefa {
  readonly tarefa: TarefaDto;
  /** Sempre nulo ate a fase 07 (diario do desfazer). */
  readonly alteracaoId: null;

  constructor(tarefa: Tarefa) {
    this.tarefa = new TarefaDto(tarefa);
    this.alteracaoId = null;
  }
}
