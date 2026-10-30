import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALTERACOES_GUARDADAS } from "../../../src/config/constantes.js";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../../src/excecoes/RegraNegocioException.js";
import { AlteracaoDesfeita } from "../../../src/modulos/alteracao/AlteracaoDesfeita.js";
import { GestorAlteracao } from "../../../src/modulos/alteracao/GestorAlteracao.js";
import {
  type AlvosAlteracao,
  type RegistradorAlteracao,
} from "../../../src/modulos/alteracao/RegistradorAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../../../src/modulos/alteracao/RepositorioAlteracaoEmBDR.js";
import { ValidadorAlteracao } from "../../../src/modulos/alteracao/ValidadorAlteracao.js";
import { GestorBacklog } from "../../../src/modulos/backlog/GestorBacklog.js";
import { RepositorioItemBacklogEmBDR } from "../../../src/modulos/backlog/RepositorioItemBacklogEmBDR.js";
import { ValidadorBacklog } from "../../../src/modulos/backlog/ValidadorBacklog.js";
import { GestorCategoria } from "../../../src/modulos/categoria/GestorCategoria.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../../../src/modulos/categoria/ValidadorCategoria.js";
import { type DataCivil, dataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { type Ocorrencia } from "../../../src/modulos/tarefa/Ocorrencia.js";
import { type RepositorioTarefa } from "../../../src/modulos/tarefa/RepositorioTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { type TarefaDto } from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "../tarefa/categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql, 010-tarefas.sql e
// 020-series.sql. As tarefas criadas aqui ficam em 2029 e 2030, longe das
// listagens ancoradas na massa.
const usuario = 1;
const outroUsuario = 2;
const idInexistente = 999_999;
// Diaria de 30/09 a 03/10/2026: 30/09 editada e movida para 02/10, 01/10
// excluida, 02/10 concluida em 02/10 10:30Z; 03/10 pendente e sem linha.
const idCaminhada = 20;

// Instantes distintos: o retrato pega uma linha que nao voltou ao
// `atualizado_em` de antes.
const agoraDoPreparo = "2026-10-06T15:00:00.000Z";
const agoraDaOperacao = "2026-10-07T09:30:00.123Z";
const agoraDoDesfazer = "2026-10-07T09:30:05.000Z";

// "GET /ocorrencias num intervalo largo": 3652 dias, dentro do maximo.
const intervaloLargo = { de: "2026-01-01", ate: "2035-12-31" };

const alteracaoNaoEncontrada = "Alteracao nao encontrada";
const naoEaUltima = "So a ultima alteracao pode ser desfeita";
const jaDesfeita = "A alteracao ja foi desfeita";
const categoriaExcluida = "A categoria da tarefa foi excluida";
const categoriaDoItemExcluida = "A categoria do item do backlog foi excluida";

/** O estado observavel de um usuario: o que desfazer tem de devolver igual. */
type Retrato = {
  /** As linhas cruas de `tarefa` (todas as colunas, por `to_jsonb`). */
  tarefas: unknown[];
  /** As linhas cruas de `ocorrencia` das tarefas do usuario. */
  ocorrencias: unknown[];
  /** `GET /ocorrencias` no intervalo largo. */
  lista: Ocorrencia[];
  /** `GET /tarefas/:id` de cada tarefa. */
  detalhes: TarefaDto[];
};

/** Uma serie com as tres excecoes, e as seis datas dela. */
type SerieComExcecoes = { id: number; d: string[] };

type Preparado = {
  operar: () => Promise<unknown>;
  /** Confere que a operacao fez o que o caso diz, antes de desfazer. */
  conferir?: (resultado: unknown) => Promise<void>;
};

type Caso = { nome: string; preparar: () => Promise<Preparado> };

function diariaVezes(ocorrencias: number): Record<string, unknown> {
  return {
    frequencia: "diaria",
    intervalo: 1,
    termino: { tipo: "apos", ocorrencias },
  };
}

function relogioEm(agoraIso: string): Relogio {
  return { agora: () => new Date(agoraIso) };
}

/** O `alteracaoId` de uma resposta de `GestorTarefa`, que tem de ser um numero. */
function alteracaoIdDe(resultado: unknown): number {
  const id =
    typeof resultado === "object" && resultado !== null && "alteracaoId" in resultado
      ? resultado.alteracaoId
      : undefined;
  if (typeof id !== "number") {
    throw new Error(`A resposta nao trouxe um alteracaoId numerico: ${JSON.stringify(resultado)}`);
  }

  return id;
}

/** O id da tarefa de uma resposta `{ tarefa }`. */
function idDaTarefaDe(resultado: unknown): number {
  const tarefa =
    typeof resultado === "object" && resultado !== null && "tarefa" in resultado
      ? resultado.tarefa
      : undefined;
  if (typeof tarefa !== "object" || tarefa === null || !("id" in tarefa) || typeof tarefa.id !== "number") {
    throw new Error(`A resposta nao trouxe a tarefa: ${JSON.stringify(resultado)}`);
  }

  return tarefa.id;
}

/**
 * O repositorio real, com uma falha plantada depois da operacao inteira (o
 * diario ja gravado), ainda dentro da transacao: o diario tem de voltar junto.
 */
function falhandoDepoisDoDiario(base: RepositorioTarefa): RepositorioTarefa {
  const envolto = Object.create(base) as RepositorioTarefa;
  envolto.emTransacao = <T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
  ): Promise<T> =>
    base.emTransacao(async (repositorio) => {
      await operacao(repositorio);
      throw new Error("falha plantada depois do diario");
    });

  return envolto;
}

/**
 * O repositorio real, com o `registrar` do diario esperando `pausa`: a
 * operacao fica parada com a tarefa travada e as escritas feitas, sem
 * commit. `chegou` resolve quando ela para.
 */
function pausandoNoDiario(
  base: RepositorioTarefa,
  pausa: Promise<void>,
  chegou: () => void,
): RepositorioTarefa {
  const envolto = Object.create(base) as RepositorioTarefa;
  envolto.registrador = (): RegistradorAlteracao => {
    const real = base.registrador();
    return {
      capturar: (usuarioId, alvos) => real.capturar(usuarioId, alvos),
      registrar: async (usuarioId, antes, criadas, agora) => {
        chegou();
        await pausa;
        return real.registrar(usuarioId, antes, criadas, agora);
      },
    };
  };
  envolto.emTransacao = <T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
  ): Promise<T> =>
    base.emTransacao((repositorio) =>
      operacao(pausandoNoDiario(repositorio, pausa, chegou)),
    );

  return envolto;
}

describe("GestorAlteracao", () => {
  let pool: Pool | undefined;
  let categoriaDe: CategoriaDe = categoriasNaoLidas;

  beforeAll(async () => {
    if (env.environment !== "test") {
      throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
    }

    await execFileAsync(
      process.execPath,
      [path.join(raizApi, "scripts", "popular-dados-teste.cjs")],
      { cwd: raizApi },
    );

    pool = await new GestorConexao().conexaoPostgres({
      database: env.dbName,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    categoriaDe = await lerCategorias(pool);
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  function exigirPool(): Pool {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return pool;
  }

  function criarGestor(agoraIso = agoraDoDesfazer): GestorAlteracao {
    return new GestorAlteracao(
      new RepositorioAlteracaoEmBDR(exigirPool()),
      new ValidadorAlteracao(),
      relogioEm(agoraIso),
    );
  }

  function gestorTarefa(agoraIso = agoraDoPreparo): GestorTarefa {
    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogioEm(agoraIso),
    );
  }

  async function desfazer(alteracaoId: number, dono = usuario): Promise<AlteracaoDesfeita> {
    return criarGestor().desfazer(dono, { id: String(alteracaoId) });
  }

  async function retrato(dono = usuario, intervalo = intervaloLargo): Promise<Retrato> {
    const banco = exigirPool();
    const tarefas = await banco.query<{ id: string; linha: unknown }>(
      "select t.id, to_jsonb(t) as linha from tarefa t where t.usuario_id = $1 order by t.id",
      [dono],
    );
    const ocorrencias = await banco.query<{ linha: unknown }>(
      `select to_jsonb(o) as linha
       from ocorrencia o join tarefa t on t.id = o.tarefa_id
       where t.usuario_id = $1
       order by o.tarefa_id, o.data_original`,
      [dono],
    );
    const gestor = gestorTarefa();

    return {
      tarefas: tarefas.rows.map((r) => r.linha),
      ocorrencias: ocorrencias.rows.map((r) => r.linha),
      lista: await gestor.listarOcorrencias(dono, intervalo),
      detalhes: await Promise.all(
        tarefas.rows.map((r) => gestor.buscarPorId(dono, { id: r.id })),
      ),
    };
  }

  /** A linha crua da tarefa e as de `ocorrencia` dela. */
  async function linhasCruas(
    tarefaId: number,
  ): Promise<{ tarefa: unknown; ocorrencias: unknown[] }> {
    const banco = exigirPool();
    const tarefa = await banco.query<{ linha: unknown }>(
      "select to_jsonb(t) as linha from tarefa t where t.id = $1",
      [tarefaId],
    );
    const ocorrencias = await banco.query<{ linha: unknown }>(
      "select to_jsonb(o) as linha from ocorrencia o where o.tarefa_id = $1 order by o.data_original",
      [tarefaId],
    );

    return {
      tarefa: tarefa.rows[0]?.linha ?? null,
      ocorrencias: ocorrencias.rows.map((r) => r.linha),
    };
  }

  /** Fase 21: `[hora, hora_fim]` da linha de `tarefa`, em HH:mm. */
  async function horarioDaTarefa(tarefaId: number): Promise<(string | null)[]> {
    const { rows } = await exigirPool().query<{ hora: string | null; hora_fim: string | null }>(
      `select to_char(hora, 'HH24:MI') as hora, to_char(hora_fim, 'HH24:MI') as hora_fim
       from tarefa where id = $1`,
      [tarefaId],
    );

    return [rows[0]?.hora ?? null, rows[0]?.hora_fim ?? null];
  }

  /** Fase 21: `[hora, hora_fim]` da linha de `ocorrencia` editada, em HH:mm. */
  async function horarioDaOcorrencia(
    tarefaId: number,
    dataOriginal: string,
  ): Promise<(string | null)[]> {
    const { rows } = await exigirPool().query<{ hora: string | null; hora_fim: string | null }>(
      `select to_char(hora, 'HH24:MI') as hora, to_char(hora_fim, 'HH24:MI') as hora_fim
       from ocorrencia where tarefa_id = $1 and data_original = $2`,
      [tarefaId, dataOriginal],
    );

    return [rows[0]?.hora ?? null, rows[0]?.hora_fim ?? null];
  }

  /**
   * Espera, com prazo, ate outra conexao do banco de testes estar parada
   * esperando uma trava (o desfazer, no teste de concorrencia).
   */
  async function esperarConexaoNaTrava(prazoMs = 10_000): Promise<void> {
    const limite = performance.now() + prazoMs;
    for (;;) {
      const { rows } = await exigirPool().query<{ esperando: number }>(
        `select count(*)::int as esperando
         from pg_stat_activity
         where datname = current_database()
           and pid <> pg_backend_pid()
           and wait_event_type = 'Lock'`,
      );
      if ((rows[0]?.esperando ?? 0) > 0) {
        return;
      }
      if (performance.now() > limite) {
        throw new Error(
          `Nenhuma conexao chegou a esperar uma trava em ${String(prazoMs)} ms`,
        );
      }
      await new Promise((resolver) => setTimeout(resolver, 10));
    }
  }

  async function idsDoDiario(dono: number): Promise<number[]> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from alteracao where usuario_id = $1 order by id",
      [dono],
    );

    return rows.map((r) => Number(r.id));
  }

  async function ultimaAlteracao(dono = usuario): Promise<number | null> {
    const ids = await idsDoDiario(dono);

    return ids.at(-1) ?? null;
  }

  async function existe(tarefaId: number): Promise<boolean> {
    return (await linhasCruas(tarefaId)).tarefa !== null;
  }

  async function criarAvulsa(data: string): Promise<number> {
    const { tarefa } = await gestorTarefa().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Avulsa do desfazer",
      descricao: "Antes",
      data,
      hora: "10:00",
      peso: 3,
    });

    return tarefa.id;
  }

  async function criarSerie(repeticao: unknown, data: string): Promise<number> {
    const { tarefa } = await gestorTarefa().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Serie do desfazer",
      descricao: "Base",
      data,
      hora: "09:00",
      peso: 4,
      repeticao,
    });

    return tarefa.id;
  }

  /** Fase 22: `categoria_id` da linha de `tarefa`, ou da de `ocorrencia` com a data original. */
  async function categoriaGravada(tarefaId: number, dataOriginal?: string): Promise<number | null> {
    const { rows } =
      dataOriginal === undefined
        ? await exigirPool().query<{ categoria_id: string | null }>(
            "select categoria_id from tarefa where id = $1",
            [tarefaId],
          )
        : await exigirPool().query<{ categoria_id: string | null }>(
            "select categoria_id from ocorrencia where tarefa_id = $1 and data_original = $2",
            [tarefaId, dataOriginal],
          );
    const categoria = rows[0]?.categoria_id ?? null;

    return categoria === null ? null : Number(categoria);
  }

  /** Fase 22: as categorias do usuario, pela API delas (sem desfazer). */
  function gestorCategoria(): GestorCategoria {
    return new GestorCategoria(
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorCategoria(),
      relogioEm(agoraDoPreparo),
    );
  }

  /** Fase 46: o backlog, para os itens que o diario guarda. */
  function gestorBacklog(): GestorBacklog {
    return new GestorBacklog(
      new RepositorioItemBacklogEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new RepositorioTarefaEmBDR(exigirPool()),
      new ValidadorBacklog(),
      new ValidadorTarefa(),
      relogioEm(agoraDoPreparo),
    );
  }

  async function criarItem(titulo: string, categoriaId = categoriaDe(usuario)): Promise<number> {
    return (await gestorBacklog().criar(usuario, { titulo, categoriaId })).id;
  }

  /**
   * Grava no diario a imagem dos alvos, sem mudar nada: e o que a fase 47 fara
   * ao concluir um item que continua existindo.
   */
  async function registrarImagem(alvos: AlvosAlteracao): Promise<number> {
    return new RepositorioItemBacklogEmBDR(exigirPool()).emTransacao(async (repositorio) => {
      const registrador = repositorio.registrador();
      const antes = await registrador.capturar(usuario, alvos);
      return registrador.registrar(usuario, antes, [], new Date(agoraDaOperacao));
    });
  }

  async function linhaDoItem(id: number): Promise<unknown> {
    const { rows } = await exigirPool().query<{ linha: unknown }>(
      "select to_jsonb(ib) as linha from item_backlog ib where ib.id = $1",
      [id],
    );
    return rows[0]?.linha ?? null;
  }

  /** Uma avulsa ligada ao item, por SQL: o agendamento e da fase 47. */
  async function tarefaLigada(itemId: number, data: string): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, categoria_id, item_backlog_id)
       values ($1, 'Ligada ao item', $2, $3, $4)
       returning id`,
      [usuario, data, categoriaDe(usuario), itemId],
    );
    return Number(rows[0]?.id);
  }

  async function ligacaoDe(tarefaId: number): Promise<number | null> {
    const { rows } = await exigirPool().query<{ item_backlog_id: string | null }>(
      "select item_backlog_id from tarefa where id = $1",
      [tarefaId],
    );
    const ligacao = rows[0]?.item_backlog_id ?? null;
    return ligacao === null ? null : Number(ligacao);
  }

  async function concluir(id: number, dataOriginal?: string, concluida = true): Promise<void> {
    await gestorTarefa().definirConclusao(
      usuario,
      { id: String(id) },
      dataOriginal === undefined ? { concluida } : { concluida, dataOriginal },
    );
  }

  /** Fase 33: marca ou desmarca o "Nao fiz" no preparo. */
  async function marcarNaoFeita(id: number, dataOriginal?: string, naoFeita = true): Promise<void> {
    await gestorTarefa().definirNaoFeita(
      usuario,
      { id: String(id) },
      dataOriginal === undefined ? { naoFeita } : { naoFeita, dataOriginal },
    );
  }

  async function excluirEsta(id: number, dataOriginal: string): Promise<void> {
    await gestorTarefa().excluir(
      usuario,
      { id: String(id) },
      { escopo: "esta", dataOriginal },
    );
  }

  /**
   * Diaria de 6 vezes a partir de `inicio`, as 09:00: d1 concluida, d2
   * excluida, d3 editada e movida para d4 as 18:00, d4 concluida; d0 e d5
   * pendentes e sem linha.
   */
  async function serieComExcecoes(inicio: string): Promise<SerieComExcecoes> {
    const d = [0, 1, 2, 3, 4, 5].map((dias) => somarDias(dataCivil(inicio), dias));
    const [, d1, d2, d3, d4] = d as [DataCivil, DataCivil, DataCivil, DataCivil, DataCivil, DataCivil];
    const id = await criarSerie(diariaVezes(6), inicio);
    await concluir(id, d1);
    await excluirEsta(id, d2);
    await gestorTarefa().editar(
      usuario,
      { id: String(id) },
      { escopo: "esta", dataOriginal: d3, titulo: "Editada", data: d4, hora: "18:00" },
    );
    await concluir(id, d4);

    return { id, d };
  }

  // As operacoes sob teste usam outro instante, e voltam a resposta inteira.
  function operar(): GestorTarefa {
    return gestorTarefa(agoraDaOperacao);
  }

  function editar(id: number, corpo: Record<string, unknown>): Promise<unknown> {
    return operar().editar(usuario, { id: String(id) }, corpo);
  }

  function conclusao(id: number, corpo: Record<string, unknown>): Promise<unknown> {
    return operar().definirConclusao(usuario, { id: String(id) }, corpo);
  }

  function excluir(id: number, consulta: Record<string, unknown> = {}): Promise<unknown> {
    return operar().excluir(usuario, { id: String(id) }, consulta);
  }

  /** Fase 33: o "Nao fiz" sob teste. */
  function naoFeita(id: number, corpo: Record<string, unknown>): Promise<unknown> {
    return operar().definirNaoFeita(usuario, { id: String(id) }, corpo);
  }

  function serieApagada(id: number): () => Promise<void> {
    return async () => {
      expect(await existe(id)).toBe(false);
    };
  }

  /** Uma serie com excecoes e a operacao sobre ela. */
  function naSerie(
    inicio: string,
    montar: (serie: SerieComExcecoes) => Preparado,
  ): () => Promise<Preparado> {
    return async () => montar(await serieComExcecoes(inicio));
  }

  const semanalSegQua = {
    frequencia: "semanal",
    intervalo: 1,
    diasSemana: [1, 3],
    termino: { tipo: "apos", ocorrencias: 4 },
  };

  const casos: Caso[] = [
    {
      nome: "criar uma avulsa",
      preparar: () =>
        Promise.resolve({
          operar: () =>
            operar().criar(usuario, {
              categoriaId: categoriaDe(usuario),
              titulo: "Criada",
              data: "2029-01-05",
            }),
        }),
    },
    {
      nome: "criar uma serie",
      preparar: () =>
        Promise.resolve({
          operar: () =>
            operar().criar(usuario, {
              categoriaId: categoriaDe(usuario),
              titulo: "Serie criada",
              data: "2029-01-15",
              repeticao: diariaVezes(3),
            }),
        }),
    },
    {
      nome: "editar os campos de uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2029-01-25");
        return { operar: () => editar(id, { titulo: "Outro titulo", descricao: "Depois", peso: 9 }) };
      },
    },
    {
      nome: "mover uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2029-02-04");
        return { operar: () => editar(id, { data: "2029-02-06", hora: "16:45" }) };
      },
    },
    {
      nome: "pôr repetição numa avulsa concluída",
      preparar: async () => {
        const id = await criarAvulsa("2029-02-14");
        await concluir(id);
        return {
          operar: () => editar(id, { repeticao: diariaVezes(3) }),
          conferir: async () => {
            expect((await linhasCruas(id)).ocorrencias).toHaveLength(1);
          },
        };
      },
    },
    {
      nome: "concluir uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2029-02-24");
        return { operar: () => conclusao(id, { concluida: true }) };
      },
    },
    {
      nome: "desmarcar uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2029-03-06");
        await concluir(id);
        return { operar: () => conclusao(id, { concluida: false }) };
      },
    },
    {
      nome: "excluir uma avulsa concluída",
      preparar: async () => {
        const id = await criarAvulsa("2029-03-16");
        await concluir(id);
        return { operar: () => excluir(id), conferir: serieApagada(id) };
      },
    },
    {
      nome: "concluir uma ocorrência",
      preparar: naSerie("2029-03-26", ({ id, d }) => ({
        operar: () => conclusao(id, { concluida: true, dataOriginal: d[0] }),
      })),
    },
    {
      nome: "desmarcar uma ocorrência (a linha some)",
      preparar: naSerie("2029-04-05", ({ id, d }) => ({
        operar: () => conclusao(id, { concluida: false, dataOriginal: d[1] }),
        conferir: async () => {
          expect((await linhasCruas(id)).ocorrencias).toHaveLength(3);
        },
      })),
    },
    {
      nome: "desmarcar uma ocorrência editada (a linha fica)",
      preparar: async () => {
        const serie = await serieComExcecoes("2029-04-15");
        await concluir(serie.id, serie.d[3]);
        return {
          operar: () => conclusao(serie.id, { concluida: false, dataOriginal: serie.d[3] }),
        };
      },
    },
    {
      nome: "excluir esta",
      preparar: naSerie("2029-04-25", ({ id, d }) => ({
        operar: () => excluir(id, { escopo: "esta", dataOriginal: d[3] }),
      })),
    },
    {
      nome: "excluir esta, que apaga a série sem ocorrência visível",
      preparar: async () => {
        const id = await criarSerie(diariaVezes(2), "2029-05-05");
        await concluir(id, "2029-05-06");
        await excluirEsta(id, "2029-05-05");
        return {
          operar: () => excluir(id, { escopo: "esta", dataOriginal: "2029-05-06" }),
          conferir: serieApagada(id),
        };
      },
    },
    {
      nome: "excluir esta e as seguintes",
      preparar: naSerie("2029-05-15", ({ id, d }) => ({
        operar: () => excluir(id, { escopo: "seguintes", dataOriginal: d[3] }),
      })),
    },
    {
      nome: "excluir esta e as seguintes, que apaga a série sem ocorrência visível",
      preparar: async () => {
        const serie = await serieComExcecoes("2029-05-25");
        await excluirEsta(serie.id, serie.d[0] ?? "");
        return {
          operar: () => excluir(serie.id, { escopo: "seguintes", dataOriginal: serie.d[1] }),
          conferir: serieApagada(serie.id),
        };
      },
    },
    {
      nome: "excluir esta e as seguintes na primeira ocorrência",
      preparar: naSerie("2029-06-04", ({ id, d }) => ({
        operar: () => excluir(id, { escopo: "seguintes", dataOriginal: d[0] }),
        conferir: serieApagada(id),
      })),
    },
    {
      nome: "excluir todas",
      preparar: naSerie("2029-06-14", ({ id, d }) => ({
        operar: () => excluir(id, { escopo: "todas", dataOriginal: d[1] }),
        conferir: serieApagada(id),
      })),
    },
    {
      nome: "editar esta",
      preparar: naSerie("2029-06-24", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "esta", dataOriginal: d[1], titulo: "So esta", peso: 9 }),
      })),
    },
    {
      nome: "mover esta para o dia inteiro de outro dia",
      preparar: naSerie("2029-07-04", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "esta", dataOriginal: d[0], data: "2029-07-20", hora: null }),
      })),
    },
    {
      nome: "editar esta já editada",
      preparar: naSerie("2029-07-14", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "esta", dataOriginal: d[3], titulo: "De novo" }),
      })),
    },
    {
      nome: "editar esta e as seguintes",
      preparar: naSerie("2029-07-24", ({ id, d }) => ({
        operar: () =>
          editar(id, { escopo: "seguintes", dataOriginal: d[3], titulo: "Parte nova", data: "2029-07-28" }),
        conferir: (resultado) => {
          expect(idDaTarefaDe(resultado)).not.toBe(id);
          return Promise.resolve();
        },
      })),
    },
    {
      nome: "editar esta e as seguintes, que apaga a original sem ocorrência visível",
      preparar: async () => {
        const serie = await serieComExcecoes("2029-08-03");
        await excluirEsta(serie.id, serie.d[0] ?? "");
        return {
          operar: () => editar(serie.id, { escopo: "seguintes", dataOriginal: serie.d[1], peso: 2 }),
          conferir: serieApagada(serie.id),
        };
      },
    },
    {
      nome: "mover esta e as seguintes na primeira ocorrência",
      preparar: naSerie("2029-08-13", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "seguintes", dataOriginal: d[0], data: "2029-08-14", peso: 1 }),
      })),
    },
    {
      nome: "tirar a repetição de esta e as seguintes (vira avulsa)",
      preparar: naSerie("2029-08-23", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "seguintes", dataOriginal: d[4], repeticao: null }),
      })),
    },
    {
      nome: "mudar a repetição de esta e as seguintes",
      preparar: naSerie("2029-09-02", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "seguintes", dataOriginal: d[1], repeticao: semanalSegQua }),
      })),
    },
    {
      nome: "editar todas",
      preparar: naSerie("2029-09-12", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "todas", dataOriginal: d[1], titulo: "Todas", hora: "07:30" }),
      })),
    },
    {
      nome: "mover todas",
      preparar: naSerie("2029-09-22", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "todas", dataOriginal: d[1], data: "2029-09-26" }),
      })),
    },
    {
      nome: "mudar a repetição de todas",
      preparar: naSerie("2029-10-02", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "todas", dataOriginal: d[1], repeticao: diariaVezes(8) }),
      })),
    },
    {
      nome: "tirar a repetição de todas (vira avulsa)",
      preparar: naSerie("2029-10-12", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "todas", dataOriginal: d[1], repeticao: null }),
      })),
    },
    // Fase 21: o termino volta com o desfazer.
    {
      nome: "criar uma avulsa com término no dia seguinte",
      preparar: () =>
        Promise.resolve({
          operar: () =>
            operar().criar(usuario, {
              categoriaId: categoriaDe(usuario),
              titulo: "Noite",
              data: "2030-03-05",
              hora: "23:00",
              horaFim: "07:00",
            }),
          conferir: async (resultado) => {
            expect(await horarioDaTarefa(idDaTarefaDe(resultado))).toEqual(["23:00", "07:00"]);
          },
        }),
    },
    {
      nome: "editar o término de uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2030-03-15");
        return {
          operar: () => editar(id, { horaFim: "12:45" }),
          conferir: async () => {
            expect(await horarioDaTarefa(id)).toEqual(["10:00", "12:45"]);
          },
        };
      },
    },
    {
      nome: "mover uma avulsa com término, que mantém a duração",
      preparar: async () => {
        const id = await criarAvulsa("2030-03-25");
        await gestorTarefa().editar(usuario, { id: String(id) }, { horaFim: "12:30" });
        return {
          operar: () => editar(id, { data: "2030-03-27", hora: "22:00" }),
          conferir: async () => {
            expect(await horarioDaTarefa(id)).toEqual(["22:00", "00:30"]);
          },
        };
      },
    },
    {
      nome: "editar o término de esta",
      preparar: naSerie("2030-04-04", ({ id, d }) => ({
        operar: () => editar(id, { escopo: "esta", dataOriginal: d[0], horaFim: "11:15" }),
        conferir: async () => {
          expect(await horarioDaOcorrencia(id, d[0] ?? "")).toEqual(["09:00", "11:15"]);
        },
      })),
    },
    {
      nome: "mover todas com hora e término novos",
      preparar: naSerie("2030-04-14", ({ id, d }) => ({
        operar: () =>
          editar(id, {
            escopo: "todas",
            dataOriginal: d[1],
            data: d[2],
            hora: "21:00",
            horaFim: "02:00",
          }),
        conferir: async () => {
          expect(await horarioDaTarefa(id)).toEqual(["21:00", "02:00"]);
        },
      })),
    },
    // Fase 22: a categoria volta com o desfazer.
    {
      nome: "trocar a categoria de uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2030-05-04");
        return {
          operar: () => editar(id, { categoriaId: categoriaDe(usuario, "Sono") }),
          conferir: async () => {
            expect(await categoriaGravada(id)).toBe(categoriaDe(usuario, "Sono"));
          },
        };
      },
    },
    {
      nome: "trocar a categoria de esta",
      preparar: naSerie("2030-05-14", ({ id, d }) => ({
        operar: () =>
          editar(id, { escopo: "esta", dataOriginal: d[0], categoriaId: categoriaDe(usuario, "Sono") }),
        conferir: async () => {
          expect(await categoriaGravada(id, d[0])).toBe(categoriaDe(usuario, "Sono"));
        },
      })),
    },
    {
      nome: "trocar a categoria de esta e as seguintes",
      preparar: naSerie("2030-05-24", ({ id, d }) => ({
        operar: () =>
          editar(id, { escopo: "seguintes", dataOriginal: d[3], categoriaId: categoriaDe(usuario, "Sono") }),
        conferir: async (resultado) => {
          expect(await categoriaGravada(idDaTarefaDe(resultado))).toBe(categoriaDe(usuario, "Sono"));
        },
      })),
    },
    {
      nome: "trocar a categoria de todas",
      preparar: naSerie("2030-06-03", ({ id, d }) => ({
        operar: () =>
          editar(id, { escopo: "todas", dataOriginal: d[1], categoriaId: categoriaDe(usuario, "Sono") }),
        conferir: async () => {
          expect(await categoriaGravada(id)).toBe(categoriaDe(usuario, "Sono"));
        },
      })),
    },
    {
      // A linha excluida deixa de ser editada (nao prende a categoria), e o
      // desfazer devolve a edicao com a categoria.
      nome: "excluir esta editada para outra categoria",
      preparar: async () => {
        const { id, d } = await serieComExcecoes("2030-07-03");
        await gestorTarefa().editar(
          usuario,
          { id: String(id) },
          { escopo: "esta", dataOriginal: d[3], categoriaId: categoriaDe(usuario, "Sono") },
        );
        return {
          operar: () => excluir(id, { escopo: "esta", dataOriginal: d[3] }),
          conferir: async () => {
            expect(await categoriaGravada(id, d[3])).toBeNull();
          },
        };
      },
    },
    // Fase 33: o "Nao fiz" (marcar, desmarcar e concluir uma "Nao fiz") e as
    // operacoes que o carregam, como carregam a conclusao.
    {
      nome: "marcar uma avulsa como não feita",
      preparar: async () => {
        const id = await criarAvulsa("2030-08-01");
        return { operar: () => naoFeita(id, { naoFeita: true }) };
      },
    },
    {
      nome: "marcar uma avulsa concluída como não feita (tira a conclusão)",
      preparar: async () => {
        const id = await criarAvulsa("2030-08-03");
        await concluir(id);
        return { operar: () => naoFeita(id, { naoFeita: true }) };
      },
    },
    {
      nome: "desmarcar o não fiz de uma avulsa",
      preparar: async () => {
        const id = await criarAvulsa("2030-08-05");
        await marcarNaoFeita(id);
        return { operar: () => naoFeita(id, { naoFeita: false }) };
      },
    },
    {
      nome: "concluir uma avulsa não feita (tira o não fiz)",
      preparar: async () => {
        const id = await criarAvulsa("2030-08-07");
        await marcarNaoFeita(id);
        return { operar: () => conclusao(id, { concluida: true }) };
      },
    },
    {
      nome: "marcar uma ocorrência como não feita",
      preparar: naSerie("2030-08-09", ({ id, d }) => ({
        operar: () => naoFeita(id, { naoFeita: true, dataOriginal: d[0] }),
      })),
    },
    {
      nome: "marcar uma ocorrência concluída como não feita",
      preparar: naSerie("2030-08-17", ({ id, d }) => ({
        operar: () => naoFeita(id, { naoFeita: true, dataOriginal: d[1] }),
      })),
    },
    {
      nome: "desmarcar o não fiz de uma ocorrência (a linha some)",
      preparar: async () => {
        const serie = await serieComExcecoes("2030-08-25");
        await marcarNaoFeita(serie.id, serie.d[5]);
        return {
          operar: () => naoFeita(serie.id, { naoFeita: false, dataOriginal: serie.d[5] }),
          conferir: async () => {
            expect((await linhasCruas(serie.id)).ocorrencias).toHaveLength(4);
          },
        };
      },
    },
    {
      nome: "concluir uma ocorrência não feita (tira o não fiz)",
      preparar: async () => {
        const serie = await serieComExcecoes("2030-09-02");
        await marcarNaoFeita(serie.id, serie.d[0]);
        return { operar: () => conclusao(serie.id, { concluida: true, dataOriginal: serie.d[0] }) };
      },
    },
    {
      nome: "pôr repetição numa avulsa não feita",
      preparar: async () => {
        const id = await criarAvulsa("2030-09-10");
        await marcarNaoFeita(id);
        return { operar: () => editar(id, { repeticao: diariaVezes(3) }) };
      },
    },
    {
      nome: "mover todas, com uma ocorrência não feita",
      preparar: async () => {
        const serie = await serieComExcecoes("2030-09-18");
        await marcarNaoFeita(serie.id, serie.d[5]);
        return {
          operar: () =>
            editar(serie.id, { escopo: "todas", dataOriginal: "2030-09-18", data: "2030-09-19" }),
        };
      },
    },
    {
      nome: "tirar a repetição de todas, com a primeira ocorrência não feita (vira avulsa não feita)",
      preparar: async () => {
        const id = await criarSerie(diariaVezes(3), "2030-09-26");
        await marcarNaoFeita(id, "2030-09-26");
        return { operar: () => editar(id, { escopo: "todas", dataOriginal: "2030-09-27", repeticao: null }) };
      },
    },
  ];

  describe("desfazer", () => {
    it.each(casos)("$nome: desfazer devolve o mesmo retrato", async ({ preparar }) => {
      const { operar: aplicar, conferir } = await preparar();
      const antes = await retrato();

      const resultado = await aplicar();
      const alteracaoId = alteracaoIdDe(resultado);
      expect(alteracaoId).toBe(await ultimaAlteracao());
      await conferir?.(resultado);
      expect(await retrato()).not.toEqual(antes);

      await desfazer(alteracaoId);

      expect(await retrato()).toEqual(antes);
    });

    it("uma imagem gravada antes da 008, sem a coluna nao_feita_em, volta com o nao fiz nulo", async () => {
      const banco = exigirPool();
      /** A imagem como as gravadas antes da 008: as linhas sem a chave `nao_feita_em`. */
      const tirarColuna = async (alteracaoId: number): Promise<void> => {
        await banco.query(
          `update alteracao
           set antes = jsonb_set(
             jsonb_set(antes, '{tarefas}', coalesce(
               (select jsonb_agg(t - 'nao_feita_em') from jsonb_array_elements(antes -> 'tarefas') t),
               '[]'::jsonb)),
             '{ocorrencias}', coalesce(
               (select jsonb_agg(o - 'nao_feita_em') from jsonb_array_elements(antes -> 'ocorrencias') o),
               '[]'::jsonb))
           where id = $1`,
          [alteracaoId],
        );
        const { rows } = await banco.query<{ tem: boolean }>(
          "select antes::text like '%nao_feita_em%' as tem from alteracao where id = $1",
          [alteracaoId],
        );
        expect(rows[0]?.tem).toBe(false);
      };
      const avulsa = await criarAvulsa("2030-10-05");
      const serie = await criarSerie(diariaVezes(3), "2030-10-05");
      await concluir(serie, "2030-10-06");

      // A avulsa: a imagem da edicao, sem a coluna; depois, um "Nao fiz" que a
      // imagem nao conhece (posto direto no banco, sem diario).
      const naAvulsa = alteracaoIdDe(await editar(avulsa, { titulo: "Depois da 008" }));
      await tirarColuna(naAvulsa);
      await banco.query("update tarefa set nao_feita_em = now() where id = $1", [avulsa]);
      await desfazer(naAvulsa);
      const avulsaDesfeita = await banco.query<{ titulo: string; nao_feita_em: Date | null }>(
        "select titulo, nao_feita_em from tarefa where id = $1",
        [avulsa],
      );

      // A serie: a imagem de "todas" leva a linha da ocorrencia concluida.
      const naSerie = alteracaoIdDe(
        await editar(serie, { escopo: "todas", dataOriginal: "2030-10-05", titulo: "Depois da 008" }),
      );
      await tirarColuna(naSerie);
      await banco.query(
        `update ocorrencia set concluida_em = null, nao_feita_em = now()
         where tarefa_id = $1 and data_original = '2030-10-06'`,
        [serie],
      );
      await desfazer(naSerie);
      const ocorrenciaDesfeita = await banco.query<{
        concluida_em: Date | null;
        nao_feita_em: Date | null;
      }>(
        "select concluida_em, nao_feita_em from ocorrencia where tarefa_id = $1",
        [serie],
      );

      expect(avulsaDesfeita.rows).toEqual([{ titulo: "Avulsa do desfazer", nao_feita_em: null }]);
      expect(ocorrenciaDesfeita.rows).toEqual([
        { concluida_em: new Date(agoraDoPreparo), nao_feita_em: null },
      ]);
    });

    it("desfaz a ultima alteracao e responde com o id e o instante do relogio", async () => {
      const id = await criarAvulsa("2029-11-01");
      const { alteracaoId } = await operar().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const resultado = await desfazer(alteracaoId);

      expect(resultado).toBeInstanceOf(AlteracaoDesfeita);
      expect(resultado).toEqual({ alteracaoId, desfeitaEm: agoraDoDesfazer });
      const { rows } = await exigirPool().query<{ desfeita_em: Date | null }>(
        "select desfeita_em from alteracao where id = $1",
        [alteracaoId],
      );
      expect(rows[0]?.desfeita_em?.toISOString()).toBe(agoraDoDesfazer);
    });

    it("desfazer esta e as seguintes restaura a serie original inteira e apaga a serie nova", async () => {
      const { id, d } = await serieComExcecoes("2030-01-06");
      const original = await linhasCruas(id);

      const resultado = await editar(id, {
        escopo: "seguintes",
        dataOriginal: d[3],
        titulo: "Parte nova",
      });
      const nova = idDaTarefaDe(resultado);
      expect(nova).not.toBe(id);
      expect(await existe(nova)).toBe(true);

      await desfazer(alteracaoIdDe(resultado));

      expect(await linhasCruas(id)).toEqual(original);
      expect(await linhasCruas(nova)).toEqual({ tarefa: null, ocorrencias: [] });
      await expect(
        gestorTarefa().buscarPorId(usuario, { id: String(nova) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      const lista = await gestorTarefa().listarOcorrencias(usuario, {
        de: "2030-01-01",
        ate: "2030-01-31",
      });
      expect(
        lista
          .filter((o) => o.tarefaId === id || o.tarefaId === nova)
          .map((o) => [o.tarefaId, o.dataOriginal, o.data, o.titulo, o.concluida]),
      ).toEqual([
        [id, "2030-01-06", "2030-01-06", "Serie do desfazer", false],
        [id, "2030-01-07", "2030-01-07", "Serie do desfazer", true],
        [id, "2030-01-10", "2030-01-10", "Serie do desfazer", true],
        [id, "2030-01-09", "2030-01-10", "Editada", false],
        [id, "2030-01-11", "2030-01-11", "Serie do desfazer", false],
      ]);
    });

    it("desfazer a exclusao de todas devolve a serie da massa com as conclusoes e as excecoes, com os mesmos ids", async () => {
      const antes = await linhasCruas(idCaminhada);
      const resultado = await excluir(idCaminhada, {
        escopo: "todas",
        dataOriginal: "2026-10-03",
      });
      expect(await linhasCruas(idCaminhada)).toEqual({ tarefa: null, ocorrencias: [] });

      await desfazer(alteracaoIdDe(resultado));

      expect(await linhasCruas(idCaminhada)).toEqual(antes);
      const { rows } = await exigirPool().query<{
        data_original: string;
        excluida: boolean;
        concluida_em: Date | null;
        editada: boolean;
        data: string | null;
      }>(
        `select data_original, excluida, concluida_em, editada, data
         from ocorrencia where tarefa_id = $1 order by data_original`,
        [idCaminhada],
      );
      expect(
        rows.map((r) => [r.data_original, r.excluida, r.concluida_em?.toISOString() ?? null, r.editada, r.data]),
      ).toEqual([
        ["2026-09-30", false, null, true, "2026-10-02"],
        ["2026-10-01", true, null, false, null],
        ["2026-10-02", false, "2026-10-02T10:30:00.000Z", false, null],
      ]);
      expect(
        await gestorTarefa().buscarPorId(usuario, { id: String(idCaminhada) }),
      ).toEqual(expect.objectContaining({ id: idCaminhada, titulo: "Caminhada" }));
      const semana = await gestorTarefa().listarOcorrencias(usuario, {
        de: "2026-09-27",
        ate: "2026-10-03",
      });
      expect(
        semana
          .filter((o) => o.tarefaId === idCaminhada)
          .map((o) => [o.dataOriginal, o.data, o.concluida]),
      ).toEqual([
        ["2026-09-30", "2026-10-02", false],
        ["2026-10-02", "2026-10-02", true],
        ["2026-10-03", "2026-10-03", false],
      ]);
    });

    it("responde 404 para a alteracao que nao existe", async () => {
      const promessa = desfazer(idInexistente);

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow(alteracaoNaoEncontrada);
    });

    it("responde 404 para a alteracao de outro usuario, sem mexer em nada", async () => {
      const { alteracaoId } = await gestorTarefa().criar(outroUsuario, {
        categoriaId: categoriaDe(outroUsuario),
        titulo: "Do outro usuario",
        data: "2029-11-10",
      });
      const doOutro = await retrato(outroUsuario);
      const meu = await retrato();

      const promessa = desfazer(alteracaoId, usuario);

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow(alteracaoNaoEncontrada);
      expect(await retrato(outroUsuario)).toEqual(doOutro);
      expect(await retrato()).toEqual(meu);
      // O dono ainda desfaz.
      await desfazer(alteracaoId, outroUsuario);
    });

    it("responde 409 para uma alteracao que nao e a ultima, sem mexer em nada", async () => {
      const id = await criarAvulsa("2029-11-20");
      const primeira = alteracaoIdDe(await conclusao(id, { concluida: true }));
      const segunda = alteracaoIdDe(await editar(id, { peso: 10 }));
      const antes = await retrato();

      const promessa = desfazer(primeira);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(naoEaUltima);
      expect(await retrato()).toEqual(antes);
      // A ultima continua desfazivel.
      await desfazer(segunda);
    });

    it("responde 409 para a alteracao ja desfeita, sem mexer em nada", async () => {
      const id = await criarAvulsa("2029-11-25");
      const alteracaoId = alteracaoIdDe(await conclusao(id, { concluida: true }));
      await desfazer(alteracaoId);
      const antes = await retrato();

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(jaDesfeita);
      expect(await retrato()).toEqual(antes);
    });

    it("nao grava alteracao nova: depois de desfazer, a anterior nao fica desfazivel", async () => {
      const id = await criarAvulsa("2029-12-01");
      const primeira = alteracaoIdDe(await conclusao(id, { concluida: true }));
      const segunda = alteracaoIdDe(await editar(id, { titulo: "Segunda" }));
      const diario = await idsDoDiario(usuario);

      await desfazer(segunda);

      expect(await idsDoDiario(usuario)).toEqual(diario);
      const promessa = desfazer(primeira);
      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(naoEaUltima);
    });

    it("a edicao recusada (422) nao grava alteracao: a anterior continua a ultima e desfazivel", async () => {
      const id = await criarSerie(diariaVezes(5), "2029-12-06");
      await excluirEsta(id, "2029-12-06");
      await excluirEsta(id, "2029-12-07");
      const antes = await retrato();
      const anterior = alteracaoIdDe(
        await conclusao(id, { concluida: true, dataOriginal: "2029-12-08" }),
      );
      const diario = await idsDoDiario(usuario);

      await expect(
        editar(id, { escopo: "todas", dataOriginal: "2029-12-08", repeticao: diariaVezes(2) }),
      ).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(
        excluir(id, { escopo: "esta", dataOriginal: "2029-12-06" }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      expect(await idsDoDiario(usuario)).toEqual(diario);
      expect(await ultimaAlteracao()).toBe(anterior);
      await desfazer(anterior);
      expect(await retrato()).toEqual(antes);
    });

    it("responde 409 para a exclusao de uma tarefa cuja categoria foi excluida depois, sem mexer em nada", async () => {
      const { id: categoria } = await gestorCategoria().criar(usuario, {
        nome: "Excluida depois da tarefa",
        cor: "cinza",
      });
      const { tarefa } = await gestorTarefa().criar(usuario, {
        categoriaId: categoria,
        titulo: "Na categoria que sai",
        data: "2030-06-13",
      });
      const alteracaoId = alteracaoIdDe(await excluir(tarefa.id));
      await gestorCategoria().excluir(usuario, { id: String(categoria) });
      const antes = await retrato();

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(categoriaExcluida);
      expect(await retrato()).toEqual(antes);
      const { rows } = await exigirPool().query<{ desfeita_em: Date | null }>(
        "select desfeita_em from alteracao where id = $1",
        [alteracaoId],
      );
      expect(rows[0]?.desfeita_em).toBeNull();
    });

    it("responde 409 para a exclusao de uma serie cuja ocorrencia editada estava numa categoria excluida depois", async () => {
      const { id: categoria } = await gestorCategoria().criar(usuario, {
        nome: "Excluida depois da ocorrencia",
        cor: "cinza",
      });
      const id = await criarSerie(diariaVezes(3), "2030-06-23");
      await gestorTarefa().editar(
        usuario,
        { id: String(id) },
        { escopo: "esta", dataOriginal: "2030-06-24", categoriaId: categoria },
      );
      const alteracaoId = alteracaoIdDe(
        await excluir(id, { escopo: "todas", dataOriginal: "2030-06-23" }),
      );
      await gestorCategoria().excluir(usuario, { id: String(categoria) });
      const antes = await retrato();

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(categoriaExcluida);
      expect(await retrato()).toEqual(antes);
      expect(await existe(id)).toBe(false);
    });

    it("responde 422 para o id invalido", async () => {
      const promessa = criarGestor().desfazer(usuario, { id: "abc" });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("id: id deve ser um numero");
    });

    it("a operacao que falha depois de gravar o diario nao deixa alteracao: a anterior continua a ultima e desfazivel", async () => {
      const id = await criarAvulsa("2029-12-11");
      const antes = await retrato();
      const anterior = alteracaoIdDe(await conclusao(id, { concluida: true }));
      const diario = await idsDoDiario(usuario);
      const depoisDaAnterior = await retrato();
      const gestor = new GestorTarefa(
        falhandoDepoisDoDiario(new RepositorioTarefaEmBDR(exigirPool())),
        new RepositorioCategoriaEmBDR(exigirPool()),
        new ValidadorTarefa(),
        relogioEm(agoraDaOperacao),
      );

      await expect(
        gestor.excluir(usuario, { id: String(id) }),
      ).rejects.toThrow("falha plantada depois do diario");

      expect(await idsDoDiario(usuario)).toEqual(diario);
      expect(await retrato()).toEqual(depoisDaAnterior);
      await desfazer(anterior);
      expect(await retrato()).toEqual(antes);
    });

    it("espera a operacao em curso sobre as mesmas tarefas e responde 409, sem desfazer por cima dela", async () => {
      const id = await criarAvulsa("2029-12-16");
      const anterior = alteracaoIdDe(await conclusao(id, { concluida: true }));
      let liberar = (): void => undefined;
      const pausa = new Promise<void>((resolver) => {
        liberar = resolver;
      });
      let avisar = (): void => undefined;
      const chegou = new Promise<void>((resolver) => {
        avisar = resolver;
      });
      const gestor = new GestorTarefa(
        pausandoNoDiario(new RepositorioTarefaEmBDR(exigirPool()), pausa, avisar),
        new RepositorioCategoriaEmBDR(exigirPool()),
        new ValidadorTarefa(),
        relogioEm(agoraDaOperacao),
      );

      const emCurso = gestor.editar(usuario, { id: String(id) }, { peso: 9 });
      await chegou;
      const desfazendo = desfazer(anterior);
      const contraOVazio = desfazendo.catch(() => undefined);
      // So libera a operacao depois que o desfazer esta de fato parado numa
      // trava: sem isso, numa maquina carregada, ele chegaria depois do commit
      // e o teste nao pegaria um desfazer que nao trava as tarefas.
      await esperarConexaoNaTrava();
      liberar();
      const { alteracaoId } = await emCurso;
      await contraOVazio;

      await expect(desfazendo).rejects.toThrow(naoEaUltima);
      expect(await ultimaAlteracao()).toBe(alteracaoId);
      expect(
        await gestorTarefa().buscarPorId(usuario, { id: String(id) }),
      ).toEqual(expect.objectContaining({ peso: 9, concluida: true }));
    });

    it("guarda so as ALTERACOES_GUARDADAS mais recentes do usuario: a podada responde 404", async () => {
      await gestorTarefa().criar(outroUsuario, {
        categoriaId: categoriaDe(outroUsuario),
        titulo: "Diario do outro",
        data: "2029-12-20",
      });
      const doOutro = await idsDoDiario(outroUsuario);
      const id = await criarAvulsa("2029-12-21");
      const ids: number[] = [];
      for (let vez = 0; vez < ALTERACOES_GUARDADAS + 2; vez++) {
        ids.push(alteracaoIdDe(await conclusao(id, { concluida: vez % 2 === 0 })));
      }

      expect(await idsDoDiario(usuario)).toEqual(ids.slice(2));
      expect(await idsDoDiario(outroUsuario)).toEqual(doOutro);
      for (const podada of ids.slice(0, 2)) {
        await expect(desfazer(podada)).rejects.toThrow(alteracaoNaoEncontrada);
      }
      await expect(desfazer(ids[2] ?? 0)).rejects.toThrow(naoEaUltima);
    });

    // Fase 47: o item que ainda existe volta so na situacao (e nos instantes
    // dela); a edicao feita depois da imagem, que nao grava no diario, fica.
    it("o item da imagem que ainda existe volta so na situacao, por cima dele, sem perder a edicao nem desligar a tarefa ligada a ele depois", async () => {
      const item = await criarItem("Item que continua existindo");
      const antes = (await linhaDoItem(item)) as Record<string, unknown>;
      const alteracaoId = await registrarImagem({ itensBacklog: [item] });
      await exigirPool().query(
        `update item_backlog
         set titulo = 'Mudou depois da imagem', situacao = 'concluido', concluido_em = now()
         where id = $1`,
        [item],
      );
      const tarefa = await tarefaLigada(item, "2030-08-01");

      await desfazer(alteracaoId);

      expect(await linhaDoItem(item)).toEqual({ ...antes, titulo: "Mudou depois da imagem" });
      expect(await ligacaoDe(tarefa)).toBe(item);
    });

    it("desfazer a conclusao de uma tarefa ligada devolve o item ao quadro e a tarefa a pendente", async () => {
      const item = await criarItem("Item da conclusao desfeita");
      const tarefa = await tarefaLigada(item, "2030-08-04");
      const antesDoItem = await linhaDoItem(item);
      const antesDaTarefa = (await linhasCruas(tarefa)).tarefa;
      const resultado = await gestorTarefa(agoraDaOperacao).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );
      expect(await linhaDoItem(item)).toEqual(
        expect.objectContaining({ situacao: "concluido" }),
      );

      await desfazer(alteracaoIdDe(resultado));

      expect(await linhaDoItem(item)).toEqual(antesDoItem);
      expect((await linhasCruas(tarefa)).tarefa).toEqual(antesDaTarefa);
    });

    it("desfazer a exclusao da concluida ligada devolve a tarefa, a ligacao e o item concluido", async () => {
      const item = await criarItem("Item da exclusao desfeita");
      const tarefa = await tarefaLigada(item, "2030-08-05");
      await concluir(tarefa);
      const antesDoItem = await linhaDoItem(item);
      const antesDaTarefa = (await linhasCruas(tarefa)).tarefa;
      const resultado = await gestorTarefa(agoraDaOperacao).excluir(usuario, {
        id: String(tarefa),
      });
      expect(await linhaDoItem(item)).toEqual(expect.objectContaining({ situacao: "quadro" }));

      await desfazer(alteracaoIdDe(resultado));

      expect(await linhaDoItem(item)).toEqual(antesDoItem);
      expect((await linhasCruas(tarefa)).tarefa).toEqual(antesDaTarefa);
      expect(await ligacaoDe(tarefa)).toBe(item);
    });

    it("responde 409 quando a tarefa da imagem aponta para um item do backlog que saiu depois, sem mexer em nada", async () => {
      const item = await criarItem("Item que sai antes do desfazer");
      const tarefa = await tarefaLigada(item, "2030-08-06");
      const alteracaoId = await registrarImagem({ tarefas: [tarefa] });
      await exigirPool().query("delete from item_backlog where id = $1", [item]);
      const antes = await linhasCruas(tarefa);

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("O item do backlog da tarefa foi excluido");
      expect(await linhasCruas(tarefa)).toEqual(antes);
      const { rows } = await exigirPool().query<{ desfeita_em: Date | null }>(
        "select desfeita_em from alteracao where id = $1",
        [alteracaoId],
      );
      expect(rows[0]?.desfeita_em).toBeNull();
    });

    it("responde 409 quando a pendente da imagem voltaria ligada a um item que ja tem outra pendente, sem mexer em nada", async () => {
      const item = await criarItem("Item com duas pendentes no desfazer");
      const tarefa = await tarefaLigada(item, "2030-08-07");
      const alteracaoId = await registrarImagem({ tarefas: [tarefa] });
      await exigirPool().query("update tarefa set nao_feita_em = now() where id = $1", [tarefa]);
      const outra = await tarefaLigada(item, "2030-08-08");
      const antes = await linhasCruas(tarefa);

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("O item já possui uma tarefa agendada pendente.");
      expect(await linhasCruas(tarefa)).toEqual(antes);
      expect(await ligacaoDe(outra)).toBe(item);
    });

    it("a tarefa da imagem volta ligada ao item da mesma imagem", async () => {
      const item = await criarItem("Item com a tarefa na imagem");
      const tarefa = await tarefaLigada(item, "2030-08-02");
      const antesDoItem = await linhaDoItem(item);
      const antesDaTarefa = (await linhasCruas(tarefa)).tarefa;
      const alteracaoId = await registrarImagem({ tarefas: [tarefa], itensBacklog: [item] });
      await exigirPool().query("update tarefa set concluida_em = now() where id = $1", [tarefa]);
      await exigirPool().query(
        "update item_backlog set situacao = 'concluido', concluido_em = now() where id = $1",
        [item],
      );

      await desfazer(alteracaoId);

      expect(await linhaDoItem(item)).toEqual(antesDoItem);
      expect((await linhasCruas(tarefa)).tarefa).toEqual(antesDaTarefa);
      expect(await ligacaoDe(tarefa)).toBe(item);
    });

    it("o item da imagem volta antes das tarefas que apontam para ele", async () => {
      const item = await criarItem("Item que sai depois da imagem");
      const tarefa = await tarefaLigada(item, "2030-08-03");
      const antesDoItem = await linhaDoItem(item);
      const alteracaoId = await registrarImagem({ tarefas: [tarefa], itensBacklog: [item] });
      await exigirPool().query("delete from item_backlog where id = $1", [item]);
      expect(await ligacaoDe(tarefa)).toBeNull();

      await desfazer(alteracaoId);

      expect(await linhaDoItem(item)).toEqual(antesDoItem);
      expect(await ligacaoDe(tarefa)).toBe(item);
    });

    it("responde 409 com a mensagem do item para a exclusao de um item cuja categoria foi excluida depois, sem mexer em nada", async () => {
      const { id: categoria } = await gestorCategoria().criar(usuario, {
        nome: "Excluida depois do item",
        cor: "cinza",
      });
      const item = await criarItem("Item na categoria que sai", categoria);
      const { alteracaoId } = await gestorBacklog().excluir(usuario, { id: String(item) });
      await gestorCategoria().excluir(usuario, { id: String(categoria) });

      const promessa = desfazer(alteracaoId);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(categoriaDoItemExcluida);
      expect(await linhaDoItem(item)).toBeNull();
      const { rows } = await exigirPool().query<{ desfeita_em: Date | null }>(
        "select desfeita_em from alteracao where id = $1",
        [alteracaoId],
      );
      expect(rows[0]?.desfeita_em).toBeNull();
    });
  });
});
