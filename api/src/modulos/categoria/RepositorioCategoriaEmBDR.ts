import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { Categoria, ehCorCategoria } from "./Categoria.js";
import {
  type DadosCategoria,
  type RepositorioCategoria,
} from "./RepositorioCategoria.js";

type LinhaCategoria = {
  id: string | number;
  usuarioId: string | number;
  nome: string;
  cor: string | null;
  paiId: string | number | null;
  arquivadaEm: Date | null;
};

type LinhaId = {
  id: string | number;
};

const COLUNAS_CATEGORIA = `
  id,
  usuario_id as "usuarioId",
  nome,
  cor,
  pai_id as "paiId",
  arquivada_em as "arquivadaEm"
`;

/**
 * Sem `cliente`, cada consulta usa o pool; com ele, todas correm na transacao
 * aberta por `emTransacao`.
 */
export class RepositorioCategoriaEmBDR implements RepositorioCategoria {
  constructor(
    private readonly pool: Pool,
    private readonly cliente?: PoolClient,
  ) {}

  async emTransacao<T>(
    operacao: (repositorio: RepositorioCategoria) => Promise<T>,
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
        new RepositorioCategoriaEmBDR(this.pool, cliente),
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

  async listar(usuarioId: number): Promise<Categoria[]> {
    try {
      const { rows } = await this.consultar<LinhaCategoria>(
        `
          select ${COLUNAS_CATEGORIA}
          from categoria
          where usuario_id = $1
        `,
        [usuarioId],
      );

      return rows.map((linha) => this.mapearCategoria(linha));
    } catch (error) {
      throw new RepositorioException("Erro ao listar categorias", error);
    }
  }

  async buscarPorId(usuarioId: number, id: number): Promise<Categoria | null> {
    try {
      const { rows } = await this.consultar<LinhaCategoria>(
        `
          select ${COLUNAS_CATEGORIA}
          from categoria
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar categoria", error);
    }
  }

  async listarSubcategorias(
    usuarioId: number,
    paiId: number,
  ): Promise<Categoria[]> {
    try {
      const { rows } = await this.consultar<LinhaCategoria>(
        `
          select ${COLUNAS_CATEGORIA}
          from categoria
          where usuario_id = $1 and pai_id = $2
        `,
        [usuarioId, paiId],
      );

      return rows.map((linha) => this.mapearCategoria(linha));
    } catch (error) {
      throw new RepositorioException("Erro ao listar subcategorias", error);
    }
  }

  async buscarIrmaPorNome(
    usuarioId: number,
    paiId: number | null,
    nome: string,
  ): Promise<Categoria | null> {
    try {
      // `lower` como nos indices unicos da migracao 005.
      const { rows } = await this.consultar<LinhaCategoria>(
        `
          select ${COLUNAS_CATEGORIA}
          from categoria
          where usuario_id = $1
            and pai_id is not distinct from $2::bigint
            and lower(nome) = lower($3)
        `,
        [usuarioId, paiId, nome],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar categoria", error);
    }
  }

  async criar(
    usuarioId: number,
    dados: DadosCategoria,
    agora: Date,
  ): Promise<Categoria> {
    try {
      const { rows } = await this.consultar<LinhaCategoria>(
        `
          insert into categoria
            (usuario_id, nome, cor, pai_id, criado_em, atualizado_em)
          values ($1, $2, $3, $4, $5, $5)
          returning ${COLUNAS_CATEGORIA}
        `,
        [usuarioId, dados.nome, dados.cor, dados.paiId, agora],
      );

      const categoria = this.mapearPrimeiraLinha(rows);
      if (!categoria) {
        throw new RepositorioException("Erro ao criar categoria");
      }

      return categoria;
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }

      throw new RepositorioException("Erro ao criar categoria", error);
    }
  }

  async atualizar(
    usuarioId: number,
    id: number,
    dados: DadosCategoria,
    agora: Date,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          update categoria
          set nome = $3, cor = $4, pai_id = $5, atualizado_em = $6
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId, dados.nome, dados.cor, dados.paiId, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao atualizar categoria", error);
    }
  }

  async arquivar(usuarioId: number, id: number, agora: Date): Promise<void> {
    try {
      // A propria (se ativa) e as subcategorias ativas, com o mesmo instante.
      await this.consultar(
        `
          update categoria
          set arquivada_em = $3, atualizado_em = $3
          where usuario_id = $2
            and arquivada_em is null
            and (id = $1 or pai_id = $1)
        `,
        [id, usuarioId, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao arquivar categoria", error);
    }
  }

  async desarquivar(usuarioId: number, id: number, agora: Date): Promise<void> {
    try {
      // O subselect le o instante de antes do update: volta a propria e as
      // subcategorias arquivadas com ela.
      await this.consultar(
        `
          update categoria
          set arquivada_em = null, atualizado_em = $3
          where usuario_id = $2
            and (
              id = $1
              or (
                pai_id = $1
                and arquivada_em = (
                  select arquivada_em
                  from categoria
                  where id = $1 and usuario_id = $2
                )
              )
            )
        `,
        [id, usuarioId, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao desarquivar categoria", error);
    }
  }

  async idsComTarefa(ids: readonly number[]): Promise<number[]> {
    try {
      // Qualquer data: a tarefa (avulsa ou serie) e a ocorrencia editada.
      const { rows } = await this.consultar<LinhaId>(
        `
          select c.id
          from categoria c
          where c.id = any($1::bigint[])
            and (
              exists (select 1 from tarefa t where t.categoria_id = c.id)
              or exists (select 1 from ocorrencia o where o.categoria_id = c.id)
            )
        `,
        [ids],
      );

      return rows.map((linha) => Number(linha.id));
    } catch (error) {
      throw new RepositorioException(
        "Erro ao verificar as tarefas da categoria",
        error,
      );
    }
  }

  async idsComItemBacklog(ids: readonly number[]): Promise<number[]> {
    try {
      const { rows } = await this.consultar<LinhaId>(
        `
          select c.id
          from categoria c
          where c.id = any($1::bigint[])
            and exists (select 1 from item_backlog ib where ib.categoria_id = c.id)
        `,
        [ids],
      );

      return rows.map((linha) => Number(linha.id));
    } catch (error) {
      throw new RepositorioException(
        "Erro ao verificar os itens de backlog da categoria",
        error,
      );
    }
  }

  async idsComMeta(ids: readonly number[]): Promise<number[]> {
    try {
      const { rows } = await this.consultar<LinhaId>(
        `
          select c.id
          from categoria c
          where c.id = any($1::bigint[])
            and exists (select 1 from meta m where m.categoria_id = c.id)
        `,
        [ids],
      );

      return rows.map((linha) => Number(linha.id));
    } catch (error) {
      throw new RepositorioException("Erro ao verificar as metas da categoria", error);
    }
  }

  async levarItensDoBacklogAoFim(
    usuarioId: number,
    id: number,
    raizId: number,
    agora: Date,
  ): Promise<void> {
    try {
      // O fim da lista: depois do ultimo item do quadro da raiz e das
      // subcategorias dela, sem contar os da propria categoria.
      await this.consultar(
        `
          with inicio as (
            select coalesce(max(ib.ordem) + 1, 0) as ordem
            from item_backlog ib
            join categoria c on c.id = ib.categoria_id
            where ib.usuario_id = $1
              and ib.situacao = 'quadro'
              and ib.categoria_id <> $2
              and (c.id = $3 or c.pai_id = $3)
          ),
          movidos as (
            select ib.id, row_number() over (order by ib.ordem, ib.id) - 1 as posicao
            from item_backlog ib
            where ib.usuario_id = $1
              and ib.categoria_id = $2
              and ib.situacao = 'quadro'
          )
          update item_backlog ib
          set ordem = inicio.ordem + movidos.posicao, atualizado_em = $4
          from inicio, movidos
          where ib.id = movidos.id
        `,
        [usuarioId, id, raizId, agora],
      );
    } catch (error) {
      throw new RepositorioException(
        "Erro ao levar os itens do backlog para a lista nova",
        error,
      );
    }
  }

  async excluir(usuarioId: number, id: number): Promise<void> {
    try {
      // As subcategorias saem pela chave do pai (`on delete cascade`).
      await this.consultar(
        "delete from categoria where id = $1 and usuario_id = $2",
        [id, usuarioId],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao excluir categoria", error);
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

  private mapearPrimeiraLinha(linhas: LinhaCategoria[]): Categoria | null {
    const [linha] = linhas;
    return linha ? this.mapearCategoria(linha) : null;
  }

  private mapearCategoria(linha: LinhaCategoria): Categoria {
    // O check `categoria_cor_da_paleta` garante a cor.
    const cor = linha.cor !== null && ehCorCategoria(linha.cor) ? linha.cor : null;

    return new Categoria({
      id: Number(linha.id),
      usuarioId: Number(linha.usuarioId),
      nome: linha.nome,
      cor,
      paiId: linha.paiId === null ? null : Number(linha.paiId),
      arquivadaEm: linha.arquivadaEm,
    });
  }
}
