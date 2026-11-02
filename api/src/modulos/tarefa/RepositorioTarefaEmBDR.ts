import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
import {
  chaveVioladaPor,
  INDICE_DO_AGENDAMENTO_PENDENTE,
  RepositorioAlteracaoEmBDR,
} from "../alteracao/RepositorioAlteracaoEmBDR.js";
import { MENSAGEM_JA_AGENDADO } from "../backlog/AgendamentoItemBacklog.js";
import { type RepositorioItemBacklog } from "../backlog/RepositorioItemBacklog.js";
import { RepositorioItemBacklogEmBDR } from "../backlog/RepositorioItemBacklogEmBDR.js";
import { type DataCivil, dataCivil } from "../data-civil/DataCivil.js";
import { deRrule, paraRrule } from "../repeticao/Rrule.js";
import {
  type EdicaoOcorrencia,
  ExcecaoOcorrencia,
} from "./ExcecaoOcorrencia.js";
import {
  type DadosDoPeriodo,
  type DadosTarefa,
  type EstadoOcorrencia,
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
  horaFim: string | null;
  duracaoMinutos: number | null;
  peso: number;
  categoriaId: string | number;
  regra: string | null;
  concluidaEm: Date | null;
  naoFeitaEm: Date | null;
  minutosRealizados: number | null;
  itemBacklogId: string | number | null;
  itemBacklogCriadoEm: Date | null;
};

type LinhaExcecao = {
  tarefaId: string | number;
  dataOriginal: string;
  excluida: boolean;
  concluidaEm: Date | null;
  naoFeitaEm: Date | null;
  minutosRealizados: number | null;
  editada: boolean;
  titulo: string | null;
  descricao: string | null;
  data: string | null;
  hora: string | null;
  horaFim: string | null;
  duracaoMinutos: number | null;
  peso: number | null;
  categoriaId: string | number | null;
};

// `hora` e `hora_fim` voltam como HH:mm (o `time` do pg traria HH:mm:ss). A
// entrada do item do backlog (fase 47) vem por subconsulta, que tambem vale
// no `returning`; o `item_backlog_id` dela e o da tarefa.
const COLUNAS_TAREFA = `
  id,
  usuario_id as "usuarioId",
  titulo,
  descricao,
  data,
  to_char(hora, 'HH24:MI') as hora,
  to_char(hora_fim, 'HH24:MI') as "horaFim",
  duracao_minutos as "duracaoMinutos",
  peso,
  categoria_id as "categoriaId",
  regra,
  concluida_em as "concluidaEm",
  nao_feita_em as "naoFeitaEm",
  minutos_realizados as "minutosRealizados",
  item_backlog_id as "itemBacklogId",
  (
    select ib.criado_em from item_backlog ib where ib.id = item_backlog_id
  ) as "itemBacklogCriadoEm"
`;

const COLUNAS_EXCECAO = `
  o.tarefa_id as "tarefaId",
  o.data_original as "dataOriginal",
  o.excluida,
  o.concluida_em as "concluidaEm",
  o.nao_feita_em as "naoFeitaEm",
  o.minutos_realizados as "minutosRealizados",
  o.editada,
  o.titulo,
  o.descricao,
  o.data,
  to_char(o.hora, 'HH24:MI') as hora,
  to_char(o.hora_fim, 'HH24:MI') as "horaFim",
  o.duracao_minutos as "duracaoMinutos",
  o.peso,
  o.categoria_id as "categoriaId"
`;

// Filtro das linhas de `ocorrencia` de uma serie do usuario: $1 = usuario,
// $2 = tarefa, $3 = data original.
const DA_OCORRENCIA_DO_USUARIO = `
  t.id = o.tarefa_id
  and t.usuario_id = $1
  and o.tarefa_id = $2
  and o.data_original = $3
`;

/**
 * Sem `cliente`, cada consulta usa o pool; com ele, todas correm na transacao
 * aberta por `emTransacao`.
 */
export class RepositorioTarefaEmBDR implements RepositorioTarefa {
  constructor(
    private readonly pool: Pool,
    private readonly cliente?: PoolClient,
  ) {}

  async emTransacao<T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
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
        new RepositorioTarefaEmBDR(this.pool, cliente),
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

  itensBacklog(): RepositorioItemBacklog {
    if (!this.cliente) {
      throw new RepositorioException(
        "Os itens do backlog so mudam com a tarefa dentro de uma transacao",
      );
    }

    return new RepositorioItemBacklogEmBDR(this.pool, this.cliente);
  }

  async criar(
    usuarioId: number,
    dados: DadosTarefa,
    agora: Date,
    itemBacklogId?: number,
  ): Promise<Tarefa> {
    try {
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          insert into tarefa
            (usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id, regra,
             criado_em, atualizado_em, item_backlog_id, duracao_minutos)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10, $11, $12)
          returning ${COLUNAS_TAREFA}
        `,
        [
          usuarioId,
          dados.titulo,
          dados.descricao,
          dados.data,
          dados.hora,
          dados.horaFim,
          dados.peso,
          dados.categoriaId,
          this.regraDe(dados),
          agora,
          itemBacklogId ?? null,
          dados.duracaoMinutos,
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

      throw this.falha("Erro ao criar tarefa", error);
    }
  }

  async buscarPorId(usuarioId: number, id: number): Promise<Tarefa | null> {
    return this.buscar(usuarioId, id, "");
  }

  async buscarParaAlterar(
    usuarioId: number,
    id: number,
  ): Promise<Tarefa | null> {
    return this.buscar(usuarioId, id, "for update");
  }

  async atualizar(
    usuarioId: number,
    id: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa | null> {
    try {
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          update tarefa
          set titulo = $3,
              descricao = $4,
              data = $5,
              hora = $6,
              hora_fim = $7,
              peso = $8,
              categoria_id = $9,
              regra = $10,
              atualizado_em = $11,
              duracao_minutos = $12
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
          dados.horaFim,
          dados.peso,
          dados.categoriaId,
          this.regraDe(dados),
          agora,
          dados.duracaoMinutos,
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
      // (idempotencia) e o tempo realizado, e tira o "Nao fiz"; desmarcar zera
      // a conclusao e o tempo realizado (fase 55).
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          update tarefa
          set concluida_em = case
                when $3::timestamptz is null then null
                else coalesce(concluida_em, $3::timestamptz)
              end,
              nao_feita_em = case
                when $3::timestamptz is null then nao_feita_em
                else null
              end,
              minutos_realizados = case
                when $3::timestamptz is null then null
                else minutos_realizados
              end,
              atualizado_em = $4
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_TAREFA}
        `,
        [id, usuarioId, concluidaEm, agora],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw this.falha("Erro ao concluir tarefa", error);
    }
  }

  async definirNaoFeita(
    usuarioId: number,
    id: number,
    naoFeitaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null> {
    try {
      // Como a conclusao: marcar de novo preserva o instante original e tira
      // a conclusao, com o tempo realizado (fase 55); desmarcar zera so o
      // "Nao fiz".
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          update tarefa
          set nao_feita_em = case
                when $3::timestamptz is null then null
                else coalesce(nao_feita_em, $3::timestamptz)
              end,
              concluida_em = case
                when $3::timestamptz is null then concluida_em
                else null
              end,
              minutos_realizados = case
                when $3::timestamptz is null then minutos_realizados
                else null
              end,
              atualizado_em = $4
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_TAREFA}
        `,
        [id, usuarioId, naoFeitaEm, agora],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw this.falha("Erro ao marcar tarefa como nao feita", error);
    }
  }

  async definirTempoRealizado(
    usuarioId: number,
    id: number,
    minutos: number | null,
    agora: Date,
  ): Promise<Tarefa | null> {
    try {
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          update tarefa
          set minutos_realizados = $3,
              atualizado_em = $4
          where id = $1 and usuario_id = $2
          returning ${COLUNAS_TAREFA}
        `,
        [id, usuarioId, minutos, agora],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao gravar o tempo realizado", error);
    }
  }

  async excluir(usuarioId: number, id: number): Promise<boolean> {
    try {
      const { rowCount } = await this.consultar(
        "delete from tarefa where id = $1 and usuario_id = $2",
        [id, usuarioId],
      );

      return (rowCount ?? 0) > 0;
    } catch (error) {
      throw new RepositorioException("Erro ao excluir tarefa", error);
    }
  }

  async buscarExcecao(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
  ): Promise<ExcecaoOcorrencia | null> {
    try {
      const { rows } = await this.consultar<LinhaExcecao>(
        `
          select ${COLUNAS_EXCECAO}
          from ocorrencia o
          join tarefa t on ${DA_OCORRENCIA_DO_USUARIO}
        `,
        [usuarioId, tarefaId, dataOriginal],
      );

      const [linha] = rows;
      return linha ? this.mapearExcecao(linha) : null;
    } catch (error) {
      throw new RepositorioException("Erro ao buscar ocorrencia", error);
    }
  }

  async listarExcecoesDaSerie(
    usuarioId: number,
    tarefaId: number,
  ): Promise<ExcecaoOcorrencia[]> {
    try {
      const { rows } = await this.consultar<LinhaExcecao>(
        `
          select ${COLUNAS_EXCECAO}
          from ocorrencia o
          join tarefa t on t.id = o.tarefa_id
          where t.usuario_id = $1 and o.tarefa_id = $2
          order by o.data_original
        `,
        [usuarioId, tarefaId],
      );

      return rows.map((linha) => this.mapearExcecao(linha));
    } catch (error) {
      throw new RepositorioException("Erro ao listar ocorrencias da serie", error);
    }
  }

  async definirConclusaoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    concluidaEm: Date | null,
  ): Promise<void> {
    const valores = [usuarioId, tarefaId, dataOriginal];
    try {
      if (concluidaEm) {
        // Como na avulsa, concluir de novo preserva o instante original, e
        // concluir tira o "Nao fiz".
        await this.consultar(
          `
            insert into ocorrencia (tarefa_id, data_original, concluida_em)
            select t.id, $3, $4 from tarefa t
            where t.id = $2 and t.usuario_id = $1
            on conflict (tarefa_id, data_original) do update
              set concluida_em = coalesce(ocorrencia.concluida_em, excluded.concluida_em),
                  nao_feita_em = null
          `,
          [...valores, concluidaEm],
        );
        return;
      }

      // Desmarcar apaga o tempo realizado (fase 55), que so existe na concluida.
      await this.consultar(
        `
          update ocorrencia o set concluida_em = null, minutos_realizados = null
          from tarefa t
          where ${DA_OCORRENCIA_DO_USUARIO}
        `,
        valores,
      );
      await this.apagarLinhaIgualASerie(valores);
    } catch (error) {
      throw new RepositorioException("Erro ao concluir ocorrencia", error);
    }
  }

  async definirNaoFeitaDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    naoFeitaEm: Date | null,
  ): Promise<void> {
    const valores = [usuarioId, tarefaId, dataOriginal];
    try {
      if (naoFeitaEm) {
        // Como a conclusao: marcar de novo preserva o instante original, e
        // marcar tira a conclusao, com o tempo realizado (fase 55).
        await this.consultar(
          `
            insert into ocorrencia (tarefa_id, data_original, nao_feita_em)
            select t.id, $3, $4 from tarefa t
            where t.id = $2 and t.usuario_id = $1
            on conflict (tarefa_id, data_original) do update
              set nao_feita_em = coalesce(ocorrencia.nao_feita_em, excluded.nao_feita_em),
                  concluida_em = null,
                  minutos_realizados = null
          `,
          [...valores, naoFeitaEm],
        );
        return;
      }

      await this.consultar(
        `
          update ocorrencia o set nao_feita_em = null
          from tarefa t
          where ${DA_OCORRENCIA_DO_USUARIO}
        `,
        valores,
      );
      await this.apagarLinhaIgualASerie(valores);
    } catch (error) {
      throw new RepositorioException("Erro ao marcar ocorrencia como nao feita", error);
    }
  }

  async definirTempoRealizadoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    minutos: number | null,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          update ocorrencia o set minutos_realizados = $4
          from tarefa t
          where ${DA_OCORRENCIA_DO_USUARIO}
        `,
        [usuarioId, tarefaId, dataOriginal, minutos],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao gravar o tempo realizado da ocorrencia", error);
    }
  }

  async excluirOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
  ): Promise<void> {
    try {
      // A excluida deixa de ser editada (fase 22): a linha nao prende mais a
      // categoria da edicao, que deixaria de ser excluivel sem nenhuma tarefa
      // visivel nela. A conclusao fica; o desfazer devolve a linha inteira.
      await this.consultar(
        `
          insert into ocorrencia (tarefa_id, data_original, excluida)
          select t.id, $3, true from tarefa t
          where t.id = $2 and t.usuario_id = $1
          on conflict (tarefa_id, data_original) do update
            set excluida = true,
                editada = false,
                titulo = null,
                descricao = null,
                data = null,
                hora = null,
                hora_fim = null,
                duracao_minutos = null,
                peso = null,
                categoria_id = null
        `,
        [usuarioId, tarefaId, dataOriginal],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao excluir ocorrencia", error);
    }
  }

  async apagarExcecoesAPartirDe(
    usuarioId: number,
    tarefaId: number,
    data: DataCivil,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          delete from ocorrencia o
          using tarefa t
          where t.id = o.tarefa_id
            and t.usuario_id = $1
            and o.tarefa_id = $2
            and o.data_original >= $3
        `,
        [usuarioId, tarefaId, data],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao apagar ocorrencias", error);
    }
  }

  async gravarEdicaoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    edicao: EdicaoOcorrencia,
  ): Promise<void> {
    try {
      await this.consultar(
        `
          insert into ocorrencia
            (tarefa_id, data_original, editada, titulo, descricao, data, hora, hora_fim, peso,
             categoria_id, duracao_minutos)
          select t.id, $3, true, $4, $5, $6, $7, $8, $9, $10, $11 from tarefa t
          where t.id = $2 and t.usuario_id = $1
          on conflict (tarefa_id, data_original) do update
            set editada = true,
                titulo = excluded.titulo,
                descricao = excluded.descricao,
                data = excluded.data,
                hora = excluded.hora,
                hora_fim = excluded.hora_fim,
                duracao_minutos = excluded.duracao_minutos,
                peso = excluded.peso,
                categoria_id = excluded.categoria_id
        `,
        [
          usuarioId,
          tarefaId,
          dataOriginal,
          edicao.titulo,
          edicao.descricao,
          edicao.data,
          edicao.hora,
          edicao.horaFim,
          edicao.peso,
          edicao.categoriaId,
          edicao.duracaoMinutos,
        ],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao editar ocorrencia", error);
    }
  }

  async substituirExcecoes(
    usuarioId: number,
    tarefaId: number,
    estados: readonly EstadoOcorrencia[],
  ): Promise<void> {
    try {
      await this.consultar(
        `
          delete from ocorrencia o
          using tarefa t
          where t.id = o.tarefa_id and t.usuario_id = $1 and o.tarefa_id = $2
        `,
        [usuarioId, tarefaId],
      );
      if (estados.length === 0) {
        return;
      }
      // Os arrays vao como parametros (nada de `date[]` volta do banco).
      await this.consultar(
        `
          insert into ocorrencia
            (tarefa_id, data_original, excluida, concluida_em, nao_feita_em, minutos_realizados)
          select t.id, e.data_original, e.excluida, e.concluida_em, e.nao_feita_em,
                 e.minutos_realizados
          from tarefa t
          cross join unnest(
            $3::date[], $4::boolean[], $5::timestamptz[], $6::timestamptz[], $7::smallint[]
          ) as e(data_original, excluida, concluida_em, nao_feita_em, minutos_realizados)
          where t.id = $2 and t.usuario_id = $1
        `,
        [
          usuarioId,
          tarefaId,
          estados.map((e) => e.dataOriginal),
          estados.map((e) => e.excluida),
          estados.map((e) => e.concluidaEm),
          estados.map((e) => e.naoFeitaEm),
          estados.map((e) => e.minutosRealizados),
        ],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao gravar ocorrencias", error);
    }
  }

  /**
   * As avulsas do intervalo; as series que comecam ate `ate` (a expansao
   * descarta as que ja terminaram) ou que tem uma ocorrencia editada com a
   * data nova no intervalo, mesmo comecando depois dele; e, dessas series, as
   * linhas de `ocorrencia` com a data original no intervalo (a excluida, a
   * concluida, a editada e a movida para fora) ou editadas com a data nova
   * nele (a movida para dentro).
   */
  async listarDoPeriodo(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
  ): Promise<DadosDoPeriodo> {
    try {
      const tarefas = await this.consultar<LinhaTarefa>(
        `
          select ${COLUNAS_TAREFA}
          from tarefa t
          where t.usuario_id = $1
            and (
              (t.regra is null and t.data between $2 and $3)
              or (t.regra is not null and t.data <= $3)
              or (
                t.regra is not null
                and exists (
                  select 1 from ocorrencia o
                  where o.tarefa_id = t.id
                    and o.editada
                    and o.data between $2 and $3
                )
              )
            )
        `,
        [usuarioId, de, ate],
      );
      const excecoes = await this.consultar<LinhaExcecao>(
        `
          select ${COLUNAS_EXCECAO}
          from ocorrencia o
          join tarefa t on t.id = o.tarefa_id
          where t.usuario_id = $1
            and t.regra is not null
            and (
              o.data_original between $2 and $3
              or (o.editada and o.data between $2 and $3)
            )
        `,
        [usuarioId, de, ate],
      );

      return {
        tarefas: tarefas.rows.map((linha) => this.mapearTarefa(linha)),
        excecoes: excecoes.rows.map((linha) => this.mapearExcecao(linha)),
      };
    } catch (error) {
      throw new RepositorioException("Erro ao listar ocorrencias", error);
    }
  }

  private async buscar(
    usuarioId: number,
    id: number,
    trava: "" | "for update",
  ): Promise<Tarefa | null> {
    try {
      const { rows } = await this.consultar<LinhaTarefa>(
        `
          select ${COLUNAS_TAREFA}
          from tarefa
          where id = $1 and usuario_id = $2
          ${trava}
        `,
        [id, usuarioId],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar tarefa", error);
    }
  }

  /**
   * So vira linha o que difere da serie: a que ficou igual a ela (sem
   * exclusao, edicao, conclusao nem "Nao fiz") sai. `valores` = usuario,
   * tarefa e data original.
   */
  private async apagarLinhaIgualASerie(valores: unknown[]): Promise<void> {
    await this.consultar(
      `
        delete from ocorrencia o
        using tarefa t
        where ${DA_OCORRENCIA_DO_USUARIO}
          and not o.excluida
          and not o.editada
          and o.concluida_em is null
          and o.nao_feita_em is null
      `,
      valores,
    );
  }

  /**
   * A falha de uma escrita. A tarefa ligada que voltaria a pendente quando o
   * item ja tem outra (o indice `tarefa_item_backlog_pendente`) e 409, e nao
   * 500: no desmarcar, no "Nao fiz" desmarcado e no agendar numa corrida.
   */
  private falha(mensagem: string, error: unknown): RepositorioException {
    if (chaveVioladaPor(error) === INDICE_DO_AGENDAMENTO_PENDENTE) {
      return new RepositorioException(MENSAGEM_JA_AGENDADO, error, 409);
    }

    return new RepositorioException(mensagem, error);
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

  /** A RRULE sempre escrita a partir do inicio gravado junto (handoff 03). */
  private regraDe(dados: DadosTarefa): string | null {
    return dados.repeticao ? paraRrule(dados.repeticao, dados.data) : null;
  }

  private mapearPrimeiraLinha(linhas: LinhaTarefa[]): Tarefa | null {
    const [linha] = linhas;
    return linha ? this.mapearTarefa(linha) : null;
  }

  private mapearTarefa(linha: LinhaTarefa): Tarefa {
    return new Tarefa({
      id: Number(linha.id),
      usuarioId: Number(linha.usuarioId),
      titulo: linha.titulo,
      descricao: linha.descricao,
      data: dataCivil(linha.data),
      hora: linha.hora,
      horaFim: linha.horaFim,
      duracaoMinutos: linha.duracaoMinutos,
      peso: linha.peso,
      categoriaId: Number(linha.categoriaId),
      concluidaEm: linha.concluidaEm,
      naoFeitaEm: linha.naoFeitaEm,
      minutosRealizados: linha.minutosRealizados,
      repeticao: linha.regra === null ? null : deRrule(linha.regra),
      origemBacklog:
        linha.itemBacklogId === null || linha.itemBacklogCriadoEm === null
          ? null
          : {
              id: Number(linha.itemBacklogId),
              criadoEm: new Date(linha.itemBacklogCriadoEm),
            },
    });
  }

  private mapearExcecao(linha: LinhaExcecao): ExcecaoOcorrencia {
    const { titulo, descricao, data, peso, categoriaId } = linha;
    // Os checks `ocorrencia_editada_completa` e `ocorrencia_categoria_na_editada`
    // garantem os campos da editada. O `bigint` do pg volta como texto.
    const edicao =
      linha.editada &&
      titulo !== null &&
      descricao !== null &&
      data !== null &&
      peso !== null &&
      categoriaId !== null
        ? {
            titulo,
            descricao,
            data: dataCivil(data),
            hora: linha.hora,
            horaFim: linha.horaFim,
            duracaoMinutos: linha.duracaoMinutos,
            peso,
            categoriaId: Number(categoriaId),
          }
        : null;

    return new ExcecaoOcorrencia({
      tarefaId: Number(linha.tarefaId),
      dataOriginal: dataCivil(linha.dataOriginal),
      excluida: linha.excluida,
      concluidaEm: linha.concluidaEm,
      naoFeitaEm: linha.naoFeitaEm,
      minutosRealizados: linha.minutosRealizados,
      edicao,
    });
  }
}
