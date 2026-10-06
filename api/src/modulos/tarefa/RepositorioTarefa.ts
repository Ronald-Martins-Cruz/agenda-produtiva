import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Ocorrencia } from "./Ocorrencia.js";
import { type Tarefa } from "./Tarefa.js";

export type DadosTarefa = {
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  peso: number;
};

/**
 * Toda operacao recebe o `usuarioId`: tarefa de outro usuario e tratada como
 * inexistente (`null` / `false`), nunca como proibida.
 */
export interface RepositorioTarefa {
  criar(usuarioId: number, dados: DadosTarefa, agora: Date): Promise<Tarefa>;
  buscarPorId(usuarioId: number, id: number): Promise<Tarefa | null>;
  atualizar(
    usuarioId: number,
    id: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa | null>;
  /** Idempotente: concluir de novo preserva o instante original. */
  definirConclusao(
    usuarioId: number,
    id: number,
    concluidaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null>;
  excluir(usuarioId: number, id: number): Promise<boolean>;
  listarOcorrencias(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
  ): Promise<Ocorrencia[]>;
}
