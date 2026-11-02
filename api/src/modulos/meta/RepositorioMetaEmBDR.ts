import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { type DataCivil, dataCivil } from "../data-civil/DataCivil.js";
import { type MedidaMeta, Meta, type PeriodoMeta } from "./Meta.js";
import { type DadosCriarMeta, type RepositorioMeta } from "./RepositorioMeta.js";

type LinhaMeta = {
  id: string | number;
  usuario_id: string | number;
  categoria_id: string | number | null;
  medida: MedidaMeta;
  periodo: PeriodoMeta;
  de: string;
  ate: string | null;
  // O `json_agg` devolve a data como texto AAAA-MM-DD.
  valores: { desde: string; valor: number }[];
};

type LinhaId = {
  id: string | number;
};

// As vigencias de cada meta, em ordem de `desde`, numa consulta so.
const SELECIONAR_META = `
  select
    m.id, m.usuario_id, m.categoria_id, m.medida, m.periodo, m.de, m.ate,
    coalesce(
      (
        select json_agg(json_build_object('desde', v.desde, 'valor', v.valor) order by v.desde)
        from meta_valor v
        where v.meta_id = m.id
      ),
      '[]'::json
    ) as valores
  from meta m
`;

/**
 * Sem `cliente`, cada consulta usa o pool; com ele, todas correm na transacao
 * aberta por `emTransacao`.
 */
export class RepositorioMetaEmBDR implements RepositorioMeta {
  constructor(
    private readonly pool: Pool,
    private readonly cliente?: PoolClient,
  ) {}

  async emTransacao<T>(
    operacao: (repositorio: RepositorioMeta) => Promise<T>,
  ): Promise<T> {
    if (this.cliente) {
      return operacao(this);
    }

    const cliente = await this.pool.connect().catch((error: unknown) => {
      throw new RepositorioException("Erro ao abrir a transacao", error);
    });
    try {
      await this.controlarTransacao(cliente, "begin");
      const resultado = await operacao(new RepositorioMetaEmBDR(this.pool, cliente));
      await this.controlarTransacao(cliente, "commit");
      return resultado;
    } catch (error) {
      await cliente.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      cliente.release();
    }
  }

  async listar(usuarioId: number): Promise<Meta[]> {
    try {
      const { rows } = await this.consultar<LinhaMeta>(
        `${SELECIONAR_META} where m.usuario_id = $1 order by m.id`,
        [usuarioId],
      );

      return rows.map((linha) => this.mapearLinha(linha));
    } catch (error) {
      throw new RepositorioException("Erro ao listar as metas", error);
    }
  }

  async buscarPorId(usuarioId: number, id: number): Promise<Meta | null> {
    return this.buscar(usuarioId, id, "");
  }

  async buscarParaAlterar(usuarioId: number, id: number): Promise<Meta | null> {
    return this.buscar(usuarioId, id, "for update of m");
  }

  async criar(usuarioId: number, dados: DadosCriarMeta, agora: Date): Promise<number> {
    try {
      const { rows } = await this.consultar<LinhaId>(
        `
          insert into meta
            (usuario_id, categoria_id, medida, periodo, de, ate, criado_em, atualizado_em)
          values ($1, $2, $3, $4, $5, $6, $7, $7)
          returning id
        `,
        [
          usuarioId,
          dados.categoriaId,
          dados.medida,
          dados.periodo,
          dados.de,
          dados.ate,
          agora,
        ],
      );
      const id = Number(rows[0]?.id);

      await this.consultar(
        "insert into meta_valor (meta_id, desde, valor) values ($1, $2, $3)",
        [id, dados.de, dados.valor],
      );

      return id;
    } catch (error) {
      throw new RepositorioException("Erro ao criar a meta", error);
    }
  }

  async gravarValor(
    usuarioId: number,
    id: number,
    desde: DataCivil,
    valor: number,
    agora: Date,
  ): Promise<void> {
    try {
      // So a meta do usuario: o `select` nao devolve linha para a de outro.
      await this.consultar(
        `
          insert into meta_valor (meta_id, desde, valor)
          select id, $3, $4 from meta where id = $1 and usuario_id = $2
          on conflict (meta_id, desde) do update set valor = excluded.valor
        `,
        [id, usuarioId, desde, valor],
      );
      await this.tocar(usuarioId, id, agora);
    } catch (error) {
      throw new RepositorioException("Erro ao gravar o valor da meta", error);
    }
  }

  async redefinirPeriodoFixo(
    usuarioId: number,
    id: number,
    dados: { de: DataCivil; ate: DataCivil; valor: number },
    agora: Date,
  ): Promise<void> {
    try {
      const { rowCount } = await this.consultar(
        `
          update meta
          set de = $3, ate = $4, atualizado_em = $5
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId, dados.de, dados.ate, agora],
      );
      if (!rowCount) {
        return;
      }

      await this.consultar("delete from meta_valor where meta_id = $1", [id]);
      await this.consultar(
        "insert into meta_valor (meta_id, desde, valor) values ($1, $2, $3)",
        [id, dados.de, dados.valor],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao editar a meta", error);
    }
  }

  async encerrar(
    usuarioId: number,
    id: number,
    ate: DataCivil,
    agora: Date,
  ): Promise<void> {
    try {
      const { rowCount } = await this.consultar(
        `
          update meta
          set ate = $3, atualizado_em = $4
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId, ate, agora],
      );
      if (!rowCount) {
        return;
      }

      await this.consultar(
        "delete from meta_valor where meta_id = $1 and desde > $2",
        [id, ate],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao encerrar a meta", error);
    }
  }

  async excluir(usuarioId: number, id: number): Promise<void> {
    try {
      // As vigencias saem pela chave (`on delete cascade`).
      await this.consultar("delete from meta where id = $1 and usuario_id = $2", [
        id,
        usuarioId,
      ]);
    } catch (error) {
      throw new RepositorioException("Erro ao excluir a meta", error);
    }
  }

  private async buscar(
    usuarioId: number,
    id: number,
    trava: "" | "for update of m",
  ): Promise<Meta | null> {
    try {
      const { rows } = await this.consultar<LinhaMeta>(
        `${SELECIONAR_META} where m.id = $1 and m.usuario_id = $2 ${trava}`,
        [id, usuarioId],
      );

      const linha = rows[0];
      return linha ? this.mapearLinha(linha) : null;
    } catch (error) {
      throw new RepositorioException("Erro ao buscar a meta", error);
    }
  }

  private async tocar(usuarioId: number, id: number, agora: Date): Promise<void> {
    await this.consultar(
      "update meta set atualizado_em = $3 where id = $1 and usuario_id = $2",
      [id, usuarioId, agora],
    );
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

  private mapearLinha(linha: LinhaMeta): Meta {
    return new Meta({
      id: Number(linha.id),
      usuarioId: Number(linha.usuario_id),
      categoriaId: linha.categoria_id === null ? null : Number(linha.categoria_id),
      medida: linha.medida,
      periodo: linha.periodo,
      de: dataCivil(linha.de),
      ate: linha.ate === null ? null : dataCivil(linha.ate),
      valores: linha.valores.map(({ desde, valor }) => ({
        desde: dataCivil(desde),
        valor: Number(valor),
      })),
    });
  }
}
