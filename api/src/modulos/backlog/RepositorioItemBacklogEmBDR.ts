import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../alteracao/RepositorioAlteracaoEmBDR.js";
import { dataCivil } from "../data-civil/DataCivil.js";
import { AgendamentoItemBacklog } from "./AgendamentoItemBacklog.js";
import { ItemBacklog, type SituacaoItemBacklog } from "./ItemBacklog.js";
import {
  type DadosAtualizarItemBacklog,
  type DadosCriarItemBacklog,
  type ItemReordenacao,
  type RepositorioItemBacklog,
} from "./RepositorioItemBacklog.js";

type LinhaItemBacklog = {
  id: string | number;
  usuario_id: string | number;
  titulo: string;
  descricao: string;
  peso: number;
  categoria_id: string | number;
  ordem: number;
  situacao: SituacaoItemBacklog;
  descartado_em: Date | null;
  concluido_em: Date | null;
  criado_em: Date;
  atualizado_em: Date;
};

type LinhaAgendamento = {
  item_backlog_id: string | number;
  id: string | number;
  data: string;
  hora: string | null;
  hora_fim: string | null;
  peso: number;
  concluida_em: Date | null;
  nao_feita_em: Date | null;
};

const COLUNAS_ITEM_BACKLOG = `
  id, usuario_id, titulo, descricao, peso, categoria_id, ordem,
  situacao, descartado_em, concluido_em, criado_em, atualizado_em
`;

export class RepositorioItemBacklogEmBDR implements RepositorioItemBacklog {
  constructor(
    private readonly pool: Pool,
    private readonly cliente?: PoolClient,
  ) {}

  async emTransacao<T>(
    operacao: (repositorio: RepositorioItemBacklog) => Promise<T>,
  ): Promise<T> {
    if (this.cliente) {
      return operacao(this);
    }

    const cliente = await this.pool.connect().catch((error: unknown) => {
      throw new RepositorioException("Erro ao abrir a transacao", error);
    });
    try {
      await this.controlarTransacao(cliente, "begin");
      const resultado = await operacao(
        new RepositorioItemBacklogEmBDR(this.pool, cliente),
      );
      await this.controlarTransacao(cliente, "commit");
      return resultado;
    } catch (error) {
      await cliente.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      cliente.release();
    }
  }

  registrador(): RegistradorAlteracao {
    if (!this.cliente) {
      throw new RepositorioException(
        "O diario do desfazer so grava dentro de uma transacao",
      );
    }

    return new RepositorioAlteracaoEmBDR(this.pool, this.cliente);
  }

  async buscarPorId(usuarioId: number, id: number): Promise<ItemBacklog | null> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          select ${COLUNAS_ITEM_BACKLOG}
          from item_backlog
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId],
      );

      const linha = rows[0];
      return linha ? this.mapearLinha(linha) : null;
    } catch (error) {
      throw new RepositorioException("Erro ao buscar item do backlog", error);
    }
  }

  async listarPorUsuario(usuarioId: number): Promise<ItemBacklog[]> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          select ${COLUNAS_ITEM_BACKLOG}
          from item_backlog
          where usuario_id = $1
          order by ordem asc, id asc
        `,
        [usuarioId],
      );

      return rows.map((l) => this.mapearLinha(l));
    } catch (error) {
      throw new RepositorioException("Erro ao listar itens do backlog", error);
    }
  }

  async obterProximaOrdem(
    usuarioId: number,
    categoriaIdOuRaiz: number,
  ): Promise<number> {
    try {
      const { rows } = await this.consultar<{ proxima_ordem: string | number }>(
        `
          select coalesce(max(ordem) + 1, 0) as proxima_ordem
          from item_backlog
          where usuario_id = $1
            and situacao = 'quadro'
            and categoria_id in (
              select id from categoria where (id = $2 or pai_id = $2) and usuario_id = $1
            )
        `,
        [usuarioId, categoriaIdOuRaiz],
      );

      return Number(rows[0]?.proxima_ordem ?? 0);
    } catch (error) {
      throw new RepositorioException("Erro ao calcular proxima ordem", error);
    }
  }

  async criar(
    usuarioId: number,
    dados: DadosCriarItemBacklog,
    agora: Date,
  ): Promise<ItemBacklog> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          insert into item_backlog
            (usuario_id, titulo, descricao, peso, categoria_id, ordem, situacao, criado_em, atualizado_em)
          values ($1, $2, $3, $4, $5, $6, 'quadro', $7, $7)
          returning ${COLUNAS_ITEM_BACKLOG}
        `,
        [
          usuarioId,
          dados.titulo,
          dados.descricao,
          dados.peso,
          dados.categoriaId,
          dados.ordem,
          agora,
        ],
      );

      const linha = rows[0];
      if (!linha) {
        throw new RepositorioException("Erro ao criar item do backlog");
      }

      return this.mapearLinha(linha);
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }
      throw new RepositorioException("Erro ao criar item do backlog", error);
    }
  }

  async atualizar(
    usuarioId: number,
    id: number,
    dados: DadosAtualizarItemBacklog,
    agora: Date,
  ): Promise<ItemBacklog> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          update item_backlog
          set
            titulo = coalesce($3, titulo),
            descricao = coalesce($4, descricao),
            peso = coalesce($5, peso),
            categoria_id = coalesce($6, categoria_id),
            ordem = coalesce($7, ordem),
            atualizado_em = $8
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_ITEM_BACKLOG}
        `,
        [
          id,
          usuarioId,
          dados.titulo ?? null,
          dados.descricao ?? null,
          dados.peso ?? null,
          dados.categoriaId ?? null,
          dados.ordem ?? null,
          agora,
        ],
      );

      const linha = rows[0];
      if (!linha) {
        throw new RepositorioException("Erro ao atualizar item do backlog");
      }

      return this.mapearLinha(linha);
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }
      throw new RepositorioException("Erro ao atualizar item do backlog", error);
    }
  }

  async reordenar(
    usuarioId: number,
    itens: readonly ItemReordenacao[],
    agora: Date,
  ): Promise<void> {
    try {
      for (const item of itens) {
        await this.consultar(
          `
            update item_backlog
            set categoria_id = $3, ordem = $4, atualizado_em = $5
            where id = $1 and usuario_id = $2
          `,
          [item.id, usuarioId, item.categoriaId, item.ordem, agora],
        );
      }
    } catch (error) {
      throw new RepositorioException("Erro ao reordenar itens do backlog", error);
    }
  }

  async descartar(
    usuarioId: number,
    id: number,
    agora: Date,
  ): Promise<ItemBacklog> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          update item_backlog
          set situacao = 'descartado', descartado_em = $3, atualizado_em = $3
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_ITEM_BACKLOG}
        `,
        [id, usuarioId, agora],
      );

      const linha = rows[0];
      if (!linha) {
        throw new RepositorioException("Erro ao descartar item do backlog");
      }

      return this.mapearLinha(linha);
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }
      throw new RepositorioException("Erro ao descartar item do backlog", error);
    }
  }

  async restaurar(
    usuarioId: number,
    id: number,
    novaOrdem: number,
    agora: Date,
  ): Promise<ItemBacklog> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          update item_backlog
          set situacao = 'quadro', descartado_em = null, ordem = $3, atualizado_em = $4
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_ITEM_BACKLOG}
        `,
        [id, usuarioId, novaOrdem, agora],
      );

      const linha = rows[0];
      if (!linha) {
        throw new RepositorioException("Erro ao restaurar item do backlog");
      }

      return this.mapearLinha(linha);
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }
      throw new RepositorioException("Erro ao restaurar item do backlog", error);
    }
  }

  async excluir(usuarioId: number, id: number): Promise<void> {
    try {
      await this.consultar(
        "delete from item_backlog where id = $1 and usuario_id = $2",
        [id, usuarioId],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao excluir item do backlog", error);
    }
  }

  async possuiTarefaPendente(id: number): Promise<boolean> {
    try {
      const { rows } = await this.consultar<{ exists: boolean }>(
        `
          select exists (
            select 1 from tarefa
            where item_backlog_id = $1 and concluida_em is null and nao_feita_em is null
          ) as exists
        `,
        [id],
      );

      return Boolean(rows[0]?.exists);
    } catch (error) {
      throw new RepositorioException(
        "Erro ao verificar tarefa pendente do item",
        error,
      );
    }
  }

  async buscarParaAlterar(
    usuarioId: number,
    id: number,
  ): Promise<ItemBacklog | null> {
    try {
      const { rows } = await this.consultar<LinhaItemBacklog>(
        `
          select ${COLUNAS_ITEM_BACKLOG}
          from item_backlog
          where id = $1 and usuario_id = $2
          for update
        `,
        [id, usuarioId],
      );

      const linha = rows[0];
      return linha ? this.mapearLinha(linha) : null;
    } catch (error) {
      throw new RepositorioException("Erro ao buscar item do backlog", error);
    }
  }

  async listarAgendamentos(
    usuarioId: number,
    itensIds?: readonly number[],
  ): Promise<AgendamentoItemBacklog[]> {
    try {
      const { rows } = await this.consultar<LinhaAgendamento>(
        `
          select
            t.item_backlog_id,
            t.id,
            t.data,
            to_char(t.hora, 'HH24:MI') as hora,
            to_char(t.hora_fim, 'HH24:MI') as hora_fim,
            t.peso,
            t.concluida_em,
            t.nao_feita_em
          from tarefa t
          where t.usuario_id = $1
            and t.item_backlog_id is not null
            and ($2::bigint[] is null or t.item_backlog_id = any($2::bigint[]))
          order by t.data desc, t.hora desc nulls last, t.id desc
        `,
        [usuarioId, itensIds === undefined ? null : [...itensIds]],
      );

      return rows.map(
        (linha) =>
          new AgendamentoItemBacklog({
            itemBacklogId: Number(linha.item_backlog_id),
            tarefaId: Number(linha.id),
            data: dataCivil(linha.data),
            hora: linha.hora,
            horaFim: linha.hora_fim,
            peso: Number(linha.peso),
            concluidaEm: linha.concluida_em,
            naoFeitaEm: linha.nao_feita_em,
          }),
      );
    } catch (error) {
      throw new RepositorioException("Erro ao listar os agendamentos do backlog", error);
    }
  }

  async sincronizarSituacao(
    usuarioId: number,
    id: number,
    agora: Date,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          update item_backlog ib
          set situacao = alvo.situacao,
              concluido_em = case when alvo.situacao = 'concluido' then $3::timestamptz end,
              atualizado_em = $3
          from (
            select case
              when exists (
                select 1 from tarefa t
                where t.item_backlog_id = $1
                  and t.usuario_id = $2
                  and t.concluida_em is not null
              ) then 'concluido'
              else 'quadro'
            end as situacao
          ) alvo
          where ib.id = $1
            and ib.usuario_id = $2
            and ib.situacao <> 'descartado'
            and ib.situacao <> alvo.situacao
        `,
        [id, usuarioId, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao atualizar a situacao do item", error);
    }
  }

  private consultar<L extends QueryResultRow>(
    texto: string,
    valores: unknown[],
  ): Promise<QueryResult<L>> {
    return this.cliente
      ? this.cliente.query<L>(texto, valores)
      : this.pool.query<L>(texto, valores);
  }

  private async controlarTransacao(
    cliente: PoolClient,
    comando: "begin" | "commit",
  ): Promise<void> {
    try {
      await cliente.query(comando);
    } catch (error) {
      throw new RepositorioException("Erro na transacao", error);
    }
  }

  private mapearLinha(linha: LinhaItemBacklog): ItemBacklog {
    return new ItemBacklog({
      id: Number(linha.id),
      usuarioId: Number(linha.usuario_id),
      titulo: linha.titulo,
      descricao: linha.descricao,
      peso: Number(linha.peso),
      categoriaId: Number(linha.categoria_id),
      ordem: Number(linha.ordem),
      situacao: linha.situacao,
      descartadoEm: linha.descartado_em ? new Date(linha.descartado_em) : null,
      concluidoEm: linha.concluido_em ? new Date(linha.concluido_em) : null,
      criadoEm: new Date(linha.criado_em),
      atualizadoEm: new Date(linha.atualizado_em),
    });
  }
}
