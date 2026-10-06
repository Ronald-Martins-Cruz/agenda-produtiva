import { type Pool } from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { type DataCivil, dataCivil } from "../data-civil/DataCivil.js";
import { Ocorrencia } from "./Ocorrencia.js";
import {
  type DadosTarefa,
  type RepositorioTarefa,
} from "./RepositorioTarefa.js";
import { Tarefa } from "./Tarefa.js";

type LinhaTarefa = {
  id: string | number;
  usuarioId: string | number;
  titulo: string;
  descricao: string;
  data: string;
  hora: string | null;
  peso: number;
  concluidaEm: Date | null;
};

type LinhaOcorrencia = {
  tarefaId: string | number;
  data: string;
  hora: string | null;
  titulo: string;
  descricao: string;
  peso: number;
  concluida: boolean;
};

// `hora` volta como HH:mm (o `time` do pg traria HH:mm:ss).
const COLUNAS_TAREFA = `
  id,
  usuario_id as "usuarioId",
  titulo,
  descricao,
  data,
  to_char(hora, 'HH24:MI') as hora,
  peso,
  concluida_em as "concluidaEm"
`;

export class RepositorioTarefaEmBDR implements RepositorioTarefa {
  constructor(private readonly pool: Pool) {}

  async criar(
    usuarioId: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa> {
    try {
      const { rows } = await this.pool.query<LinhaTarefa>(
        `
          insert into tarefa
            (usuario_id, titulo, descricao, data, hora, peso, criado_em, atualizado_em)
          values ($1, $2, $3, $4, $5, $6, $7, $7)
          returning ${COLUNAS_TAREFA}
        `,
        [
          usuarioId,
          dados.titulo,
          dados.descricao,
          dados.data,
          dados.hora,
          dados.peso,
          agora,
        ],
      );

      const tarefa = this.mapearPrimeiraLinha(rows);
      if (!tarefa) {
        throw new RepositorioException("Erro ao criar tarefa");
      }

      return tarefa;
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }

      throw new RepositorioException("Erro ao criar tarefa", error);
    }
  }

  async buscarPorId(usuarioId: number, id: number): Promise<Tarefa | null> {
    try {
      const { rows } = await this.pool.query<LinhaTarefa>(
        `
          select ${COLUNAS_TAREFA}
          from tarefa
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar tarefa", error);
    }
  }

  async atualizar(
    usuarioId: number,
    id: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa | null> {
    try {
      const { rows } = await this.pool.query<LinhaTarefa>(
        `
          update tarefa
          set titulo = $3,
              descricao = $4,
              data = $5,
              hora = $6,
              peso = $7,
              atualizado_em = $8
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_TAREFA}
        `,
        [
          id,
          usuarioId,
          dados.titulo,
          dados.descricao,
          dados.data,
          dados.hora,
          dados.peso,
          agora,
        ],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao atualizar tarefa", error);
    }
  }

  async definirConclusao(
    usuarioId: number,
    id: number,
    concluidaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null> {
    try {
      // Concluir uma tarefa ja concluida preserva o instante original
      // (idempotencia); desmarcar zera.
      const { rows } = await this.pool.query<LinhaTarefa>(
        `
          update tarefa
          set concluida_em = case
                when $3::timestamptz is null then null
                else coalesce(concluida_em, $3::timestamptz)
              end,
              atualizado_em = $4
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_TAREFA}
        `,
        [id, usuarioId, concluidaEm, agora],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao concluir tarefa", error);
    }
  }

  async excluir(usuarioId: number, id: number): Promise<boolean> {
    try {
      const { rowCount } = await this.pool.query(
        "delete from tarefa where id = $1 and usuario_id = $2",
        [id, usuarioId],
      );

      return (rowCount ?? 0) > 0;
    } catch (error) {
      throw new RepositorioException("Erro ao excluir tarefa", error);
    }
  }

  async listarOcorrencias(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
  ): Promise<Ocorrencia[]> {
    try {
      const { rows } = await this.pool.query<LinhaOcorrencia>(
        `
          select
            id as "tarefaId",
            data,
            to_char(hora, 'HH24:MI') as hora,
            titulo,
            descricao,
            peso,
            concluida_em is not null as concluida
          from tarefa
          where usuario_id = $1 and data between $2 and $3
          order by data, hora asc nulls first, titulo, id
        `,
        [usuarioId, de, ate],
      );

      return rows.map(
        (linha) =>
          new Ocorrencia({
            tarefaId: Number(linha.tarefaId),
            dataOriginal: null,
            data: dataCivil(linha.data),
            hora: linha.hora,
            titulo: linha.titulo,
            descricao: linha.descricao,
            peso: linha.peso,
            concluida: linha.concluida,
            repetida: false,
          }),
      );
    } catch (error) {
      throw new RepositorioException("Erro ao listar ocorrencias", error);
    }
  }

  private mapearPrimeiraLinha(linhas: LinhaTarefa[]): Tarefa | null {
    const linha = linhas[0];
    if (!linha) {
      return null;
    }

    return new Tarefa({
      id: Number(linha.id),
      usuarioId: Number(linha.usuarioId),
      titulo: linha.titulo,
      descricao: linha.descricao,
      data: dataCivil(linha.data),
      hora: linha.hora,
      peso: linha.peso,
      concluidaEm: linha.concluidaEm,
    });
  }
}
