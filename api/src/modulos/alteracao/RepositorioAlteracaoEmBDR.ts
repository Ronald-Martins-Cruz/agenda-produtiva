import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { ALTERACOES_GUARDADAS } from "../../config/constantes.js";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import {
  type AlvosAlteracao,
  type ImagemAnterior,
  type LinhaCrua,
  type RegistradorAlteracao,
} from "./RegistradorAlteracao.js";
import {
  type RepositorioAlteracao,
  type ResultadoRestauracao,
  type SituacaoAlteracao,
} from "./RepositorioAlteracao.js";

type LinhaImagem = { linha: LinhaCrua };

// As chaves de `tarefa.categoria_id` e `ocorrencia.categoria_id` (migracao
// 005): a linha da imagem que aponta para uma categoria excluida depois nao
// volta (`foreign_key_violation`).
const CHAVES_DA_CATEGORIA: readonly string[] = [
  "tarefa_categoria_fk",
  "ocorrencia_categoria_fk",
];
const VIOLACAO_DE_CHAVE = "23503";

function apontaParaCategoriaExcluida(erro: unknown): boolean {
  if (typeof erro !== "object" || erro === null) {
    return false;
  }
  const { code, constraint } = erro as { code?: unknown; constraint?: unknown };
  return (
    code === VIOLACAO_DE_CHAVE &&
    typeof constraint === "string" &&
    CHAVES_DA_CATEGORIA.includes(constraint)
  );
}

/** O `antes` de uma alteracao, como fica no jsonb (migracao 004). */
type ConteudoAlteracao = ImagemAnterior & { criadas: readonly number[] };

// O `antes` da alteracao $1 do usuario $2.
const ANTES = `(
  select a.antes from alteracao a where a.id = $1 and a.usuario_id = $2
)`;

// Os ids das tarefas que a alteracao $1 do usuario $2 criou ou tocou.
const TAREFAS_DA_ALTERACAO = `
  select jsonb_array_elements_text(${ANTES} -> 'criadas')::bigint
  union all
  select (jsonb_array_elements(${ANTES} -> 'tarefas') ->> 'id')::bigint
  union all
  select (jsonb_array_elements(${ANTES} -> 'chaves') ->> 'tarefaId')::bigint
`;

/**
 * O diario do desfazer (design 5.9) sobre o `pg`. Do lado das operacoes de
 * tarefa, e o `RegistradorAlteracao`: o `RepositorioTarefaEmBDR` o constroi
 * com o cliente da transacao dele. Do lado de quem desfaz, e o
 * `RepositorioAlteracao`.
 *
 * As linhas viajam cruas (`to_jsonb`) e voltam por `jsonb_populate_record`,
 * coluna a coluna: a restauracao nao lista colunas e devolve exatamente o que
 * havia, inclusive `criado_em`, `atualizado_em` e os ids.
 */
export class RepositorioAlteracaoEmBDR
  implements RepositorioAlteracao, RegistradorAlteracao
{
  constructor(
    private readonly pool: Pool,
    private readonly cliente?: PoolClient,
  ) {}

  async emTransacao<T>(
    operacao: (repositorio: RepositorioAlteracao) => Promise<T>,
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
        new RepositorioAlteracaoEmBDR(this.pool, cliente),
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

  async capturar(
    usuarioId: number,
    alvos: AlvosAlteracao,
  ): Promise<ImagemAnterior> {
    const tarefas = [...(alvos.tarefas ?? [])];
    // A chave de uma tarefa inteira ja esta na imagem dela.
    const chaves = (alvos.ocorrencias ?? []).filter(
      (chave) => !tarefas.includes(chave.tarefaId),
    );

    try {
      const linhasDeTarefa =
        tarefas.length === 0
          ? []
          : (
              await this.consultar<LinhaImagem>(
                `
                  select to_jsonb(t) as linha
                  from tarefa t
                  where t.usuario_id = $1 and t.id = any($2::bigint[])
                  order by t.id
                `,
                [usuarioId, tarefas],
              )
            ).rows;
      const ocorrenciasDasTarefas =
        tarefas.length === 0
          ? []
          : (
              await this.consultar<LinhaImagem>(
                `
                  select to_jsonb(o) as linha
                  from ocorrencia o
                  join tarefa t on t.id = o.tarefa_id
                  where t.usuario_id = $1 and o.tarefa_id = any($2::bigint[])
                  order by o.tarefa_id, o.data_original
                `,
                [usuarioId, tarefas],
              )
            ).rows;
      // Os arrays vao como parametros; nada de `date[]` volta do banco.
      const ocorrenciasDasChaves =
        chaves.length === 0
          ? []
          : (
              await this.consultar<LinhaImagem>(
                `
                  select to_jsonb(o) as linha
                  from ocorrencia o
                  join tarefa t on t.id = o.tarefa_id
                  join unnest($2::bigint[], $3::date[]) as k(tarefa_id, data_original)
                    on k.tarefa_id = o.tarefa_id
                    and k.data_original = o.data_original
                  where t.usuario_id = $1
                  order by o.tarefa_id, o.data_original
                `,
                [
                  usuarioId,
                  chaves.map((chave) => chave.tarefaId),
                  chaves.map((chave) => chave.dataOriginal),
                ],
              )
            ).rows;

      return {
        tarefas: linhasDeTarefa.map((r) => r.linha),
        ocorrencias: [...ocorrenciasDasTarefas, ...ocorrenciasDasChaves].map(
          (r) => r.linha,
        ),
        chaves: chaves.map(({ tarefaId, dataOriginal }) => ({
          tarefaId,
          dataOriginal,
        })),
      };
    } catch (error) {
      throw new RepositorioException(
        "Erro ao capturar a imagem da alteracao",
        error,
      );
    }
  }

  async registrar(
    usuarioId: number,
    antes: ImagemAnterior,
    criadas: readonly number[],
    agora: Date,
  ): Promise<number> {
    if (!this.cliente) {
      // Fora da transacao da operacao, o diario poderia sobrar de uma
      // operacao desfeita (ou faltar numa gravada).
      throw new RepositorioException(
        "O diario do desfazer so grava na transacao da operacao",
      );
    }
    const conteudo: ConteudoAlteracao = { ...antes, criadas };

    try {
      const { rows } = await this.consultar<{ id: string | number }>(
        `
          insert into alteracao (usuario_id, criada_em, antes)
          values ($1, $2, $3::jsonb)
          returning id
        `,
        [usuarioId, agora, JSON.stringify(conteudo)],
      );
      const [linha] = rows;
      if (!linha) {
        throw new RepositorioException("Erro ao gravar a alteracao");
      }

      // Poda: fica so as ALTERACOES_GUARDADAS mais recentes do usuario.
      await this.consultar(
        `
          delete from alteracao
          where usuario_id = $1
            and id <= (
              select id from alteracao
              where usuario_id = $1
              order by id desc
              offset $2 limit 1
            )
        `,
        [usuarioId, ALTERACOES_GUARDADAS],
      );

      return Number(linha.id);
    } catch (error) {
      if (error instanceof RepositorioException) {
        throw error;
      }

      throw new RepositorioException("Erro ao gravar a alteracao", error);
    }
  }

  async buscarParaDesfazer(
    usuarioId: number,
    id: number,
  ): Promise<SituacaoAlteracao | null> {
    try {
      const { rows } = await this.consultar<{ desfeita: boolean }>(
        `
          select desfeita_em is not null as desfeita
          from alteracao
          where id = $1 and usuario_id = $2
          for update
        `,
        [id, usuarioId],
      );
      const [alteracao] = rows;
      if (!alteracao) {
        return null;
      }

      // Toda operacao trava a tarefa antes de tocar nela. Travando as mesmas
      // tarefas aqui, a operacao em curso sobre elas termina antes, e a
      // alteracao dela ja aparece na consulta da ultima, logo abaixo.
      await this.consultar(
        `
          select t.id
          from tarefa t
          where t.usuario_id = $2 and t.id in (${TAREFAS_DA_ALTERACAO})
          order by t.id
          for update
        `,
        [id, usuarioId],
      );
      const ultima = await this.consultar<{ id: string | number | null }>(
        "select max(id) as id from alteracao where usuario_id = $1",
        [usuarioId],
      );

      return {
        desfeita: alteracao.desfeita,
        ultima: Number(ultima.rows[0]?.id) === id,
      };
    } catch (error) {
      throw new RepositorioException("Erro ao buscar a alteracao", error);
    }
  }

  async restaurar(usuarioId: number, id: number): Promise<ResultadoRestauracao> {
    const valores = [id, usuarioId];
    try {
      // As tarefas criadas e as tocadas inteiras saem; as linhas de
      // `ocorrencia` delas vao em cascata.
      await this.consultar(
        `
          delete from tarefa t
          where t.usuario_id = $2
            and t.id in (
              select jsonb_array_elements_text(${ANTES} -> 'criadas')::bigint
              union all
              select r.id
              from jsonb_populate_recordset(null::tarefa, ${ANTES} -> 'tarefas') r
            )
        `,
        valores,
      );
      // As tocadas inteiras voltam como estavam, com os mesmos ids.
      await this.consultar(
        `
          insert into tarefa
          select r.*
          from jsonb_populate_recordset(null::tarefa, ${ANTES} -> 'tarefas') r
          where r.usuario_id = $2
        `,
        valores,
      );
      // As linhas tocadas uma a uma saem (as que nao existiam antes somem)...
      await this.consultar(
        `
          delete from ocorrencia o
          using tarefa t,
            jsonb_to_recordset(${ANTES} -> 'chaves')
              as k("tarefaId" bigint, "dataOriginal" date)
          where o.tarefa_id = k."tarefaId"
            and o.data_original = k."dataOriginal"
            and t.id = o.tarefa_id
            and t.usuario_id = $2
        `,
        valores,
      );
      // ...e todas as linhas de `ocorrencia` da imagem voltam.
      await this.consultar(
        `
          insert into ocorrencia
          select r.*
          from jsonb_populate_recordset(null::ocorrencia, ${ANTES} -> 'ocorrencias') r
          where exists (
            select 1 from tarefa t
            where t.id = r.tarefa_id and t.usuario_id = $2
          )
        `,
        valores,
      );

      return "restaurada";
    } catch (error) {
      if (apontaParaCategoriaExcluida(error)) {
        return "categoriaExcluida";
      }
      throw new RepositorioException("Erro ao desfazer a alteracao", error);
    }
  }

  async marcarDesfeita(
    usuarioId: number,
    id: number,
    agora: Date,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          update alteracao set desfeita_em = $3
          where id = $1 and usuario_id = $2
        `,
        [id, usuarioId, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao marcar a alteracao", error);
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
}
