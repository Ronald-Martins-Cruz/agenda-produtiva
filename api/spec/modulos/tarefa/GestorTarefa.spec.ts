import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../../src/excecoes/RegraNegocioException.js";
import { GestorCategoria } from "../../../src/modulos/categoria/GestorCategoria.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../../../src/modulos/categoria/ValidadorCategoria.js";
import { dataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { Ocorrencia } from "../../../src/modulos/tarefa/Ocorrencia.js";
import { type RepositorioTarefa } from "../../../src/modulos/tarefa/RepositorioTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import {
  ResultadoTarefa,
  TarefaDto,
} from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "./categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql e 010-tarefas.sql.
const usuario = 1;
const outroUsuario = 2;
const idTarefaD = 4; // ter 06/10, 14:00, peso 2, pendente
const idTarefaDoOutroUsuario = 100;
const idInexistente = 9999;
// Fase 22: nenhuma categoria da massa nem das criadas aqui chega a ele.
const idCategoriaInexistente = 999_999;
// As tarefas criadas pelos testes ficam longe de outubro de 2026, para nao
// entrarem nas listagens ancoradas na massa.
const dataDeTeste = "2027-03-15";
const agoraDoTeste = "2026-10-06T15:00:00.000Z";
const agoraDepois = "2026-10-07T09:30:00.000Z";

// Series da massa (api/sql/teste/020-series.sql), todas do usuario 1.
const idCaminhada = 20; // diaria 30/09 a 03/10, 07:00: 30/09 movida p/ 02/10, 01/10 excluida, 02/10 concluida
const idAgua = 21; // "Água nas plantas", semanal seg/qua/sex de 12/10 ate 30/10, 08:00
const idFinancas = 22; // mensal na ultima sexta, 2 vezes (30/10 e 27/11)
// O usuario 3 nao tem tarefa na massa: as series dele podem cair em outubro
// de 2026 sem mexer nas listagens do usuario 1.
const usuarioSemTarefas = 3;
const ocorrenciaNaoEncontrada = "Ocorrencia nao encontrada";

// Ordem esperada de 01 a 31/10 (data, hora com nula primeiro, titulo pelo
// colador pt-BR, id e data original), avulsas e ocorrencias de serie juntas.
const idsDeOutubroEmOrdem = [
  7, // 01/10 (a Caminhada de 01/10 foi excluida)
  idCaminhada, idCaminhada, 8, // 02/10: as duas Caminhadas das 07:00 (30/09 movida e 02/10), Reuniao 10:00
  idCaminhada, // 03/10
  1, 2, 3, 4, 5, 6, // 04 a 08/10: o exemplo do design 4.1, sem serie
  9, idAgua, 11, 10, 12, 13, // 12/10: Zeta, depois as 08:00 Água, Alfa e Beta, depois Repetido 08:30
  idAgua, idAgua, idAgua, // 14, 16 e 19/10
  14, // 20/10
  idAgua, idAgua, idAgua, idAgua, // 21, 23, 26 e 28/10
  idFinancas, idAgua, // 30/10: a mensal (dia inteiro) antes da Água das 08:00
  15, // 31/10
];

const diariaSemFim = {
  frequencia: "diaria",
  intervalo: 1,
  termino: { tipo: "nunca" },
};

function diariaVezes(ocorrencias: number): Record<string, unknown> {
  return {
    frequencia: "diaria",
    intervalo: 1,
    termino: { tipo: "apos", ocorrencias },
  };
}

/**
 * O repositorio real, com `apagarExcecoesAPartirDe` falhando por dentro da
 * transacao: prova que a operacao inteira volta atras.
 */
function comFalhaAoApagarExcecoes(base: RepositorioTarefa): RepositorioTarefa {
  const envolto = Object.create(base) as RepositorioTarefa;
  envolto.apagarExcecoesAPartirDe = () =>
    Promise.reject(new Error("falha plantada"));
  envolto.emTransacao = <T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
  ): Promise<T> =>
    base.emTransacao((repositorio) =>
      operacao(comFalhaAoApagarExcecoes(repositorio)),
    );

  return envolto;
}

/**
 * O repositorio real, com `substituirExcecoes` (a ultima escrita do
 * "seguintes" na edicao) falhando por dentro da transacao.
 */
function comFalhaAoSubstituirExcecoes(base: RepositorioTarefa): RepositorioTarefa {
  const envolto = Object.create(base) as RepositorioTarefa;
  envolto.substituirExcecoes = () => Promise.reject(new Error("falha plantada"));
  envolto.emTransacao = <T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
  ): Promise<T> =>
    base.emTransacao((repositorio) =>
      operacao(comFalhaAoSubstituirExcecoes(repositorio)),
    );

  return envolto;
}

type CamposEditados = {
  titulo: string;
  descricao: string;
  data: string;
  hora: string | null;
  /** Fase 21: existe se e so se `hora` existe. */
  horaFim?: string | null;
  peso: number;
  /** Fase 22: sem ela, a da serie. */
  categoriaId?: number;
};

describe("GestorTarefa", () => {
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

  // Os testes da fase 18 usam datas de 2026 com o usuario 3, que nao tem
  // tarefa na massa. Apagar as tarefas dele depois de cada teste deixa essas
  // datas livres para o teste seguinte que listar o usuario 3.
  afterEach(async () => {
    await exigirPool().query("delete from tarefa where usuario_id = $1", [
      usuarioSemTarefas,
    ]);
  });

  function exigirPool(): Pool {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return pool;
  }

  function criarGestor(agoraIso = agoraDoTeste): GestorTarefa {
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogio,
    );
  }

  async function criarTarefaDeTeste(): Promise<number> {
    const resultado = await criarGestor().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Tarefa de teste",
      data: dataDeTeste,
    });

    return resultado.tarefa.id;
  }

  async function criarSerie(
    repeticao: unknown,
    data: string,
    dono = usuario,
  ): Promise<TarefaDto> {
    const resultado = await criarGestor().criar(dono, {
      categoriaId: categoriaDe(dono),
      titulo: "Serie de teste",
      data,
      hora: "09:00",
      peso: 4,
      repeticao,
    });

    return resultado.tarefa;
  }

  // Editar e mover ocorrencia sao da fase 05: aqui a linha editada nasce no
  // banco, como a massa faz. Fase 22: com a categoria da serie, como a API
  // grava a editada que nao muda a categoria.
  async function gravarOcorrenciaEditada(
    tarefaId: number,
    dataOriginal: string,
    campos: CamposEditados,
  ): Promise<void> {
    await exigirPool().query(
      `insert into ocorrencia
         (tarefa_id, data_original, editada, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
       values ($1, $2, true, $3, $4, $5, $6, $7, $8,
         coalesce($9, (select categoria_id from tarefa where id = $1)))`,
      [
        tarefaId,
        dataOriginal,
        campos.titulo,
        campos.descricao,
        campos.data,
        campos.hora,
        campos.horaFim ?? null,
        campos.peso,
        campos.categoriaId ?? null,
      ],
    );
  }

  async function linhasDeOcorrencia(tarefaId: number): Promise<
    {
      data_original: string;
      excluida: boolean;
      concluida_em: Date | null;
      editada: boolean;
    }[]
  > {
    const { rows } = await exigirPool().query<{
      data_original: string;
      excluida: boolean;
      concluida_em: Date | null;
      editada: boolean;
    }>(
      `select data_original, excluida, concluida_em, editada
       from ocorrencia where tarefa_id = $1 order by data_original`,
      [tarefaId],
    );

    return rows;
  }

  async function regraGravada(id: number): Promise<string | null | undefined> {
    const { rows } = await exigirPool().query<{ regra: string | null }>(
      "select regra from tarefa where id = $1",
      [id],
    );

    return rows[0]?.regra;
  }

  /** `[hora, hora_fim]` gravados na linha de `tarefa`, em HH:mm. */
  async function horarioGravado(id: number): Promise<(string | null)[] | undefined> {
    const { rows } = await exigirPool().query<{ hora: string | null; hora_fim: string | null }>(
      `select to_char(hora, 'HH24:MI') as hora, to_char(hora_fim, 'HH24:MI') as hora_fim
       from tarefa where id = $1`,
      [id],
    );

    return rows[0] ? [rows[0].hora, rows[0].hora_fim] : undefined;
  }

  async function totalDeTarefas(): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from tarefa",
    );

    return Number(rows[0]?.total);
  }

  async function listar(
    de: string,
    ate: string,
    dono = usuario,
  ): Promise<Ocorrencia[]> {
    return criarGestor().listarOcorrencias(dono, { de, ate });
  }

  /** Pares `[tarefaId, dataOriginal]`, na ordem da lista. */
  function chaves(ocorrencias: Ocorrencia[]): [number, string | null][] {
    return ocorrencias.map((o) => [o.tarefaId, o.dataOriginal]);
  }

  async function editarSerie(
    id: number,
    corpo: Record<string, unknown>,
    agora = agoraDoTeste,
  ): Promise<ResultadoTarefa> {
    return criarGestor(agora).editar(usuario, { id: String(id) }, corpo);
  }

  /** Fase 21: uma avulsa do usuario 1 com o horario pedido (sem `horaFim`, o padrao). */
  async function criarAvulsaComHorario(
    data: string,
    hora: string | null,
    horaFim?: string,
  ): Promise<number> {
    const { tarefa } = await criarGestor().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Avulsa com termino",
      data,
      hora,
      ...(horaFim === undefined ? {} : { horaFim }),
    });

    return tarefa.id;
  }

  /** Fase 21: uma avulsa do usuario 3 (sem tarefa na massa) com hora. */
  async function criarAvulsaDoUsuario3(
    titulo: string,
    data: string,
    hora: string,
    horaFim?: string,
  ): Promise<number> {
    const { tarefa } = await criarGestor().criar(usuarioSemTarefas, {
      categoriaId: categoriaDe(usuarioSemTarefas),
      titulo,
      data,
      hora,
      ...(horaFim === undefined ? {} : { horaFim }),
    });

    return tarefa.id;
  }

  /** Fase 21: diaria de 03 a 07/10/2026, das 23:30 as 00:45, do usuario 3. */
  async function criarPlantao(): Promise<number> {
    const { tarefa } = await criarGestor().criar(usuarioSemTarefas, {
      categoriaId: categoriaDe(usuarioSemTarefas),
      titulo: "Plantao",
      data: "2026-10-03",
      hora: "23:30",
      horaFim: "00:45",
      repeticao: diariaVezes(5),
    });

    return tarefa.id;
  }

  function editarPlantao(id: number, corpo: Record<string, unknown>): Promise<ResultadoTarefa> {
    return criarGestor().editar(usuarioSemTarefas, { id: String(id) }, corpo);
  }

  async function editarTarefa(
    id: number,
    corpo: Record<string, unknown>,
  ): Promise<ResultadoTarefa> {
    return criarGestor(agoraDepois).editar(usuario, { id: String(id) }, corpo);
  }

  /** `[dataOriginal, hora, horaFim]` de cada ocorrencia da tarefa, na ordem da lista. */
  function horarios(
    ocorrencias: Ocorrencia[],
    id: number,
  ): (string | null)[][] {
    return daTarefa(ocorrencias, id).map((o) => [o.dataOriginal, o.hora, o.horaFim]);
  }

  async function concluirOcorrencias(id: number, ...datas: string[]): Promise<void> {
    for (const dataOriginal of datas) {
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true, dataOriginal },
      );
    }
  }

  async function excluirOcorrencias(id: number, ...datas: string[]): Promise<void> {
    for (const dataOriginal of datas) {
      await criarGestor().excluir(
        usuario,
        { id: String(id) },
        { escopo: "esta", dataOriginal },
      );
    }
  }

  /**
   * Fase 18: uma serie do usuario 3 em 2026, com as ocorrencias `concluir`
   * concluidas, editada pelo `corpo` (com o escopo). Devolve a tarefa da
   * resposta.
   */
  async function editarSerieDe2026(
    repeticao: unknown,
    data: string,
    concluir: string[],
    corpo: Record<string, unknown>,
  ): Promise<TarefaDto> {
    const serie = await criarSerie(repeticao, data, usuarioSemTarefas);
    for (const dataOriginal of concluir) {
      await criarGestor().definirConclusao(
        usuarioSemTarefas,
        { id: String(serie.id) },
        { concluida: true, dataOriginal },
      );
    }
    const resultado = await criarGestor().editar(
      usuarioSemTarefas,
      { id: String(serie.id) },
      corpo,
    );

    return resultado.tarefa;
  }

  /** `[dataOriginal, concluida]` das ocorrencias da tarefa do usuario 3 em `[de, ate]`. */
  async function ocorrenciasDe2026(
    id: number,
    de: string,
    ate: string,
  ): Promise<(string | boolean | null)[][]> {
    return daTarefa(await listar(de, ate, usuarioSemTarefas), id).map((o) => [
      o.dataOriginal,
      o.concluida,
    ]);
  }

  /** Fase 33: marca ou desmarca o "Nao fiz" (`dataOriginal` na repetida), do usuario 3 por padrao. */
  async function definirNaoFeita(
    id: number,
    corpo: Record<string, unknown>,
    dono = usuarioSemTarefas,
    agora = agoraDoTeste,
  ): Promise<ResultadoTarefa> {
    return criarGestor(agora).definirNaoFeita(dono, { id: String(id) }, corpo);
  }

  /** Fase 33: conclui ou desmarca a conclusao, do usuario 3. */
  async function definirConclusaoDe2026(
    id: number,
    corpo: Record<string, unknown>,
    agora = agoraDoTeste,
  ): Promise<ResultadoTarefa> {
    return criarGestor(agora).definirConclusao(usuarioSemTarefas, { id: String(id) }, corpo);
  }

  /** Fase 33: uma avulsa de dia inteiro do usuario 3, que nao tem tarefa na massa. */
  async function criarAvulsaDe2026(data: string): Promise<number> {
    const { tarefa } = await criarGestor().criar(usuarioSemTarefas, {
      categoriaId: categoriaDe(usuarioSemTarefas),
      titulo: "Avulsa do nao fiz",
      data,
      peso: 6,
    });

    return tarefa.id;
  }

  /** Fase 33: `[concluida_em, nao_feita_em]` gravados na linha de `tarefa`, em ISO. */
  async function marcasDaTarefa(id: number): Promise<(string | null)[]> {
    const { rows } = await exigirPool().query<{
      concluida_em: Date | null;
      nao_feita_em: Date | null;
    }>("select concluida_em, nao_feita_em from tarefa where id = $1", [id]);

    return [rows[0]?.concluida_em?.toISOString() ?? null, rows[0]?.nao_feita_em?.toISOString() ?? null];
  }

  /** Fase 33: `[data_original, excluida, concluida_em, nao_feita_em]` de cada linha de `ocorrencia`. */
  async function marcasDasOcorrencias(tarefaId: number): Promise<(string | boolean | null)[][]> {
    const { rows } = await exigirPool().query<{
      data_original: string;
      excluida: boolean;
      concluida_em: Date | null;
      nao_feita_em: Date | null;
    }>(
      `select data_original, excluida, concluida_em, nao_feita_em
       from ocorrencia where tarefa_id = $1 order by data_original`,
      [tarefaId],
    );

    return rows.map((r) => [
      r.data_original,
      r.excluida,
      r.concluida_em?.toISOString() ?? null,
      r.nao_feita_em?.toISOString() ?? null,
    ]);
  }

  /** Fase 33: `[dataOriginal, data, concluida, naoFeita]` das ocorrencias da tarefa do usuario 3. */
  async function situacoesDe2026(
    id: number,
    de: string,
    ate: string,
  ): Promise<(string | boolean | null)[][]> {
    return daTarefa(await listar(de, ate, usuarioSemTarefas), id).map((o) => [
      o.dataOriginal,
      o.data,
      o.concluida,
      o.naoFeita,
    ]);
  }

  /** Fase 33: quantas alteracoes do usuario 3 vieram depois da `desde` (o diario poda as antigas). */
  async function alteracoesDoUsuario3Depois(desde: number | null): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from alteracao where usuario_id = $1 and id > $2",
      [usuarioSemTarefas, desde ?? 0],
    );

    return Number(rows[0]?.total);
  }

  function daTarefa(ocorrencias: Ocorrencia[], id: number): Ocorrencia[] {
    return ocorrencias.filter((o) => o.tarefaId === id);
  }

  /** As datas originais das ocorrencias concluidas da tarefa, na ordem da lista. */
  function concluidas(ocorrencias: Ocorrencia[], id: number): (string | null)[] {
    return daTarefa(ocorrencias, id)
      .filter((o) => o.concluida)
      .map((o) => o.dataOriginal);
  }

  /** `[dataOriginal, data, titulo, hora, peso, concluida]` de cada ocorrencia da tarefa. */
  function resumo(
    ocorrencias: Ocorrencia[],
    id: number,
  ): (string | number | boolean | null)[][] {
    return daTarefa(ocorrencias, id).map((o) => [
      o.dataOriginal,
      o.data,
      o.titulo,
      o.hora,
      o.peso,
      o.concluida,
    ]);
  }

  /** Fase 22: `categoria_id` gravado na linha de `tarefa`. */
  async function categoriaGravada(id: number): Promise<number | null | undefined> {
    const { rows } = await exigirPool().query<{ categoria_id: string | null }>(
      "select categoria_id from tarefa where id = $1",
      [id],
    );

    return rows[0] ? (rows[0].categoria_id === null ? null : Number(rows[0].categoria_id)) : undefined;
  }

  /** Fase 22: `categoria_id` gravado na linha de `ocorrencia`. */
  async function categoriaDaLinha(
    tarefaId: number,
    dataOriginal: string,
  ): Promise<number | null | undefined> {
    const { rows } = await exigirPool().query<{ categoria_id: string | null }>(
      "select categoria_id from ocorrencia where tarefa_id = $1 and data_original = $2",
      [tarefaId, dataOriginal],
    );

    return rows[0] ? (rows[0].categoria_id === null ? null : Number(rows[0].categoria_id)) : undefined;
  }

  /** Fase 22: o id da alteracao mais nova do usuario (o diario do desfazer). */
  async function ultimaAlteracao(dono: number): Promise<number | null> {
    const { rows } = await exigirPool().query<{ id: string | null }>(
      "select max(id) as id from alteracao where usuario_id = $1",
      [dono],
    );

    return rows[0]?.id == null ? null : Number(rows[0].id);
  }

  /** Fase 22: uma categoria nova do usuario, pela API das categorias. */
  async function novaCategoria(dono: number, nome: string, paiId?: number): Promise<number> {
    const gestor = new GestorCategoria(
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorCategoria(),
      { agora: () => new Date(agoraDoTeste) },
    );

    return (await gestor.criar(dono, paiId === undefined ? { nome, cor: "cinza" } : { nome, paiId })).id;
  }

  /** Fase 22: arquiva a categoria (e as subcategorias ativas dela). */
  async function arquivarCategoria(dono: number, id: number): Promise<void> {
    const gestor = new GestorCategoria(
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorCategoria(),
      { agora: () => new Date(agoraDoTeste) },
    );
    await gestor.editar(dono, { id: String(id) }, { arquivada: true });
  }

  /** Fase 22: `[dataOriginal, data, categoriaId]` de cada ocorrencia da tarefa, na ordem da lista. */
  function categorias(
    ocorrencias: Ocorrencia[],
    id: number,
  ): (string | number | null)[][] {
    return daTarefa(ocorrencias, id).map((o) => [o.dataOriginal, o.data, o.categoriaId]);
  }

  async function esperarRegraNegocio(
    promessa: Promise<unknown>,
    mensagem: string,
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );

    expect(erro).toBeInstanceOf(RegraNegocioException);
    expect((erro as RegraNegocioException).status).toBe(409);
    expect((erro as RegraNegocioException).message).toBe(mensagem);
  }

  async function esperarNaoEncontrada(
    promessa: Promise<unknown>,
    mensagem: string,
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );

    expect(erro).toBeInstanceOf(NaoEncontradoException);
    expect((erro as NaoEncontradoException).message).toBe(mensagem);
  }

  async function esperarEntradaInvalida(
    promessa: Promise<unknown>,
    trecho?: string,
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );

    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    expect((erro as EntradaInvalidaException).status).toBe(422);
    if (trecho !== undefined) {
      expect((erro as EntradaInvalidaException).mensagens.join(" ")).toContain(
        trecho,
      );
    }
  }

  const entradasInvalidasDeCriacao: [string, Record<string, unknown>][] = [
    ["data inexistente (2026-02-30)", { data: "2026-02-30" }],
    ["data fora do formato", { data: "30/10/2026" }],
    ["data ausente", { data: undefined }],
    ["hora 24:00", { hora: "24:00" }],
    ["hora sem zero a esquerda", { hora: "9:30" }],
    ["peso 0", { peso: 0 }],
    ["peso negativo", { peso: -1 }],
    ["peso com mais de 3 casas decimais", { peso: 1.2345 }],
    ["peso em texto", { peso: "5" }],
    ["titulo so com espacos", { titulo: "   " }],
    ["titulo ausente", { titulo: undefined }],
    ["titulo com 201 caracteres", { titulo: "x".repeat(201) }],
    ["descricao com 8001 caracteres", { descricao: "x".repeat(8001) }],
  ];

  describe("criar", () => {
    it("cria com os padroes, tira os espacos do titulo e carimba pelo relogio", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "  Comprar pao  ",
        data: dataDeTeste,
      });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa).toBeInstanceOf(TarefaDto);
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          id: expect.any(Number) as number,
          titulo: "Comprar pao",
          descricao: "",
          data: dataDeTeste,
          hora: null,
          peso: 5,
          concluida: false,
          concluidaEm: null,
          repeticao: null,
        }),
      );
      expect(resultado.tarefa.id).toBeGreaterThan(idTarefaDoOutroUsuario);

      const { rows } = await exigirPool().query<{
        usuario_id: string;
        criado_em: Date;
        atualizado_em: Date;
        regra: string | null;
      }>(
        "select usuario_id, criado_em, atualizado_em, regra from tarefa where id = $1",
        [resultado.tarefa.id],
      );
      expect(rows[0]?.usuario_id).toBe("1");
      expect(rows[0]?.criado_em.toISOString()).toBe(agoraDoTeste);
      expect(rows[0]?.atualizado_em.toISOString()).toBe(agoraDoTeste);
      expect(rows[0]?.regra).toBeNull();
    });

    it("aceita peso decimal e peso acima de 10 sem limite superior", async () => {
      const decimal = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Peso decimal",
        data: dataDeTeste,
        peso: 2.35,
      });
      expect(decimal.tarefa.peso).toBe(2.35);

      const alto = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Peso mil",
        data: dataDeTeste,
        peso: 1000.5,
      });
      expect(alto.tarefa.peso).toBe(1000.5);

      const encontrada = await criarGestor().buscarPorId(usuario, { id: String(decimal.tarefa.id) });
      expect(encontrada.peso).toBe(2.35);
    });

    it("guarda hora, descricao e peso informados", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Dentista",
        descricao: "Levar o exame",
        data: dataDeTeste,
        hora: "09:30",
        peso: 10,
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          descricao: "Levar o exame",
          hora: "09:30",
          peso: 10,
        }),
      );
    });

    it("aceita as bordas: titulo de 200, descricao de 8000, peso 1, hora 23:59", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "x".repeat(200),
        descricao: "y".repeat(8000),
        data: dataDeTeste,
        hora: "23:59",
        peso: 1,
      });

      expect(resultado.tarefa.titulo).toHaveLength(200);
      expect(resultado.tarefa.descricao).toHaveLength(8000);
      expect(resultado.tarefa.peso).toBe(1);
    });

    it.each(entradasInvalidasDeCriacao)(
      "responde 422 para %s",
      async (_nome, alteracao) => {
        const corpo = {
          categoriaId: categoriaDe(usuario),
          titulo: "Valida",
          data: dataDeTeste,
          ...alteracao,
        };

        await esperarEntradaInvalida(criarGestor().criar(usuario, corpo));
      },
    );

    it("responde 422 quando o corpo nao e um objeto", async () => {
      await esperarEntradaInvalida(criarGestor().criar(usuario, "texto"));
    });

    // Na fase 02 este caso respondia "repetição ainda não suportada"; a fase 04
    // passou a aceitar a repeticao, e a incompleta responde pelo campo que falta.
    it("responde 422 apontando o campo quando a repeticao vem incompleta", async () => {
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoriaDe(usuario),
          titulo: "Repetida",
          data: dataDeTeste,
          repeticao: { frequencia: "diaria" },
        }),
        "repeticao.intervalo:",
      );
    });

    it("cria uma serie com o inicio normalizado e a regra gravada em RRULE", async () => {
      // Ter 16/03/2027 com "seg e qua": a primeira ocorrencia e qua 17/03.
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Ingles",
        data: "2027-03-16",
        hora: "19:00",
        peso: 6,
        repeticao: {
          frequencia: "semanal",
          intervalo: 1,
          diasSemana: [3, 1],
          termino: { tipo: "nunca" },
        },
      });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          titulo: "Ingles",
          data: "2027-03-17",
          hora: "19:00",
          peso: 6,
          concluida: false,
          concluidaEm: null,
          repeticao: {
            frequencia: "semanal",
            intervalo: 1,
            diasSemana: [1, 3],
            termino: { tipo: "nunca" },
          },
        }),
      );
      expect(await regraGravada(resultado.tarefa.id)).toBe(
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE;WKST=SU",
      );
    });

    it("escreve a RRULE mensal a partir do inicio normalizado", async () => {
      // Ultima terca a partir de ter 16/03/2027: 30/03.
      const ordinal = await criarSerie(
        {
          frequencia: "mensal",
          intervalo: 1,
          mensal: { tipo: "diaDaSemana", ordinal: -1 },
          termino: { tipo: "apos", ocorrencias: 3 },
        },
        "2027-03-16",
      );
      const noDia = await criarSerie(
        {
          frequencia: "mensal",
          intervalo: 2,
          mensal: { tipo: "diaDoMes" },
          termino: { tipo: "em", data: "2027-12-31" },
        },
        "2027-03-31",
      );

      expect(ordinal.data).toBe("2027-03-30");
      expect(await regraGravada(ordinal.id)).toBe(
        "FREQ=MONTHLY;INTERVAL=1;BYDAY=-1TU;COUNT=3;WKST=SU",
      );
      expect(noDia.data).toBe("2027-03-31");
      expect(await regraGravada(noDia.id)).toBe(
        "FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=31;UNTIL=20271231;WKST=SU",
      );
    });

    it("cria uma avulsa quando a repeticao e nula", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Sem repeticao",
        data: dataDeTeste,
        repeticao: null,
      });

      expect(resultado.tarefa.repeticao).toBeNull();
      expect(await regraGravada(resultado.tarefa.id)).toBeNull();
    });

    it("aceita o termino na propria primeira ocorrencia (uma ocorrencia so)", async () => {
      const tarefa = await criarSerie(
        {
          frequencia: "semanal",
          intervalo: 1,
          diasSemana: [1, 3],
          termino: { tipo: "em", data: "2027-03-17" },
        },
        "2027-03-16",
      );

      expect(tarefa.data).toBe("2027-03-17");
      expect(await regraGravada(tarefa.id)).toBe(
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE;UNTIL=20270317;WKST=SU",
      );
    });

    it("responde 422 quando a serie fica sem ocorrencia depois de normalizar o inicio", async () => {
      // Seg e qua ate 06/10, salva na ter 06/10: o inicio vai a 07/10.
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoriaDe(usuario),
          titulo: "Sem ocorrencia",
          data: "2026-10-06",
          repeticao: {
            frequencia: "semanal",
            intervalo: 1,
            diasSemana: [1, 3],
            termino: { tipo: "em", data: "2026-10-06" },
          },
        }),
        "repeticao: a repeticao termina antes da primeira ocorrencia",
      );

      const outubro = await listar("2026-10-01", "2026-10-31");
      expect(outubro.map((o) => o.titulo)).not.toContain("Sem ocorrencia");
    });

    it("responde 422 quando a primeira ocorrencia passaria de 9999-12-31", async () => {
      // Sex 31/12/9999 com "toda segunda": a primeira seria em 10000.
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoriaDe(usuario),
          titulo: "Fim do calendario",
          data: "9999-12-31",
          repeticao: {
            frequencia: "semanal",
            intervalo: 1,
            diasSemana: [1],
            termino: { tipo: "nunca" },
          },
        }),
        "repeticao: a repeticao termina antes da primeira ocorrencia",
      );
    });

    it.each([
      ["frequencia desconhecida", { ...diariaSemFim, frequencia: "horaria" }],
      ["intervalo 0", { ...diariaSemFim, intervalo: 0 }],
      ["intervalo 100", { ...diariaSemFim, intervalo: 100 }],
      ["semanal sem dias", { frequencia: "semanal", intervalo: 1, diasSemana: [], termino: { tipo: "nunca" } }],
      ["diasSemana numa diaria", { ...diariaSemFim, diasSemana: [1] }],
      ["mensal sem o tipo", { frequencia: "mensal", intervalo: 1, termino: { tipo: "nunca" } }],
      ["termino ausente", { frequencia: "diaria", intervalo: 1 }],
      ["apos 0 ocorrencias", diariaVezes(0)],
      ["apos 1000 ocorrencias", diariaVezes(1000)],
      ["termino em data inexistente", { ...diariaSemFim, termino: { tipo: "em", data: "2027-02-30" } }],
      ["repeticao em texto", "FREQ=DAILY;INTERVAL=1;WKST=SU"],
    ])("responde 422 para a repeticao com %s", async (_nome, repeticao) => {
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoriaDe(usuario),
          titulo: "Repeticao invalida",
          data: dataDeTeste,
          repeticao,
        }),
        "repeticao",
      );
    });

    // --- termino (fase 21) ---

    it("com hora e sem horaFim, o termino e a hora mais DURACAO_PADRAO_MINUTOS", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Termino padrao",
        data: dataDeTeste,
        hora: "09:30",
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ hora: "09:30", horaFim: "10:30" }),
      );
      expect(await horarioGravado(resultado.tarefa.id)).toEqual(["09:30", "10:30"]);
    });

    it("o termino padrao da a volta na meia-noite: 23:30 termina 00:30", async () => {
      const resultado = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Tarde da noite",
        data: dataDeTeste,
        hora: "23:30",
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ hora: "23:30", horaFim: "00:30" }),
      );
    });

    it("grava o termino informado, inclusive o do dia seguinte (23:00 - 07:00)", async () => {
      const tarde = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Tarde",
        data: dataDeTeste,
        hora: "14:00",
        horaFim: "16:30",
      });
      const noite = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Noite de sono",
        data: dataDeTeste,
        hora: "23:00",
        horaFim: "07:00",
      });

      expect(tarde.tarefa).toEqual(expect.objectContaining({ hora: "14:00", horaFim: "16:30" }));
      expect(noite.tarefa).toEqual(expect.objectContaining({ hora: "23:00", horaFim: "07:00" }));
      expect(await horarioGravado(noite.tarefa.id)).toEqual(["23:00", "07:00"]);
    });

    it("sem hora, o termino e nulo, mesmo com os dois nulos no corpo", async () => {
      const semHora = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Dia inteiro",
        data: dataDeTeste,
      });
      const comNulos = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Dia inteiro explicito",
        data: dataDeTeste,
        hora: null,
        horaFim: null,
      });

      expect(semHora.tarefa).toEqual(expect.objectContaining({ hora: null, horaFim: null }));
      expect(comNulos.tarefa).toEqual(expect.objectContaining({ hora: null, horaFim: null }));
    });

    it("a serie leva o termino a todas as ocorrencias", async () => {
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Plantao",
        data: "2027-04-12",
        hora: "22:00",
        horaFim: "01:00",
        repeticao: diariaVezes(2),
      });

      expect(tarefa).toEqual(expect.objectContaining({ hora: "22:00", horaFim: "01:00" }));
      expect(
        daTarefa(await listar("2027-04-12", "2027-04-13"), tarefa.id).map((o) => [
          o.dataOriginal,
          o.hora,
          o.horaFim,
        ]),
      ).toEqual([
        ["2027-04-12", "22:00", "01:00"],
        ["2027-04-13", "22:00", "01:00"],
      ]);
    });

    it.each<[string, Record<string, unknown>, string]>([
      ["horaFim sem hora", { horaFim: "10:00" }, "horaFim: horaFim so existe com hora"],
      ["horaFim com a hora nula", { hora: null, horaFim: "10:00" }, "horaFim: horaFim so existe com hora"],
      ["horaFim igual a hora", { hora: "09:00", horaFim: "09:00" }, "horaFim: horaFim deve ser diferente de hora"],
      ["horaFim nulo com hora", { hora: "09:00", horaFim: null }, "horaFim: horaFim e obrigatorio quando ha hora"],
      ["horaFim 24:00", { hora: "09:00", horaFim: "24:00" }, "horaFim: horaFim deve estar no formato HH:mm"],
      ["horaFim sem zero a esquerda", { hora: "09:00", horaFim: "9:30" }, "horaFim: horaFim deve estar no formato HH:mm"],
      ["horaFim em numero", { hora: "09:00", horaFim: 930 }, "horaFim: horaFim deve ser um texto no formato HH:mm"],
    ])("responde 422 para %s, sem criar nada", async (_nome, horario, mensagem) => {
      const antes = await totalDeTarefas();

      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoriaDe(usuario),
          titulo: "Termino invalido",
          data: dataDeTeste,
          ...horario,
        }),
        mensagem,
      );
      expect(await totalDeTarefas()).toBe(antes);
    });

    // Fase 22: a categoria da tarefa (obrigatoria desde a fase 27).
    it("guarda a categoria e a devolve na resposta, no buscarPorId e em cada ocorrencia", async () => {
      const sono = categoriaDe(usuario, "Sono");
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: sono,
        titulo: "Dormir cedo",
        data: "2027-03-22",
        repeticao: diariaVezes(2),
      });

      expect(tarefa.categoriaId).toBe(sono);
      expect(await categoriaGravada(tarefa.id)).toBe(sono);
      expect(await criarGestor().buscarPorId(usuario, { id: String(tarefa.id) })).toEqual(
        expect.objectContaining({ categoriaId: sono }),
      );
      expect(categorias(await listar("2027-03-22", "2027-03-23"), tarefa.id)).toEqual([
        ["2027-03-22", "2027-03-22", sono],
        ["2027-03-23", "2027-03-23", sono],
      ]);
    });

    // Fase 27: a categoria e obrigatoria (era opcional na fase 22).
    it.each([
      ["ausente", {}, "categoriaId: categoriaId e obrigatorio"],
      ["nula", { categoriaId: null }, "categoriaId: categoriaId deve ser o id de uma categoria"],
    ])("responde 422 para a categoria %s, sem criar nada", async (_nome, categoria, mensagem) => {
      const antes = await totalDeTarefas();
      const diario = await ultimaAlteracao(usuario);

      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          ...categoria,
          titulo: "Sem categoria",
          data: dataDeTeste,
          repeticao: diariaVezes(2),
        }),
        mensagem,
      );
      expect(await totalDeTarefas()).toBe(antes);
      expect(await ultimaAlteracao(usuario)).toBe(diario);
    });

    it.each([
      ["inexistente", (): number => idCategoriaInexistente],
      ["de outro usuario", (): number => categoriaDe(outroUsuario, "Sono")],
    ])("responde 422 para a categoria %s, sem criar nada", async (_nome, categoria) => {
      const antes = await totalDeTarefas();
      const diario = await ultimaAlteracao(usuario);

      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          categoriaId: categoria(),
          titulo: "Categoria invalida",
          data: dataDeTeste,
        }),
        "categoriaId: categoria nao encontrada",
      );
      expect(await totalDeTarefas()).toBe(antes);
      expect(await ultimaAlteracao(usuario)).toBe(diario);
    });

    it.each([
      ["em texto", "5", "categoriaId: categoriaId deve ser um numero"],
      ["fracionaria", 1.5, "categoriaId: categoriaId deve ser um numero inteiro"],
      ["zero", 0, "categoriaId: categoriaId deve ser maior que zero"],
    ])("responde 422 para a categoria %s", async (_nome, categoriaId, mensagem) => {
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, { categoriaId, titulo: "Formato", data: dataDeTeste }),
        mensagem,
      );
    });

    it("responde 409 para a categoria arquivada e para a subcategoria dela, sem criar nada", async () => {
      const lazer = await novaCategoria(usuario, "Arquivada ao criar");
      const cinema = await novaCategoria(usuario, "Sub arquivada ao criar", lazer);
      await arquivarCategoria(usuario, lazer);
      const antes = await totalDeTarefas();
      const diario = await ultimaAlteracao(usuario);

      await esperarRegraNegocio(
        criarGestor().criar(usuario, { categoriaId: lazer, titulo: "Na arquivada", data: dataDeTeste }),
        'A categoria "Arquivada ao criar" está arquivada.',
      );
      await esperarRegraNegocio(
        criarGestor().criar(usuario, {
          categoriaId: cinema,
          titulo: "Na subcategoria",
          data: dataDeTeste,
          repeticao: diariaVezes(2),
        }),
        'A categoria "Sub arquivada ao criar" está arquivada.',
      );
      expect(await totalDeTarefas()).toBe(antes);
      expect(await ultimaAlteracao(usuario)).toBe(diario);
    });
  });

  describe("buscarPorId", () => {
    it("devolve a tarefa do usuario", async () => {
      const tarefa = await criarGestor().buscarPorId(usuario, {
        id: String(idTarefaD),
      });

      expect(tarefa).toBeInstanceOf(TarefaDto);
      expect(tarefa).toEqual(
        expect.objectContaining({
          id: 4,
          titulo: "D",
          descricao: "ter 06, pendente",
          data: "2026-10-06",
          hora: "14:00",
          peso: 2,
          concluida: false,
          concluidaEm: null,
          repeticao: null,
        }),
      );
    });

    it("devolve concluida e o instante da conclusao de uma tarefa concluida", async () => {
      const tarefa = await criarGestor().buscarPorId(usuario, { id: "3" });

      expect(tarefa.concluida).toBe(true);
      expect(tarefa.concluidaEm).toBe("2026-10-06T12:00:00.000Z");
    });

    it("responde 404 para tarefa inexistente", async () => {
      await expect(
        criarGestor().buscarPorId(usuario, { id: String(idInexistente) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
    });

    it("responde 404 para tarefa de outro usuario, como se nao existisse", async () => {
      const promessa = criarGestor().buscarPorId(usuario, {
        id: String(idTarefaDoOutroUsuario),
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Tarefa nao encontrada");
    });

    it.each(["abc", "0", "-1", "1.5"])(
      "responde 422 para o id %s",
      async (id) => {
        await esperarEntradaInvalida(criarGestor().buscarPorId(usuario, { id }));
      },
    );

    it("devolve a serie com a repeticao estruturada", async () => {
      const tarefa = await criarGestor().buscarPorId(usuario, {
        id: String(idAgua),
      });

      expect(tarefa).toBeInstanceOf(TarefaDto);
      expect(JSON.parse(JSON.stringify(tarefa))).toEqual({
        id: idAgua,
        titulo: "Água nas plantas",
        descricao: "",
        data: "2026-10-12",
        hora: "08:00",
        horaFim: "08:30",
        duracaoMinutos: null,
        peso: 2,
        categoriaId: categoriaDe(usuario, "Saúde"),
        concluida: false,
        concluidaEm: null,
        naoFeita: false,
        minutosRealizados: null,
        repeticao: {
          frequencia: "semanal",
          intervalo: 1,
          diasSemana: [1, 3, 5],
          termino: { tipo: "em", data: "2026-10-30" },
        },
        itemBacklogId: null,
        origemBacklog: null,
      });
    });

    it("devolve a diaria por contagem e a mensal ordinal da massa", async () => {
      const caminhada = await criarGestor().buscarPorId(usuario, {
        id: String(idCaminhada),
      });
      const financas = await criarGestor().buscarPorId(usuario, {
        id: String(idFinancas),
      });

      expect(caminhada.repeticao).toEqual({
        frequencia: "diaria",
        intervalo: 1,
        termino: { tipo: "apos", ocorrencias: 4 },
      });
      expect(financas.repeticao).toEqual({
        frequencia: "mensal",
        intervalo: 1,
        mensal: { tipo: "diaDaSemana", ordinal: -1 },
        termino: { tipo: "apos", ocorrencias: 2 },
      });
    });

    it("responde 404 para a serie de outro usuario", async () => {
      const serieDoOutro = await criarSerie(diariaSemFim, "2027-04-01", outroUsuario);

      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, { id: String(serieDoOutro.id) }),
        "Tarefa nao encontrada",
      );
    });
  });

  describe("editar", () => {
    it("altera so os campos enviados", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor(agoraDepois).editar(
        usuario,
        { id: String(id) },
        { peso: 8 },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          id,
          titulo: "Tarefa de teste",
          data: dataDeTeste,
          hora: null,
          peso: 8,
        }),
      );

      const { rows } = await exigirPool().query<{ atualizado_em: Date }>(
        "select atualizado_em from tarefa where id = $1",
        [id],
      );
      expect(rows[0]?.atualizado_em.toISOString()).toBe(agoraDepois);
    });

    it("altera todos os campos de uma vez, tirando os espacos do titulo", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(id) },
        {
          titulo: "  Novo titulo ",
          descricao: "Nova descricao",
          data: "2027-04-01",
          hora: "07:45",
          peso: 3,
        },
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          titulo: "Novo titulo",
          descricao: "Nova descricao",
          data: "2027-04-01",
          hora: "07:45",
          peso: 3,
        }),
      );
    });

    it("tira a hora com hora nula (a tarefa vira de dia inteiro)", async () => {
      const criada = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Com hora",
        data: dataDeTeste,
        hora: "10:00",
      });

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(criada.tarefa.id) },
        { hora: null },
      );

      expect(resultado.tarefa.hora).toBeNull();
    });

    it("com corpo vazio devolve a tarefa como esta", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(id) },
        {},
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ id, titulo: "Tarefa de teste", peso: 5 }),
      );
    });

    it("preserva a conclusao ao editar", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const resultado = await criarGestor(agoraDepois).editar(
        usuario,
        { id: String(id) },
        { titulo: "Editada concluida" },
      );

      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("responde 404 para tarefa inexistente e para a de outro usuario, sem alterar", async () => {
      await expect(
        criarGestor().editar(
          usuario,
          { id: String(idInexistente) },
          { peso: 1 },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().editar(
          usuario,
          { id: String(idTarefaDoOutroUsuario) },
          { peso: 1 },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ peso: number }>(
        "select peso from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.peso).toBe(5);
    });

    it.each([
      ["peso 0", { peso: 0 }],
      ["peso negativo", { peso: -2 }],
      ["peso com mais de 3 casas decimais", { peso: 0.0001 }],
      ["titulo so com espacos", { titulo: "  " }],
      ["titulo nulo", { titulo: null }],
      ["data inexistente", { data: "2026-02-30" }],
      ["hora 24:00", { hora: "24:00" }],
      ["descricao nula", { descricao: null }],
    ])("responde 422 para %s", async (_nome, corpo) => {
      await esperarEntradaInvalida(
        criarGestor().editar(usuario, { id: String(idTarefaD) }, corpo),
      );
    });

    it("aceita repeticao nula numa avulsa: edita como avulsa (fase 05; antes, 422)", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(id) },
        { repeticao: null, peso: 7 },
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ id, data: dataDeTeste, peso: 7, repeticao: null }),
      );
      expect(await regraGravada(id)).toBeNull();
    });

    it("responde 422 apontando o campo quando a repeticao vem incompleta, sem alterar", async () => {
      await esperarEntradaInvalida(
        criarGestor().editar(
          usuario,
          { id: String(idTarefaD) },
          { repeticao: { frequencia: "diaria" } },
        ),
        "repeticao.intervalo:",
      );

      expect(await regraGravada(idTarefaD)).toBeNull();
    });

    it("responde 422 ao editar uma repetida sem escopo e dataOriginal, sem alterar", async () => {
      const serie = await criarSerie(diariaVezes(3), "2027-04-05");

      const erro: unknown = await criarGestor()
        .editar(usuario, { id: String(serie.id) }, { data: "2027-04-20", peso: 9 })
        .then(
          () => undefined,
          (e: unknown) => e,
        );

      expect(erro).toBeInstanceOf(EntradaInvalidaException);
      expect((erro as EntradaInvalidaException).mensagens).toEqual([
        "escopo: escopo e obrigatorio na tarefa repetida",
        "dataOriginal: dataOriginal e obrigatoria na tarefa repetida",
      ]);
      const lida = await criarGestor().buscarPorId(usuario, {
        id: String(serie.id),
      });
      expect(lida).toEqual(
        expect.objectContaining({ data: "2027-04-05", peso: 4 }),
      );
    });

    it.each([
      ["com escopo", { escopo: "todas" }, "escopo: escopo nao se aplica a tarefa avulsa"],
      ["com dataOriginal", { dataOriginal: "2026-10-06" }, "dataOriginal: dataOriginal nao se aplica a tarefa avulsa"],
    ])("responde 422 na avulsa %s, sem alterar", async (_nome, corpo, trecho) => {
      await esperarEntradaInvalida(
        criarGestor().editar(usuario, { id: String(idTarefaD) }, { ...corpo, peso: 9 }),
        trecho,
      );

      const lida = await criarGestor().buscarPorId(usuario, { id: String(idTarefaD) });
      expect(lida.peso).toBe(2);
    });

    it.each([
      ["com escopo invalido", { escopo: "algumas", dataOriginal: "2026-10-14" }, "escopo: escopo deve ser esta, seguintes ou todas"],
      ["com dataOriginal fora do formato", { escopo: "esta", dataOriginal: "14/10/2026" }, "dataOriginal: dataOriginal deve ser uma data valida"],
    ])("responde 422 na repetida %s, sem alterar", async (_nome, corpo, trecho) => {
      await esperarEntradaInvalida(
        criarGestor().editar(usuario, { id: String(idAgua) }, { ...corpo, titulo: "Nao muda" }),
        trecho,
      );

      const lida = await criarGestor().buscarPorId(usuario, { id: String(idAgua) });
      expect(lida.titulo).toBe("Água nas plantas");
    });

    it.each([
      ["esta", "2026-10-13"],
      ["seguintes", "2026-10-13"],
      ["todas", "2026-10-13"],
      ["esta", "2026-11-02"],
    ])(
      "responde 404 com %s para a dataOriginal %s, que nao e ocorrencia da serie",
      async (escopo, dataOriginal) => {
        await esperarNaoEncontrada(
          criarGestor().editar(
            usuario,
            { id: String(idAgua) },
            { escopo, dataOriginal, titulo: "Nao muda" },
          ),
          ocorrenciaNaoEncontrada,
        );
      },
    );

    it.each(["esta", "seguintes", "todas"])(
      "responde 404 com %s para a ocorrencia excluida",
      async (escopo) => {
        await esperarNaoEncontrada(
          criarGestor().editar(
            usuario,
            { id: String(idCaminhada) },
            { escopo, dataOriginal: "2026-10-01", titulo: "Nao muda" },
          ),
          ocorrenciaNaoEncontrada,
        );
      },
    );

    it("responde 404 para a serie de outro usuario, sem alterar", async () => {
      const serieDoOutro = await criarSerie(diariaSemFim, "2028-01-03", outroUsuario);

      await esperarNaoEncontrada(
        criarGestor().editar(
          usuario,
          { id: String(serieDoOutro.id) },
          { escopo: "todas", dataOriginal: "2028-01-03", titulo: "Invasor" },
        ),
        "Tarefa nao encontrada",
      );
      const lida = await criarGestor().buscarPorId(outroUsuario, {
        id: String(serieDoOutro.id),
      });
      expect(lida.titulo).toBe("Serie de teste");
    });

    // --- esta ---

    it("esta: edita so a ocorrencia, com os campos da serie mais as mudancas", async () => {
      const serie = await criarSerie(diariaVezes(4), "2028-01-10");

      const resultado = await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2028-01-11",
        titulo: "So esta",
      });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.tarefa).toEqual(serie);
      expect(resumo(await listar("2028-01-10", "2028-01-13"), serie.id)).toEqual([
        ["2028-01-10", "2028-01-10", "Serie de teste", "09:00", 4, false],
        ["2028-01-11", "2028-01-11", "So esta", "09:00", 4, false],
        ["2028-01-12", "2028-01-12", "Serie de teste", "09:00", 4, false],
        ["2028-01-13", "2028-01-13", "Serie de teste", "09:00", 4, false],
      ]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        {
          data_original: "2028-01-11",
          excluida: false,
          concluida_em: null,
          editada: true,
        },
      ]);
    });

    it("esta: move a ocorrencia para outro dia e para dia inteiro, preservando a conclusao", async () => {
      const serie = await criarSerie(diariaVezes(4), "2028-01-17");
      await concluirOcorrencias(serie.id, "2028-01-18");

      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2028-01-18",
        data: "2028-01-21",
        hora: null,
      });

      expect(resumo(await listar("2028-01-17", "2028-01-23"), serie.id)).toEqual([
        ["2028-01-17", "2028-01-17", "Serie de teste", "09:00", 4, false],
        ["2028-01-19", "2028-01-19", "Serie de teste", "09:00", 4, false],
        ["2028-01-20", "2028-01-20", "Serie de teste", "09:00", 4, false],
        ["2028-01-18", "2028-01-21", "Serie de teste", null, 4, true],
      ]);
    });

    it("esta: editar de novo a mesma ocorrencia parte da edicao anterior", async () => {
      const serie = await criarSerie(diariaVezes(3), "2028-01-24");
      const pedido = { escopo: "esta", dataOriginal: "2028-01-25" };
      await editarSerie(serie.id, { ...pedido, titulo: "Primeira edicao", data: "2028-01-27" });

      await editarSerie(serie.id, { ...pedido, peso: 2 });

      expect(resumo(await listar("2028-01-24", "2028-01-31"), serie.id)).toEqual([
        ["2028-01-24", "2028-01-24", "Serie de teste", "09:00", 4, false],
        ["2028-01-26", "2028-01-26", "Serie de teste", "09:00", 4, false],
        ["2028-01-25", "2028-01-27", "Primeira edicao", "09:00", 2, false],
      ]);
    });

    it("esta: responde 422 ao mudar ou tirar a repeticao, e aceita a mesma repeticao", async () => {
      const serie = await criarSerie(diariaVezes(3), "2028-01-31");
      const pedido = { escopo: "esta", dataOriginal: "2028-02-01", titulo: "Mudou" };

      for (const repeticao of [null, diariaSemFim, diariaVezes(4)]) {
        await esperarEntradaInvalida(
          editarSerie(serie.id, { ...pedido, repeticao }),
          "repeticao: a repeticao nao muda com o escopo esta",
        );
      }
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);

      await editarSerie(serie.id, { ...pedido, repeticao: diariaVezes(3) });

      expect(resumo(await listar("2028-02-01", "2028-02-01"), serie.id)).toEqual([
        ["2028-02-01", "2028-02-01", "Mudou", "09:00", 4, false],
      ]);
    });

    it("esta: aceita a mesma repeticao com a data mudada, e so a ocorrencia anda (fase 18)", async () => {
      const serie = await criarSerie(diariaVezes(3), "2028-02-07");

      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2028-02-08",
        data: "2028-02-11",
        repeticao: diariaVezes(3),
      });

      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;COUNT=3;WKST=SU");
      expect(resumo(await listar("2028-02-07", "2028-02-11"), serie.id)).toEqual([
        ["2028-02-07", "2028-02-07", "Serie de teste", "09:00", 4, false],
        ["2028-02-09", "2028-02-09", "Serie de teste", "09:00", 4, false],
        ["2028-02-08", "2028-02-11", "Serie de teste", "09:00", 4, false],
      ]);
    });

    // --- seguintes ---

    it("seguintes: editar o titulo a partir de 20/09 numa diaria com conclusoes em 20, 21 e 25/09 leva as tres para a serie nova", async () => {
      const serie = await criarSerie(diariaSemFim, "2028-09-15");
      await concluirOcorrencias(serie.id, "2028-09-18", "2028-09-20", "2028-09-21", "2028-09-25");

      const resultado = await editarSerie(
        serie.id,
        { escopo: "seguintes", dataOriginal: "2028-09-20", titulo: "Titulo novo" },
        agoraDepois,
      );

      const nova = resultado.tarefa;
      expect(nova.id).not.toBe(serie.id);
      expect(nova).toEqual(
        expect.objectContaining({
          titulo: "Titulo novo",
          data: "2028-09-20",
          hora: "09:00",
          peso: 4,
          repeticao: diariaSemFim,
        }),
      );
      const original = await criarGestor().buscarPorId(usuario, { id: String(serie.id) });
      expect(original.repeticao).toEqual({
        ...diariaSemFim,
        termino: { tipo: "em", data: "2028-09-19" },
      });
      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;UNTIL=20280919;WKST=SU");
      expect(await regraGravada(nova.id)).toBe("FREQ=DAILY;INTERVAL=1;WKST=SU");

      const setembro = await listar("2028-09-15", "2028-09-30");
      expect(concluidas(setembro, serie.id)).toEqual(["2028-09-18"]);
      expect(daTarefa(setembro, serie.id).map((o) => o.dataOriginal)).toEqual([
        "2028-09-15", "2028-09-16", "2028-09-17", "2028-09-18", "2028-09-19",
      ]);
      expect(concluidas(setembro, nova.id)).toEqual(["2028-09-20", "2028-09-21", "2028-09-25"]);
      expect(daTarefa(setembro, nova.id)).toHaveLength(11);
      expect(daTarefa(setembro, nova.id).every((o) => o.titulo === "Titulo novo")).toBe(true);
      // A conclusao migra com o instante original.
      expect((await linhasDeOcorrencia(nova.id)).map((l) => [l.data_original, l.concluida_em?.toISOString()])).toEqual([
        ["2028-09-20", agoraDoTeste],
        ["2028-09-21", agoraDoTeste],
        ["2028-09-25", agoraDoTeste],
      ]);
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual(["2028-09-18"]);
    });

    it("seguintes: mover +1 dia leva as conclusoes e exclusoes +1, e a hora nova vale para a serie nova", async () => {
      const serie = await criarSerie(diariaSemFim, "2028-10-02");
      await concluirOcorrencias(serie.id, "2028-10-05", "2028-10-06", "2028-10-09");
      await excluirOcorrencias(serie.id, "2028-10-07");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2028-10-05",
        data: "2028-10-06",
        hora: "10:30",
      });

      const nova = resultado.tarefa;
      expect(nova).toEqual(expect.objectContaining({ data: "2028-10-06", hora: "10:30" }));
      const semana = await listar("2028-10-02", "2028-10-12");
      expect(daTarefa(semana, serie.id).map((o) => o.dataOriginal)).toEqual([
        "2028-10-02", "2028-10-03", "2028-10-04",
      ]);
      expect(daTarefa(semana, nova.id).map((o) => [o.dataOriginal, o.hora, o.concluida])).toEqual([
        ["2028-10-06", "10:30", true],
        ["2028-10-07", "10:30", true],
        ["2028-10-09", "10:30", false],
        ["2028-10-10", "10:30", true],
        ["2028-10-11", "10:30", false],
        ["2028-10-12", "10:30", false],
      ]);
      expect(await linhasDeOcorrencia(nova.id)).toEqual([
        { data_original: "2028-10-06", excluida: false, concluida_em: new Date(agoraDoTeste), editada: false },
        { data_original: "2028-10-07", excluida: false, concluida_em: new Date(agoraDoTeste), editada: false },
        { data_original: "2028-10-08", excluida: true, concluida_em: null, editada: false },
        { data_original: "2028-10-10", excluida: false, concluida_em: new Date(agoraDoTeste), editada: false },
      ]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("seguintes numa COUNT=10 a partir da 4a deixa 3 na original e 7 na nova", async () => {
      const serie = await criarSerie(diariaVezes(10), "2028-11-01");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2028-11-04",
        peso: 9,
      });

      const nova = resultado.tarefa;
      expect(nova.repeticao).toEqual(diariaVezes(7));
      expect(await regraGravada(nova.id)).toBe("FREQ=DAILY;INTERVAL=1;COUNT=7;WKST=SU");
      const novembro = await listar("2028-11-01", "2028-11-30");
      expect(daTarefa(novembro, serie.id).map((o) => [o.dataOriginal, o.peso])).toEqual([
        ["2028-11-01", 4], ["2028-11-02", 4], ["2028-11-03", 4],
      ]);
      expect(daTarefa(novembro, nova.id).map((o) => [o.dataOriginal, o.peso])).toEqual([
        ["2028-11-04", 9], ["2028-11-05", 9], ["2028-11-06", 9], ["2028-11-07", 9],
        ["2028-11-08", 9], ["2028-11-09", 9], ["2028-11-10", 9],
      ]);
    });

    it("seguintes com a mesma repeticao no corpo e a data mudada vale como veio: a nova recomeca a contagem", async () => {
      // Fase 18: com a data mudada, a repeticao igual a da serie vale como
      // veio, ancorada na data nova. Antes, contava como nao enviada, e a nova
      // ficava com as 7 que faltavam (diariaVezes(7)).
      const serie = await criarSerie(diariaVezes(10), "2028-11-13");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2028-11-16",
        repeticao: diariaVezes(10),
        data: "2028-11-17",
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ data: "2028-11-17", repeticao: diariaVezes(10) }),
      );
    });

    it("seguintes com a mesma repeticao no corpo, sem mudar a data, e o mesmo que sem ela: a nova conta so as que faltam", async () => {
      const serie = await criarSerie(diariaVezes(10), "2028-11-27");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2028-11-30",
        repeticao: diariaVezes(10),
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ data: "2028-11-30", repeticao: diariaVezes(7) }),
      );
    });

    it("seguintes: os dias uteis enviados com a data mudada valem como vieram, e nao andam com a data (fase 18)", async () => {
      const diasUteis = {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 2, 3, 4, 5],
        termino: { tipo: "nunca" },
      };

      // Seg 05/10/2026; a de qua 07/10 vai para sex 09/10.
      const nova = await editarSerieDe2026(diasUteis, "2026-10-05", ["2026-10-06", "2026-10-07"], {
        escopo: "seguintes",
        dataOriginal: "2026-10-07",
        data: "2026-10-09",
        repeticao: diasUteis,
      });

      expect(nova).toEqual(expect.objectContaining({ data: "2026-10-09", repeticao: diasUteis }));
      expect(await regraGravada(nova.id)).toBe("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR;WKST=SU");
      // A conclusao de 07/10 anda 2 dias, com a ocorrencia.
      expect(await ocorrenciasDe2026(nova.id, "2026-10-05", "2026-10-16")).toEqual([
        ["2026-10-09", true],
        ["2026-10-12", false],
        ["2026-10-13", false],
        ["2026-10-14", false],
        ["2026-10-15", false],
        ["2026-10-16", false],
      ]);
    });

    it("seguintes descarta as edicoes individuais da data em diante e mantem as de antes", async () => {
      const serie = await criarSerie(diariaSemFim, "2028-12-04");
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2028-12-05", titulo: "Antes" });
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2028-12-08",
        titulo: "Depois",
        data: "2028-12-09",
      });

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2028-12-07",
        peso: 2,
      });

      const semana = await listar("2028-12-04", "2028-12-09");
      expect(resumo(semana, serie.id)).toEqual([
        ["2028-12-04", "2028-12-04", "Serie de teste", "09:00", 4, false],
        ["2028-12-05", "2028-12-05", "Antes", "09:00", 4, false],
        ["2028-12-06", "2028-12-06", "Serie de teste", "09:00", 4, false],
      ]);
      expect(resumo(semana, resultado.tarefa.id)).toEqual([
        ["2028-12-07", "2028-12-07", "Serie de teste", "09:00", 2, false],
        ["2028-12-08", "2028-12-08", "Serie de teste", "09:00", 2, false],
        ["2028-12-09", "2028-12-09", "Serie de teste", "09:00", 2, false],
      ]);
      expect(await linhasDeOcorrencia(resultado.tarefa.id)).toEqual([]);
    });

    it("seguintes na primeira ocorrencia e o mesmo que todas: muda a propria serie", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-01-08");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-01-08",
        titulo: "Mesma serie",
      });

      expect(resultado.tarefa).toEqual({ ...serie, titulo: "Mesma serie" });
      const semana = await listar("2029-01-07", "2029-01-13");
      expect(semana.filter((o) => o.titulo === "Mesma serie").map((o) => [o.tarefaId, o.dataOriginal])).toEqual([
        [serie.id, "2029-01-08"], [serie.id, "2029-01-09"], [serie.id, "2029-01-10"],
      ]);
    });

    it("seguintes com todas as anteriores excluidas apaga a serie original, e a nova nasce", async () => {
      const serie = await criarSerie(diariaSemFim, "2029-01-15");
      await excluirOcorrencias(serie.id, "2029-01-15", "2029-01-16");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-01-17",
        titulo: "Sobrou a nova",
      });

      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, { id: String(serie.id) }),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ titulo: "Sobrou a nova", data: "2029-01-17" }),
      );
      expect(daTarefa(await listar("2029-01-15", "2029-01-18"), resultado.tarefa.id).map((o) => o.dataOriginal)).toEqual([
        "2029-01-17", "2029-01-18",
      ]);
    });

    it("seguintes com repeticao nova usa a regra nova a partir da data, e as conclusoes ficam so onde a data existe", async () => {
      const serie = await criarSerie(diariaSemFim, "2029-02-05");
      await concluirOcorrencias(serie.id, "2029-02-06", "2029-02-07", "2029-02-10", "2029-02-12");
      const segQuaSex = {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 3, 5],
        termino: { tipo: "nunca" },
      };

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-02-07",
        repeticao: segQuaSex,
      });

      const nova = resultado.tarefa;
      expect(nova).toEqual(expect.objectContaining({ data: "2029-02-07", repeticao: segQuaSex }));
      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;UNTIL=20290206;WKST=SU");
      const duasSemanas = await listar("2029-02-05", "2029-02-14");
      expect(concluidas(duasSemanas, serie.id)).toEqual(["2029-02-06"]);
      expect(daTarefa(duasSemanas, nova.id).map((o) => [o.dataOriginal, o.concluida])).toEqual([
        ["2029-02-07", true],
        ["2029-02-09", false],
        ["2029-02-12", true],
        ["2029-02-14", false],
      ]);
    });

    it("seguintes e uma transacao so: se uma escrita falha, nada muda e nenhuma serie nasce", async () => {
      const serie = await criarSerie(diariaVezes(10), "2029-09-03");
      await concluirOcorrencias(serie.id, "2029-09-06");
      const gestor = new GestorTarefa(
        comFalhaAoSubstituirExcecoes(new RepositorioTarefaEmBDR(exigirPool())),
        new RepositorioCategoriaEmBDR(exigirPool()),
        new ValidadorTarefa(),
        { agora: () => new Date(agoraDoTeste) },
      );

      await expect(
        gestor.editar(
          usuario,
          { id: String(serie.id) },
          { escopo: "seguintes", dataOriginal: "2029-09-05", titulo: "Nao fica" },
        ),
      ).rejects.toThrow("falha plantada");

      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;COUNT=10;WKST=SU");
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual(["2029-09-06"]);
      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from tarefa where titulo = 'Nao fica'",
      );
      expect(rows[0]?.total).toBe("0");
    });

    // --- todas ---

    it("todas: mover uma semanal (seg, qua) de seg para ter vira (ter, qui), e as conclusoes andam junto", async () => {
      const serie = await criarSerie(
        { frequencia: "semanal", intervalo: 1, diasSemana: [1, 3], termino: { tipo: "nunca" } },
        "2029-03-05",
      );
      await concluirOcorrencias(serie.id, "2029-03-07", "2029-03-12");

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-03-12",
        data: "2029-03-13",
      });

      expect(resultado.tarefa).toEqual({
        ...serie,
        data: "2029-03-06",
        repeticao: { frequencia: "semanal", intervalo: 1, diasSemana: [2, 4], termino: { tipo: "nunca" } },
      });
      expect(await regraGravada(serie.id)).toBe("FREQ=WEEKLY;INTERVAL=1;BYDAY=TU,TH;WKST=SU");
      expect(
        daTarefa(await listar("2029-03-04", "2029-03-17"), serie.id).map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2029-03-06", false],
        ["2029-03-08", true],
        ["2029-03-13", true],
        ["2029-03-15", false],
      ]);
    });

    it("todas: mudar a regra de diaria para dias uteis tira as conclusoes de sabado e domingo e mantem as outras", async () => {
      const serie = await criarSerie(diariaSemFim, "2029-04-02");
      await concluirOcorrencias(serie.id, "2029-04-06", "2029-04-07", "2029-04-08", "2029-04-09");
      const diasUteis = {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 2, 3, 4, 5],
        termino: { tipo: "nunca" },
      };

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-04-04",
        repeticao: diasUteis,
      });

      expect(resultado.tarefa).toEqual({ ...serie, repeticao: diasUteis });
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual([
        "2029-04-06", "2029-04-09",
      ]);
      expect(
        daTarefa(await listar("2029-04-02", "2029-04-10"), serie.id).map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2029-04-02", false],
        ["2029-04-03", false],
        ["2029-04-04", false],
        ["2029-04-05", false],
        ["2029-04-06", true],
        ["2029-04-09", true],
        ["2029-04-10", false],
      ]);
    });

    it("todas: muda o titulo e a hora de todas, descarta as edicoes e mantem conclusoes e exclusoes", async () => {
      const serie = await criarSerie(diariaVezes(5), "2029-05-07");
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-05-08",
        titulo: "Editada",
        data: "2029-05-20",
      });
      await concluirOcorrencias(serie.id, "2029-05-09");
      await excluirOcorrencias(serie.id, "2029-05-10");

      await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-05-11",
        titulo: "Todas",
        hora: null,
      });

      expect(resumo(await listar("2029-05-01", "2029-05-31"), serie.id)).toEqual([
        ["2029-05-07", "2029-05-07", "Todas", null, 4, false],
        ["2029-05-08", "2029-05-08", "Todas", null, 4, false],
        ["2029-05-09", "2029-05-09", "Todas", null, 4, true],
        ["2029-05-11", "2029-05-11", "Todas", null, 4, false],
      ]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        { data_original: "2029-05-09", excluida: false, concluida_em: new Date(agoraDoTeste), editada: false },
        { data_original: "2029-05-10", excluida: true, concluida_em: null, editada: false },
      ]);
    });

    it("todas com deslocamento que nao e exato: a conclusao cuja data deslocada nao existe na regra nova some", async () => {
      // Dia 15 + 20 = dia 4: 15/10 vai a 04/11, que existe; 15/11 iria a
      // 05/12, mas a regra nova cai em 04/12 (handoff 03).
      const serie = await criarSerie(
        { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: { tipo: "nunca" } },
        "2029-10-15",
      );
      await concluirOcorrencias(serie.id, "2029-10-15", "2029-11-15");

      await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-10-15",
        data: "2029-11-04",
      });

      expect(await regraGravada(serie.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=4;WKST=SU");
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual(["2029-11-04"]);
      expect(
        daTarefa(await listar("2029-10-01", "2029-12-31"), serie.id).map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2029-11-04", true],
        ["2029-12-04", false],
      ]);
    });

    it("todas que deixaria a serie sem nenhuma ocorrencia visivel responde 422, sem alterar", async () => {
      const serie = await criarSerie(diariaVezes(5), "2029-08-06");
      await excluirOcorrencias(serie.id, "2029-08-06", "2029-08-07");

      await esperarEntradaInvalida(
        editarSerie(serie.id, {
          escopo: "todas",
          dataOriginal: "2029-08-08",
          repeticao: diariaVezes(2),
        }),
        "repeticao: a serie ficaria sem nenhuma ocorrencia visivel",
      );

      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;COUNT=5;WKST=SU");
    });

    it("todas que levaria a serie alem de 9999-12-31 responde 422, sem alterar", async () => {
      const serie = await criarSerie(
        { ...diariaSemFim, termino: { tipo: "em", data: "9999-12-30" } },
        "9999-12-20",
      );

      await esperarEntradaInvalida(
        editarSerie(serie.id, {
          escopo: "todas",
          dataOriginal: "9999-12-21",
          data: "9999-12-25",
        }),
        "data: a serie sairia das datas suportadas",
      );

      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;UNTIL=99991230;WKST=SU");
    });

    // --- todas ancorado na ocorrencia (fase 18): os exemplos do contrato ---
    // Uma conclusao antes e outra depois da ocorrencia editada. Elas andam d
    // dias e ficam so onde a data existe na regra nova, desde o inicio novo.

    const nuncaTermina = { tipo: "nunca" };
    const mensalOrdinal = (ordinal: number) => ({
      frequencia: "mensal",
      intervalo: 1,
      mensal: { tipo: "diaDaSemana", ordinal },
      termino: nuncaTermina,
    });

    it("todas: anual pedida na de 06/10 de uma diaria desde 01/10 fica em 6 de outubro, desde 06/10", async () => {
      const tarefa = await editarSerieDe2026(diariaSemFim, "2026-10-01", ["2026-10-03", "2027-10-06"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: { frequencia: "anual", intervalo: 1, termino: nuncaTermina },
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=YEARLY;INTERVAL=1;WKST=SU");
      expect(tarefa.data).toBe("2026-10-06");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2027-10-31")).toEqual([
        ["2026-10-06", false],
        ["2027-10-06", true],
      ]);
    });

    it("todas: mensal na primeira terca pedida na de 06/10 (ter) de uma diaria desde 01/10 fica na primeira terca, desde 06/10", async () => {
      const tarefa = await editarSerieDe2026(diariaSemFim, "2026-10-01", ["2026-10-03", "2026-11-03"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: mensalOrdinal(1),
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYDAY=1TU;WKST=SU");
      expect(tarefa.data).toBe("2026-10-06");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2026-12-31")).toEqual([
        ["2026-10-06", false],
        ["2026-11-03", true],
        ["2026-12-01", false],
      ]);
    });

    it("todas: mensal no dia do mes pedida na de 06/10 de uma diaria desde 01/10 fica no dia 6, desde 06/10", async () => {
      const tarefa = await editarSerieDe2026(diariaSemFim, "2026-10-01", ["2026-10-03", "2026-11-06"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nuncaTermina },
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=6;WKST=SU");
      expect(tarefa.data).toBe("2026-10-06");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2026-12-31")).toEqual([
        ["2026-10-06", false],
        ["2026-11-06", true],
        ["2026-12-06", false],
      ]);
    });

    it("todas: diaria a cada 2 pedida na de 06/10 de uma diaria desde 01/10 comeca em 02/10, e a de 06/10 continua", async () => {
      const tarefa = await editarSerieDe2026(diariaSemFim, "2026-10-01", ["2026-10-04", "2026-10-09"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: { frequencia: "diaria", intervalo: 2, termino: nuncaTermina },
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=DAILY;INTERVAL=2;WKST=SU");
      expect(tarefa.data).toBe("2026-10-02");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2026-10-10")).toEqual([
        ["2026-10-02", false],
        ["2026-10-04", true],
        ["2026-10-06", false],
        ["2026-10-08", false],
        ["2026-10-10", false],
      ]);
    });

    it("todas: mensal na primeira terca pedida na de 06/10 de uma diaria desde 01/01 comeca em 06/01, e as conclusoes das primeiras tercas ficam", async () => {
      const tarefa = await editarSerieDe2026(diariaSemFim, "2026-01-01", ["2026-02-03", "2026-11-03"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: mensalOrdinal(1),
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYDAY=1TU;WKST=SU");
      expect(tarefa.data).toBe("2026-01-06");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-01-01", "2026-03-31")).toEqual([
        ["2026-01-06", false],
        ["2026-02-03", true],
        ["2026-03-03", false],
      ]);
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2026-11-30")).toEqual([
        ["2026-10-06", false],
        ["2026-11-03", true],
      ]);
    });

    it("todas: arrastar a de 15/11 de uma mensal no dia 15 para 05/12 poe a serie no dia 5, desde 05/11, e a de 05/12 existe", async () => {
      const tarefa = await editarSerieDe2026(
        { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nuncaTermina },
        "2026-10-15",
        ["2026-10-15", "2026-11-15", "2026-12-15"],
        { escopo: "todas", dataOriginal: "2026-11-15", data: "2026-12-05" },
      );

      expect(await regraGravada(tarefa.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=5;WKST=SU");
      expect(tarefa.data).toBe("2026-11-05");
      // 15/11 anda 20 dias e fica em 05/12; 15/10 iria a 04/11 e 15/12 a
      // 04/01, que nao existem na regra nova.
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2027-01-31")).toEqual([
        ["2026-11-05", false],
        ["2026-12-05", true],
        ["2027-01-05", false],
      ]);
    });

    it("todas: arrastar a de 10/11 de uma mensal na segunda terca para 12/11 (qui) poe a serie na segunda quinta, desde 12/11", async () => {
      const tarefa = await editarSerieDe2026(mensalOrdinal(2), "2026-10-13", ["2026-10-13", "2026-12-08"], {
        escopo: "todas",
        dataOriginal: "2026-11-10",
        data: "2026-11-12",
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYDAY=2TH;WKST=SU");
      // A segunda quinta de outubro (08/10) fica antes de 15/10, o inicio
      // andado 2 dias, e a conclusao de 13/10 iria a 15/10, que nao existe.
      expect(tarefa.data).toBe("2026-11-12");
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-01", "2027-01-31")).toEqual([
        ["2026-11-12", false],
        ["2026-12-10", true],
        ["2027-01-14", false],
      ]);
    });

    it("todas: os dias uteis enviados com a data mudada valem como vieram, desde 07/10, e nao andam com a data", async () => {
      const diasUteis = {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 2, 3, 4, 5],
        termino: nuncaTermina,
      };

      const tarefa = await editarSerieDe2026(diasUteis, "2026-10-05", ["2026-10-06", "2026-10-08"], {
        escopo: "todas",
        dataOriginal: "2026-10-07",
        data: "2026-10-09",
        repeticao: diasUteis,
      });

      expect(await regraGravada(tarefa.id)).toBe("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR;WKST=SU");
      expect(tarefa.data).toBe("2026-10-07");
      // 06/10 vai a qui 08/10 e fica; 08/10 iria ao sabado 10/10.
      expect(await ocorrenciasDe2026(tarefa.id, "2026-10-05", "2026-10-16")).toEqual([
        ["2026-10-07", false],
        ["2026-10-08", true],
        ["2026-10-09", false],
        ["2026-10-12", false],
        ["2026-10-13", false],
        ["2026-10-14", false],
        ["2026-10-15", false],
        ["2026-10-16", false],
      ]);
    });

    it("todas na primeira ocorrencia fica como antes da fase 18: o arraste anda o inicio, e a regra nova normaliza a partir da data", async () => {
      const mensal = await editarSerieDe2026(
        { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nuncaTermina },
        "2026-10-15",
        ["2026-10-15", "2026-11-15"],
        { escopo: "todas", dataOriginal: "2026-10-15", data: "2026-11-05" },
      );
      expect(await regraGravada(mensal.id)).toBe("FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=5;WKST=SU");
      expect(mensal.data).toBe("2026-11-05");
      expect(await ocorrenciasDe2026(mensal.id, "2026-10-01", "2026-12-31")).toEqual([
        ["2026-11-05", true],
        ["2026-12-05", false],
      ]);

      // Ter 06/10 com "seg e qua": o inicio passa para qua 07/10.
      const segQua = { frequencia: "semanal", intervalo: 1, diasSemana: [1, 3], termino: nuncaTermina };
      const semanal = await editarSerieDe2026(diariaSemFim, "2026-10-06", ["2026-10-06", "2026-10-07"], {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: segQua,
      });
      expect(await regraGravada(semanal.id)).toBe("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE;WKST=SU");
      expect(semanal.data).toBe("2026-10-07");
      expect(await ocorrenciasDe2026(semanal.id, "2026-10-05", "2026-10-14")).toEqual([
        ["2026-10-07", true],
        ["2026-10-12", false],
        ["2026-10-14", false],
      ]);
    });

    // --- converter ---

    it("avulsa com repeticao vira serie no inicio normalizado, e a conclusao vira a da primeira ocorrencia", async () => {
      const criada = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Era avulsa",
        data: "2029-06-05",
        hora: "07:00",
      });
      const id = criada.tarefa.id;
      await criarGestor().definirConclusao(usuario, { id: String(id) }, { concluida: true });
      const segQua = { frequencia: "semanal", intervalo: 1, diasSemana: [1, 3], termino: { tipo: "nunca" } };

      const resultado = await criarGestor(agoraDepois).editar(
        usuario,
        { id: String(id) },
        { repeticao: segQua },
      );

      expect(resultado.tarefa).toEqual({
        ...criada.tarefa,
        data: "2029-06-06",
        repeticao: segQua,
        concluida: false,
        concluidaEm: null,
      });
      expect(await regraGravada(id)).toBe("FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE;WKST=SU");
      expect(await linhasDeOcorrencia(id)).toEqual([
        { data_original: "2029-06-06", excluida: false, concluida_em: new Date(agoraDoTeste), editada: false },
      ]);
      expect(
        daTarefa(await listar("2029-06-04", "2029-06-11"), id).map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2029-06-06", true],
        ["2029-06-11", false],
      ]);
    });

    it("avulsa com repeticao que termina antes da primeira ocorrencia responde 422, sem alterar", async () => {
      const criada = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Fica avulsa",
        data: "2029-06-12",
      });

      await esperarEntradaInvalida(
        criarGestor().editar(
          usuario,
          { id: String(criada.tarefa.id) },
          {
            repeticao: {
              frequencia: "semanal",
              intervalo: 1,
              diasSemana: [1, 3],
              termino: { tipo: "em", data: "2029-06-12" },
            },
          },
        ),
        "repeticao: a repeticao termina antes da primeira ocorrencia",
      );

      expect(await criarGestor().buscarPorId(usuario, { id: String(criada.tarefa.id) })).toEqual(
        criada.tarefa,
      );
    });

    it("seguintes sem repeticao trunca a serie e a ocorrencia vira avulsa, concluida se estava", async () => {
      const serie = await criarSerie(diariaSemFim, "2029-07-02");
      await concluirOcorrencias(serie.id, "2029-07-04", "2029-07-05");

      const resultado = await editarSerie(
        serie.id,
        { escopo: "seguintes", dataOriginal: "2029-07-04", repeticao: null },
        agoraDepois,
      );

      const avulsa = resultado.tarefa;
      expect(avulsa.id).not.toBe(serie.id);
      expect(avulsa).toEqual({
        ...serie,
        id: avulsa.id,
        data: "2029-07-04",
        repeticao: null,
        concluida: true,
        concluidaEm: agoraDoTeste,
      });
      expect(await regraGravada(serie.id)).toBe("FREQ=DAILY;INTERVAL=1;UNTIL=20290703;WKST=SU");
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
      expect(await linhasDeOcorrencia(avulsa.id)).toEqual([]);
      expect(chaves(await listar("2029-07-02", "2029-07-08")).filter(([id]) => id === serie.id || id === avulsa.id)).toEqual([
        [serie.id, "2029-07-02"],
        [serie.id, "2029-07-03"],
        [avulsa.id, null],
      ]);
    });

    it("todas sem repeticao vira avulsa na data de inicio da serie, com a conclusao da primeira ocorrencia", async () => {
      const serie = await criarSerie(diariaVezes(5), "2029-07-09");
      await concluirOcorrencias(serie.id, "2029-07-09", "2029-07-11");

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-07-11",
        repeticao: null,
        titulo: "Avulsa agora",
      });

      expect(resultado.tarefa).toEqual({
        ...serie,
        titulo: "Avulsa agora",
        data: "2029-07-09",
        repeticao: null,
        concluida: true,
        concluidaEm: agoraDoTeste,
      });
      expect(await regraGravada(serie.id)).toBeNull();
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
      expect(chaves(await listar("2029-07-09", "2029-07-13")).filter(([id]) => id === serie.id)).toEqual([
        [serie.id, null],
      ]);
    });

    // --- termino (fase 21) ---

    it("mover uma tarefa de 2 h 30 mantem 2 h 30", async () => {
      const id = await criarAvulsaComHorario("2030-01-07", "14:00", "16:30");

      const resultado = await editarTarefa(id, { data: "2030-01-08", hora: "09:15" });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ data: "2030-01-08", hora: "09:15", horaFim: "11:45" }),
      );
      expect(await horarioGravado(id)).toEqual(["09:15", "11:45"]);
    });

    it("mover para perto da meia-noite mantem a duracao, e o termino passa para o dia seguinte", async () => {
      const id = await criarAvulsaComHorario("2030-01-09", "22:00", "23:30");

      const resultado = await editarTarefa(id, { hora: "23:00" });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "23:00", horaFim: "00:30" }));
    });

    it("mover uma de dia inteiro para a grade da DURACAO_PADRAO_MINUTOS", async () => {
      const id = await criarAvulsaComHorario("2030-01-10", null);

      const resultado = await editarTarefa(id, { hora: "10:00" });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "10:00", horaFim: "11:00" }));
    });

    it("levar para o dia inteiro tira a hora e o termino", async () => {
      const id = await criarAvulsaComHorario("2030-01-11", "14:00", "16:30");

      const resultado = await editarTarefa(id, { hora: null });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: null, horaFim: null }));
      expect(await horarioGravado(id)).toEqual([null, null]);
    });

    it("horaFim sem hora muda so o termino", async () => {
      const id = await criarAvulsaComHorario("2030-01-12", "14:00");

      const resultado = await editarTarefa(id, { horaFim: "18:00" });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "14:00", horaFim: "18:00" }));
    });

    it("hora e horaFim juntos valem como vieram, inclusive no dia seguinte", async () => {
      const id = await criarAvulsaComHorario("2030-01-13", "14:00");

      const resultado = await editarTarefa(id, { hora: "20:00", horaFim: "06:00" });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "20:00", horaFim: "06:00" }));
    });

    it("editar outro campo nao mexe no horario", async () => {
      const id = await criarAvulsaComHorario("2030-01-14", "14:00", "16:30");

      const resultado = await editarTarefa(id, { titulo: "So o titulo", data: "2030-01-15" });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "14:00", horaFim: "16:30" }));
    });

    it.each<[string, string | null, Record<string, unknown>, string]>([
      ["horaFim numa tarefa de dia inteiro", null, { horaFim: "10:00" }, "horaFim: horaFim so existe com hora"],
      ["horaFim com a hora nula", "14:00", { hora: null, horaFim: "10:00" }, "horaFim: horaFim so existe com hora"],
      ["horaFim igual a hora de agora", "14:00", { horaFim: "14:00" }, "horaFim: horaFim deve ser diferente de hora"],
      ["horaFim igual a hora nova", "14:00", { hora: "16:00", horaFim: "16:00" }, "horaFim: horaFim deve ser diferente de hora"],
      ["horaFim nulo numa tarefa com hora", "14:00", { horaFim: null }, "horaFim: horaFim e obrigatorio quando ha hora"],
      ["horaFim nulo com a hora nova", null, { hora: "08:00", horaFim: null }, "horaFim: horaFim e obrigatorio quando ha hora"],
      ["horaFim fora do formato", "14:00", { horaFim: "25:00" }, "horaFim: horaFim deve estar no formato HH:mm"],
    ])("responde 422 para %s, sem alterar", async (_nome, hora, corpo, mensagem) => {
      const id = await criarAvulsaComHorario("2030-01-16", hora);
      const antes = await criarGestor().buscarPorId(usuario, { id: String(id) });

      await esperarEntradaInvalida(editarTarefa(id, corpo), mensagem);

      expect(await criarGestor().buscarPorId(usuario, { id: String(id) })).toEqual(antes);
    });

    it("a avulsa que vira serie e a serie que vira avulsa levam o termino", async () => {
      const id = await criarAvulsaComHorario("2030-01-21", "20:00", "21:15");

      const serie = await editarTarefa(id, { repeticao: diariaVezes(3) });
      const avulsa = await editarSerie(id, {
        escopo: "todas",
        dataOriginal: "2030-01-22",
        repeticao: null,
      });

      expect(serie.tarefa).toEqual(expect.objectContaining({ hora: "20:00", horaFim: "21:15" }));
      expect(avulsa.tarefa).toEqual(
        expect.objectContaining({ repeticao: null, hora: "20:00", horaFim: "21:15" }),
      );
    });

    it("esta tarefa muda so o termino daquela ocorrencia", async () => {
      const serie = await criarSerie(diariaVezes(3), "2030-02-04");

      const resultado = await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2030-02-05",
        horaFim: "11:30",
      });

      expect(resultado.tarefa).toEqual(serie);
      expect(horarios(await listar("2030-02-04", "2030-02-06"), serie.id)).toEqual([
        ["2030-02-04", "09:00", "10:00"],
        ["2030-02-05", "09:00", "11:30"],
        ["2030-02-06", "09:00", "10:00"],
      ]);
    });

    it("esta: hora nova sem termino mantem a duracao da ocorrencia, ja editada", async () => {
      const serie = await criarSerie(diariaVezes(3), "2030-02-11");
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2030-02-12", horaFim: "11:30" });

      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2030-02-12", hora: "13:00" });

      expect(horarios(await listar("2030-02-12", "2030-02-12"), serie.id)).toEqual([
        ["2030-02-12", "13:00", "15:30"],
      ]);
    });

    it("esta: horaFim numa ocorrencia levada para o dia inteiro responde 422, sem alterar", async () => {
      const serie = await criarSerie(diariaVezes(3), "2030-02-18");
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2030-02-19", hora: null });
      const antes = await listar("2030-02-18", "2030-02-20");

      await esperarEntradaInvalida(
        editarSerie(serie.id, { escopo: "esta", dataOriginal: "2030-02-19", horaFim: "10:00" }),
        "horaFim: horaFim so existe com hora",
      );

      expect(horarios(antes, serie.id)).toEqual([
        ["2030-02-18", "09:00", "10:00"],
        ["2030-02-19", null, null],
        ["2030-02-20", "09:00", "10:00"],
      ]);
      expect(await listar("2030-02-18", "2030-02-20")).toEqual(antes);
    });

    it("todas com hora e termino novos valem para todas", async () => {
      const serie = await criarSerie(diariaVezes(3), "2030-02-25");

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2030-02-26",
        hora: "18:00",
        horaFim: "19:45",
      });

      expect(resultado.tarefa).toEqual({ ...serie, hora: "18:00", horaFim: "19:45" });
      expect(horarios(await listar("2030-02-25", "2030-02-27"), serie.id)).toEqual([
        ["2030-02-25", "18:00", "19:45"],
        ["2030-02-26", "18:00", "19:45"],
        ["2030-02-27", "18:00", "19:45"],
      ]);
    });

    it("todas: hora nova sem termino mantem a duracao da ocorrencia arrastada", async () => {
      const serie = await criarSerie(diariaVezes(3), "2030-03-04");
      // A de 05/03 passa a durar 3 h (09:00 - 12:00); as outras, 1 h.
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2030-03-05", horaFim: "12:00" });

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2030-03-05",
        hora: "14:00",
      });

      expect(resultado.tarefa).toEqual(expect.objectContaining({ hora: "14:00", horaFim: "17:00" }));
      expect(horarios(await listar("2030-03-04", "2030-03-06"), serie.id)).toEqual([
        ["2030-03-04", "14:00", "17:00"],
        ["2030-03-05", "14:00", "17:00"],
        ["2030-03-06", "14:00", "17:00"],
      ]);
    });

    it("seguintes numa serie que atravessa a meia-noite: a nova mantem a duracao, e a original fica como estava", async () => {
      const { tarefa: serie } = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Plantao noturno",
        data: "2030-04-01",
        hora: "23:00",
        horaFim: "07:00",
        repeticao: diariaVezes(4),
      });

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2030-04-03",
        hora: "22:00",
      });

      const nova = resultado.tarefa;
      expect(nova.id).not.toBe(serie.id);
      expect(nova).toEqual(
        expect.objectContaining({ data: "2030-04-03", hora: "22:00", horaFim: "06:00" }),
      );
      const abril = await listar("2030-04-01", "2030-04-04");
      expect(horarios(abril, serie.id)).toEqual([
        ["2030-04-01", "23:00", "07:00"],
        ["2030-04-02", "23:00", "07:00"],
      ]);
      expect(horarios(abril, nova.id)).toEqual([
        ["2030-04-03", "22:00", "06:00"],
        ["2030-04-04", "22:00", "06:00"],
      ]);
    });

    // Fase 22: a categoria, como o peso, nos tres escopos.
    it("avulsa: troca a categoria, e editar ou mover sem ela a mantem", async () => {
      const sono = categoriaDe(usuario, "Sono");
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Troca de categoria",
        data: "2029-08-01",
        hora: "09:00",
      });

      const trocada = await editarTarefa(tarefa.id, { categoriaId: sono });
      const movida = await editarTarefa(tarefa.id, { data: "2029-08-03", hora: "11:00", titulo: "Movida" });

      expect(trocada.tarefa.categoriaId).toBe(sono);
      expect(movida.tarefa).toEqual(
        expect.objectContaining({ data: "2029-08-03", hora: "11:00", titulo: "Movida", categoriaId: sono }),
      );
      expect(await categoriaGravada(tarefa.id)).toBe(sono);
    });

    it("avulsa: categoriaId nulo, inexistente ou de outro usuario responde 422, sem mudar nada", async () => {
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Nao muda",
        data: "2029-08-06",
      });
      const diario = await ultimaAlteracao(usuario);

      const casos: [unknown, string][] = [
        [null, "categoriaId: categoriaId deve ser o id de uma categoria"],
        [idCategoriaInexistente, "categoriaId: categoria nao encontrada"],
        [categoriaDe(outroUsuario, "Sono"), "categoriaId: categoria nao encontrada"],
      ];
      for (const [categoriaId, mensagem] of casos) {
        await esperarEntradaInvalida(
          editarTarefa(tarefa.id, { categoriaId, titulo: "Mudou" }),
          mensagem,
        );
      }

      expect(await criarGestor().buscarPorId(usuario, { id: String(tarefa.id) })).toEqual(tarefa);
      expect(await ultimaAlteracao(usuario)).toBe(diario);
    });

    it("avulsa: trocar para uma categoria arquivada responde 409, sem mudar nada", async () => {
      const arquivada = await novaCategoria(usuario, "Arquivada da avulsa");
      await arquivarCategoria(usuario, arquivada);
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: categoriaDe(usuario),
        titulo: "Fica onde esta",
        data: "2029-08-08",
      });
      const diario = await ultimaAlteracao(usuario);

      await esperarRegraNegocio(
        editarTarefa(tarefa.id, { categoriaId: arquivada, titulo: "Mudou" }),
        'A categoria "Arquivada da avulsa" está arquivada.',
      );

      expect(await criarGestor().buscarPorId(usuario, { id: String(tarefa.id) })).toEqual(tarefa);
      expect(await ultimaAlteracao(usuario)).toBe(diario);
    });

    it("avulsa numa categoria que foi arquivada: editar outro campo e mandar a mesma categoria valem", async () => {
      const arquivada = await novaCategoria(usuario, "Arquivada depois");
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: arquivada,
        titulo: "Ja estava nela",
        data: "2029-08-10",
      });
      await arquivarCategoria(usuario, arquivada);

      const semCategoria = await editarTarefa(tarefa.id, { titulo: "Outro titulo" });
      const mesmaCategoria = await editarTarefa(tarefa.id, { categoriaId: arquivada, peso: 8 });

      expect(semCategoria.tarefa).toEqual(
        expect.objectContaining({ titulo: "Outro titulo", categoriaId: arquivada }),
      );
      expect(mesmaCategoria.tarefa).toEqual(expect.objectContaining({ peso: 8, categoriaId: arquivada }));
    });

    it("esta: muda a categoria so da ocorrencia, e a serie e as outras ocorrencias ficam", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-09-03");
      const sono = categoriaDe(usuario, "Sono");

      const resultado = await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-09-04",
        categoriaId: sono,
      });

      expect(resultado.tarefa).toEqual(serie);
      expect(categorias(await listar("2029-09-03", "2029-09-05"), serie.id)).toEqual([
        ["2029-09-03", "2029-09-03", categoriaDe(usuario)],
        ["2029-09-04", "2029-09-04", sono],
        ["2029-09-05", "2029-09-05", categoriaDe(usuario)],
      ]);
      expect(await categoriaDaLinha(serie.id, "2029-09-04")).toBe(sono);
    });

    it("esta: a editada que nao muda a categoria grava a da ocorrencia, e mover nao a muda", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-09-10");
      const sono = categoriaDe(usuario, "Sono");
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2029-09-11", categoriaId: sono });

      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2029-09-10", titulo: "So o titulo" });
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-09-11",
        data: "2029-09-14",
        hora: "07:00",
      });

      expect(await categoriaDaLinha(serie.id, "2029-09-10")).toBe(categoriaDe(usuario));
      expect(categorias(await listar("2029-09-10", "2029-09-14"), serie.id)).toEqual([
        ["2029-09-10", "2029-09-10", categoriaDe(usuario)],
        ["2029-09-12", "2029-09-12", categoriaDe(usuario)],
        ["2029-09-11", "2029-09-14", sono],
      ]);
    });

    it("seguintes: a serie nova leva a categoria nova, e as ocorrencias de antes ficam com a antiga", async () => {
      const serie = await criarSerie(diariaVezes(4), "2029-10-01");
      const sono = categoriaDe(usuario, "Sono");

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-10-03",
        categoriaId: sono,
      });

      expect(resultado.tarefa.id).not.toBe(serie.id);
      expect(resultado.tarefa.categoriaId).toBe(sono);
      const lista = await listar("2029-10-01", "2029-10-04");
      expect(categorias(lista, serie.id)).toEqual([
        ["2029-10-01", "2029-10-01", categoriaDe(usuario)],
        ["2029-10-02", "2029-10-02", categoriaDe(usuario)],
      ]);
      expect(categorias(lista, resultado.tarefa.id)).toEqual([
        ["2029-10-03", "2029-10-03", sono],
        ["2029-10-04", "2029-10-04", sono],
      ]);
    });

    it("todas: a serie inteira muda de categoria, e a edicao individual e descartada", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-10-08");
      const sono = categoriaDe(usuario, "Sono");
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-10-09",
        categoriaId: categoriaDe(usuario, "Faculdade"),
      });

      const resultado = await editarSerie(serie.id, {
        escopo: "todas",
        dataOriginal: "2029-10-08",
        categoriaId: sono,
      });

      expect(resultado.tarefa).toEqual({ ...serie, categoriaId: sono });
      expect(categorias(await listar("2029-10-08", "2029-10-10"), serie.id)).toEqual([
        ["2029-10-08", "2029-10-08", sono],
        ["2029-10-09", "2029-10-09", sono],
        ["2029-10-10", "2029-10-10", sono],
      ]);
    });

    it("seguintes e todas: a categoria arquivada da serie vai junto, mandada ou nao", async () => {
      const arquivada = await novaCategoria(usuario, "Arquivada da serie");
      const { tarefa: serie } = await criarGestor().criar(usuario, {
        categoriaId: arquivada,
        titulo: "Serie arquivada",
        data: "2029-10-15",
        repeticao: diariaVezes(4),
      });
      await arquivarCategoria(usuario, arquivada);

      const seguintes = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-10-17",
        titulo: "Parte nova",
      });
      const todas = await editarSerie(seguintes.tarefa.id, {
        escopo: "todas",
        dataOriginal: "2029-10-17",
        categoriaId: arquivada,
        peso: 8,
      });

      expect(seguintes.tarefa.id).not.toBe(serie.id);
      expect(seguintes.tarefa).toEqual(
        expect.objectContaining({ titulo: "Parte nova", categoriaId: arquivada }),
      );
      expect(todas.tarefa).toEqual(expect.objectContaining({ peso: 8, categoriaId: arquivada }));
    });

    it("a arquivada que e a da ocorrencia editada vale; outra arquivada responde 409, sem mudar nada", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-10-22");
      const antiga = await novaCategoria(usuario, "Antiga da ocorrencia");
      const outra = await novaCategoria(usuario, "Outra arquivada");
      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2029-10-23", categoriaId: antiga });
      await arquivarCategoria(usuario, antiga);
      await arquivarCategoria(usuario, outra);
      const antes = await listar("2029-10-22", "2029-10-24");
      const diario = await ultimaAlteracao(usuario);

      await esperarRegraNegocio(
        editarSerie(serie.id, { escopo: "todas", dataOriginal: "2029-10-23", categoriaId: outra }),
        'A categoria "Outra arquivada" está arquivada.',
      );
      // A de 22/10 nao foi editada: a categoria dela e a da serie.
      await esperarRegraNegocio(
        editarSerie(serie.id, { escopo: "esta", dataOriginal: "2029-10-22", categoriaId: antiga }),
        'A categoria "Antiga da ocorrencia" está arquivada.',
      );
      expect(await listar("2029-10-22", "2029-10-24")).toEqual(antes);
      expect(await ultimaAlteracao(usuario)).toBe(diario);

      const resultado = await editarSerie(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2029-10-23",
        categoriaId: antiga,
        titulo: "Fica na antiga",
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ titulo: "Fica na antiga", categoriaId: antiga }),
      );
    });

    it("esta: a categoria arquivada da serie vale na ocorrencia que foi para outra categoria", async () => {
      const arquivada = await novaCategoria(usuario, "Arquivada da volta");
      const { tarefa: serie } = await criarGestor().criar(usuario, {
        categoriaId: arquivada,
        titulo: "Serie que volta",
        data: "2029-10-29",
        repeticao: diariaVezes(2),
      });
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-10-30",
        categoriaId: categoriaDe(usuario, "Sono"),
      });
      await arquivarCategoria(usuario, arquivada);

      await editarSerie(serie.id, { escopo: "esta", dataOriginal: "2029-10-30", categoriaId: arquivada });

      expect(categorias(await listar("2029-10-29", "2029-10-30"), serie.id)).toEqual([
        ["2029-10-29", "2029-10-29", arquivada],
        ["2029-10-30", "2029-10-30", arquivada],
      ]);
    });

    it("a avulsa que vira serie e a serie que vira avulsa mantem a categoria", async () => {
      const sono = categoriaDe(usuario, "Sono");
      const { tarefa } = await criarGestor().criar(usuario, {
        categoriaId: sono,
        titulo: "Vira serie",
        data: "2029-11-05",
      });
      const outra = await criarSerie(diariaVezes(3), "2029-11-12");

      const serie = await editarTarefa(tarefa.id, { repeticao: diariaVezes(3) });
      const deVolta = await editarSerie(tarefa.id, {
        escopo: "todas",
        dataOriginal: "2029-11-05",
        repeticao: null,
      });
      const daSeguintes = await editarSerie(outra.id, {
        escopo: "seguintes",
        dataOriginal: "2029-11-13",
        repeticao: null,
      });

      expect(serie.tarefa).toEqual(
        expect.objectContaining({ repeticao: expect.objectContaining({ frequencia: "diaria" }) as unknown, categoriaId: sono }),
      );
      expect(deVolta.tarefa).toEqual(expect.objectContaining({ repeticao: null, categoriaId: sono }));
      expect(daSeguintes.tarefa).toEqual(
        expect.objectContaining({ repeticao: null, categoriaId: categoriaDe(usuario) }),
      );
    });

    it("seguintes leva o nao fiz para a serie nova, andando com a data, como as conclusoes", async () => {
      const serie = await criarSerie(diariaVezes(5), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-05" });
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-07" });
      await definirConclusaoDe2026(serie.id, { concluida: true, dataOriginal: "2026-10-08" });

      const { tarefa } = await editarPlantao(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2026-10-06",
        data: "2026-10-07",
      });

      expect(tarefa.id).not.toBe(serie.id);
      expect(await situacoesDe2026(serie.id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-05", "2026-10-05", false, true],
      ]);
      expect(await situacoesDe2026(tarefa.id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-07", "2026-10-07", false, false],
        ["2026-10-08", "2026-10-08", false, true],
        ["2026-10-09", "2026-10-09", true, false],
        ["2026-10-10", "2026-10-10", false, false],
      ]);
      expect(await marcasDasOcorrencias(tarefa.id)).toEqual([
        ["2026-10-08", false, null, agoraDoTeste],
        ["2026-10-09", false, agoraDoTeste, null],
      ]);
    });

    it("todas com a data andada anda o nao fiz d dias, como as conclusoes", async () => {
      const serie = await criarSerie(diariaVezes(5), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-07" });

      const { tarefa } = await editarPlantao(serie.id, {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        data: "2026-10-08",
      });

      expect(tarefa.id).toBe(serie.id);
      expect(await situacoesDe2026(serie.id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-07", "2026-10-07", false, false],
        ["2026-10-08", "2026-10-08", false, false],
        ["2026-10-09", "2026-10-09", false, true],
        ["2026-10-10", "2026-10-10", false, false],
        ["2026-10-11", "2026-10-11", false, false],
      ]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([
        ["2026-10-09", false, null, agoraDoTeste],
      ]);
    });

    it("por repeticao numa avulsa nao feita faz a primeira ocorrencia nascer nao feita, no mesmo instante", async () => {
      const id = await criarAvulsaDe2026("2026-10-06");
      await definirNaoFeita(id, { naoFeita: true });

      const { tarefa } = await editarPlantao(id, { repeticao: diariaVezes(3) });

      expect(tarefa).toEqual(expect.objectContaining({ id, concluida: false, naoFeita: false }));
      expect(await marcasDaTarefa(id)).toEqual([null, null]);
      expect(await marcasDasOcorrencias(id)).toEqual([["2026-10-06", false, null, agoraDoTeste]]);
      expect(await situacoesDe2026(id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-06", "2026-10-06", false, true],
        ["2026-10-07", "2026-10-07", false, false],
        ["2026-10-08", "2026-10-08", false, false],
      ]);
    });

    it("tirar a repeticao de todas numa serie cuja primeira ocorrencia e nao feita: a avulsa nasce nao feita", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-05" });

      const { tarefa } = await editarPlantao(serie.id, {
        escopo: "todas",
        dataOriginal: "2026-10-06",
        repeticao: null,
      });

      expect(tarefa).toEqual(
        expect.objectContaining({
          id: serie.id,
          data: "2026-10-05",
          repeticao: null,
          concluida: false,
          naoFeita: true,
        }),
      );
      expect(await marcasDaTarefa(serie.id)).toEqual([null, agoraDoTeste]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([]);
    });

    it("tirar a repeticao de esta e as seguintes numa ocorrencia nao feita: a avulsa nasce nao feita", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-06" });

      const { tarefa } = await editarPlantao(serie.id, {
        escopo: "seguintes",
        dataOriginal: "2026-10-06",
        repeticao: null,
      });

      expect(tarefa).toEqual(
        expect.objectContaining({ data: "2026-10-06", repeticao: null, naoFeita: true }),
      );
      expect(await marcasDaTarefa(tarefa.id)).toEqual([null, agoraDoTeste]);
      expect(await situacoesDe2026(serie.id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-05", "2026-10-05", false, false],
      ]);
    });

    it("mover uma avulsa nao feita, ou uma ocorrencia nao feita com esta, mantem o nao fiz", async () => {
      const id = await criarAvulsaDe2026("2026-10-06");
      await definirNaoFeita(id, { naoFeita: true });
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-06" });

      const movida = await editarPlantao(id, { data: "2026-10-09" });
      await editarPlantao(serie.id, { escopo: "esta", dataOriginal: "2026-10-06", data: "2026-10-09" });

      expect(movida.tarefa).toEqual(expect.objectContaining({ data: "2026-10-09", naoFeita: true }));
      expect(await marcasDaTarefa(id)).toEqual([null, agoraDoTeste]);
      expect(await situacoesDe2026(serie.id, "2026-10-09", "2026-10-09")).toEqual([
        ["2026-10-06", "2026-10-09", false, true],
      ]);
    });
  });

  describe("definirConclusao", () => {
    it("conclui gravando o instante do relogio", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("e idempotente: concluir de novo preserva o instante da primeira conclusao", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const resultado = await criarGestor(agoraDepois).definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("desmarca zerando o instante, e desmarcar de novo nao falha", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const primeira = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: false },
      );
      const segunda = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: false },
      );

      expect(primeira.tarefa.concluida).toBe(false);
      expect(primeira.tarefa.concluidaEm).toBeNull();
      expect(segunda.tarefa.concluida).toBe(false);
      expect(segunda.tarefa.concluidaEm).toBeNull();
    });

    it("responde 404 para inexistente e para a de outro usuario, sem concluir", async () => {
      await expect(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idInexistente) },
          { concluida: true },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idTarefaDoOutroUsuario) },
          { concluida: true },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ concluida_em: Date | null }>(
        "select concluida_em from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.concluida_em).toBeNull();
    });

    it.each([
      ["texto", { concluida: "true" }],
      ["ausente", {}],
      ["nulo", { concluida: null }],
    ])("responde 422 quando concluida e %s", async (_nome, corpo) => {
      await esperarEntradaInvalida(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idTarefaD) },
          corpo,
        ),
      );
    });

    it("conclui so a ocorrencia pedida: a de 06/10 nao conclui a de 07/10", async () => {
      const serie = await criarSerie(diariaSemFim, "2026-10-06", usuarioSemTarefas);

      const resultado = await criarGestor().definirConclusao(
        usuarioSemTarefas,
        { id: String(serie.id) },
        { concluida: true, dataOriginal: "2026-10-06" },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa.id).toBe(serie.id);
      const dias = await listar("2026-10-06", "2026-10-07", usuarioSemTarefas);
      expect(dias.map((o) => [o.dataOriginal, o.concluida])).toEqual([
        ["2026-10-06", true],
        ["2026-10-07", false],
      ]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        {
          data_original: "2026-10-06",
          excluida: false,
          concluida_em: new Date(agoraDoTeste),
          editada: false,
        },
      ]);
    });

    it("e idempotente na ocorrencia: concluir de novo preserva o instante", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-04-12");
      const parametros = { id: String(serie.id) };
      const corpo = { concluida: true, dataOriginal: "2027-04-13" };
      await criarGestor().definirConclusao(usuario, parametros, corpo);

      await criarGestor(agoraDepois).definirConclusao(usuario, parametros, corpo);

      const [linha] = await linhasDeOcorrencia(serie.id);
      expect(linha?.concluida_em?.toISOString()).toBe(agoraDoTeste);
    });

    it("desmarca a ocorrencia sem deixar linha vazia em ocorrencia", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-04-19");
      const parametros = { id: String(serie.id) };
      await criarGestor().definirConclusao(usuario, parametros, {
        concluida: true,
        dataOriginal: "2027-04-20",
      });

      await criarGestor().definirConclusao(usuario, parametros, {
        concluida: false,
        dataOriginal: "2027-04-20",
      });
      await criarGestor().definirConclusao(usuario, parametros, {
        concluida: false,
        dataOriginal: "2027-04-21",
      });

      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
      const dias = await listar("2027-04-20", "2027-04-20");
      expect(
        dias.filter((o) => o.tarefaId === serie.id).map((o) => o.concluida),
      ).toEqual([false]);
    });

    it("conclui a ocorrencia movida pela data original, e desmarcar preserva a edicao", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-04-26");
      await gravarOcorrenciaEditada(serie.id, "2027-04-27", {
        titulo: "Movida",
        descricao: "",
        data: "2027-04-30",
        hora: null,
        peso: 4,
      });
      const parametros = { id: String(serie.id) };

      await criarGestor().definirConclusao(usuario, parametros, {
        concluida: true,
        dataOriginal: "2027-04-27",
      });
      const concluida = await listar("2027-04-30", "2027-04-30");
      await criarGestor().definirConclusao(usuario, parametros, {
        concluida: false,
        dataOriginal: "2027-04-27",
      });

      expect(
        concluida
          .filter((o) => o.tarefaId === serie.id)
          .map((o) => [o.dataOriginal, o.data, o.concluida]),
      ).toEqual([
        ["2027-04-27", "2027-04-30", true], // a movida (dia inteiro) vem antes
        ["2027-04-30", "2027-04-30", false], // a da propria data, as 09:00
      ]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        expect.objectContaining({
          data_original: "2027-04-27",
          concluida_em: null,
          editada: true,
        }),
      ]);
    });

    it("responde 422 sem dataOriginal numa repetida e com dataOriginal numa avulsa", async () => {
      await esperarEntradaInvalida(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idAgua) },
          { concluida: true },
        ),
        "dataOriginal: dataOriginal e obrigatoria na tarefa repetida",
      );
      await esperarEntradaInvalida(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idTarefaD) },
          { concluida: true, dataOriginal: "2026-10-06" },
        ),
        "dataOriginal: dataOriginal nao se aplica a tarefa avulsa",
      );

      const d = await criarGestor().buscarPorId(usuario, { id: String(idTarefaD) });
      expect(d.concluida).toBe(false);
    });

    it.each([
      ["fora do formato", "14/10/2026"],
      ["inexistente", "2026-02-30"],
      ["numero", 20261014],
    ])("responde 422 para a dataOriginal %s", async (_nome, dataOriginal) => {
      await esperarEntradaInvalida(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idAgua) },
          { concluida: true, dataOriginal },
        ),
        "dataOriginal",
      );
    });

    it.each([
      ["que nao casa com a regra (ter 13/10)", "2026-10-13"],
      ["antes do inicio (sex 09/10)", "2026-10-09"],
      ["depois do termino (seg 02/11)", "2026-11-02"],
    ])("responde 404 para a dataOriginal %s", async (_nome, dataOriginal) => {
      await esperarNaoEncontrada(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idAgua) },
          { concluida: true, dataOriginal },
        ),
        ocorrenciaNaoEncontrada,
      );
    });

    it("responde 404 para a ocorrencia excluida", async () => {
      await esperarNaoEncontrada(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idCaminhada) },
          { concluida: true, dataOriginal: "2026-10-01" },
        ),
        ocorrenciaNaoEncontrada,
      );
    });

    it("concluir uma nao feita a conclui e tira o nao fiz", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirNaoFeita(id, { naoFeita: true });

      const resultado = await definirConclusaoDe2026(id, { concluida: true }, agoraDepois);

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ concluida: true, concluidaEm: agoraDepois, naoFeita: false }),
      );
      expect(await marcasDaTarefa(id)).toEqual([agoraDepois, null]);
    });

    it("desmarcar a conclusao de uma nao feita nao mexe no nao fiz", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirNaoFeita(id, { naoFeita: true });

      const resultado = await definirConclusaoDe2026(id, { concluida: false }, agoraDepois);

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ concluida: false, naoFeita: true }),
      );
      expect(await marcasDaTarefa(id)).toEqual([null, agoraDoTeste]);
    });

    it("na ocorrencia, desmarcar a conclusao nao apaga a linha da nao feita, e concluir tira o nao fiz", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-06" });

      await definirConclusaoDe2026(serie.id, { concluida: false, dataOriginal: "2026-10-06" });
      const depoisDeDesmarcar = await marcasDasOcorrencias(serie.id);
      await definirConclusaoDe2026(
        serie.id,
        { concluida: true, dataOriginal: "2026-10-06" },
        agoraDepois,
      );

      expect(depoisDeDesmarcar).toEqual([["2026-10-06", false, null, agoraDoTeste]]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([
        ["2026-10-06", false, agoraDepois, null],
      ]);
      expect(await situacoesDe2026(serie.id, "2026-10-06", "2026-10-06")).toEqual([
        ["2026-10-06", "2026-10-06", true, false],
      ]);
    });

    it("responde 404 para a ocorrencia da serie de outro usuario, sem concluir", async () => {
      const serieDoOutro = await criarSerie(diariaSemFim, "2027-05-03", outroUsuario);

      await esperarNaoEncontrada(
        criarGestor().definirConclusao(
          usuario,
          { id: String(serieDoOutro.id) },
          { concluida: true, dataOriginal: "2027-05-03" },
        ),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serieDoOutro.id)).toEqual([]);
    });
  });

  describe("definirNaoFeita", () => {
    it("marca a avulsa como nao feita, com o instante do relogio, e as respostas trazem naoFeita", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");

      const resultado = await definirNaoFeita(id, { naoFeita: true });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.alteracaoId).toBe(await ultimaAlteracao(usuarioSemTarefas));
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ id, concluida: false, concluidaEm: null, naoFeita: true }),
      );
      expect(await marcasDaTarefa(id)).toEqual([null, agoraDoTeste]);
      const lida = await criarGestor().buscarPorId(usuarioSemTarefas, { id: String(id) });
      expect(lida.naoFeita).toBe(true);
      expect(await situacoesDe2026(id, "2026-10-08", "2026-10-08")).toEqual([
        [null, "2026-10-08", false, true],
      ]);
    });

    it("e idempotente: marcar de novo preserva o instante da primeira marca", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirNaoFeita(id, { naoFeita: true });

      const resultado = await definirNaoFeita(id, { naoFeita: true }, usuarioSemTarefas, agoraDepois);

      expect(resultado.tarefa.naoFeita).toBe(true);
      expect(await marcasDaTarefa(id)).toEqual([null, agoraDoTeste]);
    });

    it("desmarca: a tarefa volta a pendente, e desmarcar de novo nao falha", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirNaoFeita(id, { naoFeita: true });

      const primeira = await definirNaoFeita(id, { naoFeita: false });
      const segunda = await definirNaoFeita(id, { naoFeita: false });

      expect(primeira.tarefa).toEqual(expect.objectContaining({ concluida: false, naoFeita: false }));
      expect(segunda.tarefa).toEqual(expect.objectContaining({ concluida: false, naoFeita: false }));
      expect(await marcasDaTarefa(id)).toEqual([null, null]);
      expect(await situacoesDe2026(id, "2026-10-08", "2026-10-08")).toEqual([
        [null, "2026-10-08", false, false],
      ]);
    });

    it("marcar uma concluida tira a conclusao, numa alteracao so", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirConclusaoDe2026(id, { concluida: true });
      const antes = await ultimaAlteracao(usuarioSemTarefas);

      const resultado = await definirNaoFeita(id, { naoFeita: true }, usuarioSemTarefas, agoraDepois);

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ concluida: false, concluidaEm: null, naoFeita: true }),
      );
      expect(await marcasDaTarefa(id)).toEqual([null, agoraDepois]);
      expect(await alteracoesDoUsuario3Depois(antes)).toBe(1);
    });

    it("desmarcar o nao fiz de uma concluida nao mexe na conclusao", async () => {
      const id = await criarAvulsaDe2026("2026-10-08");
      await definirConclusaoDe2026(id, { concluida: true });

      const resultado = await definirNaoFeita(id, { naoFeita: false }, usuarioSemTarefas, agoraDepois);

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ concluida: true, concluidaEm: agoraDoTeste, naoFeita: false }),
      );
      expect(await marcasDaTarefa(id)).toEqual([agoraDoTeste, null]);
    });

    it("responde 404 para inexistente e para a de outro usuario, sem marcar", async () => {
      await esperarNaoEncontrada(
        definirNaoFeita(idInexistente, { naoFeita: true }, usuario),
        "Tarefa nao encontrada",
      );
      await esperarNaoEncontrada(
        definirNaoFeita(idTarefaDoOutroUsuario, { naoFeita: true }, usuario),
        "Tarefa nao encontrada",
      );

      expect(await marcasDaTarefa(idTarefaDoOutroUsuario)).toEqual([null, null]);
    });

    it.each([
      ["texto", { naoFeita: "true" }],
      ["ausente", {}],
      ["nulo", { naoFeita: null }],
    ])("responde 422 quando naoFeita e %s, sem marcar", async (_nome, corpo) => {
      await esperarEntradaInvalida(
        definirNaoFeita(idTarefaD, corpo, usuario),
        "naoFeita: naoFeita deve ser verdadeiro ou falso",
      );
      expect(await marcasDaTarefa(idTarefaD)).toEqual([null, null]);
    });

    it("marca so a ocorrencia pedida, ao lado de outra concluida", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirConclusaoDe2026(serie.id, { concluida: true, dataOriginal: "2026-10-05" });

      const resultado = await definirNaoFeita(serie.id, {
        naoFeita: true,
        dataOriginal: "2026-10-06",
      });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toBe(await ultimaAlteracao(usuarioSemTarefas));
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ id: serie.id, concluida: false, naoFeita: false }),
      );
      expect(await situacoesDe2026(serie.id, "2026-10-05", "2026-10-07")).toEqual([
        ["2026-10-05", "2026-10-05", true, false],
        ["2026-10-06", "2026-10-06", false, true],
        ["2026-10-07", "2026-10-07", false, false],
      ]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([
        ["2026-10-05", false, agoraDoTeste, null],
        ["2026-10-06", false, null, agoraDoTeste],
      ]);
      expect(await marcasDaTarefa(serie.id)).toEqual([null, null]);
    });

    it("e idempotente na ocorrencia, e desmarcar nao deixa linha vazia", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      const naDe06 = { dataOriginal: "2026-10-06" };
      await definirNaoFeita(serie.id, { naoFeita: true, ...naDe06 });
      await definirNaoFeita(serie.id, { naoFeita: true, ...naDe06 }, usuarioSemTarefas, agoraDepois);
      const marcada = await marcasDasOcorrencias(serie.id);

      await definirNaoFeita(serie.id, { naoFeita: false, ...naDe06 });
      await definirNaoFeita(serie.id, { naoFeita: false, dataOriginal: "2026-10-07" });

      expect(marcada).toEqual([["2026-10-06", false, null, agoraDoTeste]]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([]);
      expect(await situacoesDe2026(serie.id, "2026-10-06", "2026-10-06")).toEqual([
        ["2026-10-06", "2026-10-06", false, false],
      ]);
    });

    it("marcar uma ocorrencia concluida tira a conclusao", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirConclusaoDe2026(serie.id, { concluida: true, dataOriginal: "2026-10-06" });

      await definirNaoFeita(
        serie.id,
        { naoFeita: true, dataOriginal: "2026-10-06" },
        usuarioSemTarefas,
        agoraDepois,
      );

      expect(await marcasDasOcorrencias(serie.id)).toEqual([
        ["2026-10-06", false, null, agoraDepois],
      ]);
      expect(await situacoesDe2026(serie.id, "2026-10-06", "2026-10-06")).toEqual([
        ["2026-10-06", "2026-10-06", false, true],
      ]);
    });

    it("marca a ocorrencia movida pela data original, e desmarcar preserva a edicao", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await gravarOcorrenciaEditada(serie.id, "2026-10-06", {
        titulo: "Movida",
        descricao: "",
        data: "2026-10-09",
        hora: null,
        peso: 4,
      });

      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-06" });
      const marcada = await situacoesDe2026(serie.id, "2026-10-09", "2026-10-09");
      await definirNaoFeita(serie.id, { naoFeita: false, dataOriginal: "2026-10-06" });

      expect(marcada).toEqual([["2026-10-06", "2026-10-09", false, true]]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        expect.objectContaining({ data_original: "2026-10-06", editada: true }),
      ]);
      expect(await marcasDasOcorrencias(serie.id)).toEqual([["2026-10-06", false, null, null]]);
    });

    it("responde 422 sem dataOriginal numa repetida e com dataOriginal numa avulsa", async () => {
      await esperarEntradaInvalida(
        definirNaoFeita(idAgua, { naoFeita: true }, usuario),
        "dataOriginal: dataOriginal e obrigatoria na tarefa repetida",
      );
      await esperarEntradaInvalida(
        definirNaoFeita(idTarefaD, { naoFeita: true, dataOriginal: "2026-10-06" }, usuario),
        "dataOriginal: dataOriginal nao se aplica a tarefa avulsa",
      );

      expect(await marcasDaTarefa(idTarefaD)).toEqual([null, null]);
    });

    it("responde 404 para a dataOriginal fora da regra e para a ocorrencia excluida", async () => {
      await esperarNaoEncontrada(
        definirNaoFeita(idAgua, { naoFeita: true, dataOriginal: "2026-10-13" }, usuario),
        ocorrenciaNaoEncontrada,
      );
      await esperarNaoEncontrada(
        definirNaoFeita(idCaminhada, { naoFeita: true, dataOriginal: "2026-10-01" }, usuario),
        ocorrenciaNaoEncontrada,
      );
    });

    it("responde 404 para a ocorrencia da serie de outro usuario, sem marcar", async () => {
      const serieDoOutro = await criarSerie(diariaSemFim, "2027-05-10", outroUsuario);

      await esperarNaoEncontrada(
        definirNaoFeita(serieDoOutro.id, { naoFeita: true, dataOriginal: "2027-05-10" }, usuario),
        "Tarefa nao encontrada",
      );
      expect(await marcasDasOcorrencias(serieDoOutro.id)).toEqual([]);
    });
  });

  describe("excluir", () => {
    it("apaga a tarefa", async () => {
      const id = await criarTarefaDeTeste();

      await expect(
        criarGestor().excluir(usuario, { id: String(id) }),
      ).resolves.toEqual({ alteracaoId: expect.any(Number) as number });

      await expect(
        criarGestor().buscarPorId(usuario, { id: String(id) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
    });

    it("responde 404 para inexistente e para a de outro usuario, sem apagar", async () => {
      await expect(
        criarGestor().excluir(usuario, { id: String(idInexistente) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().excluir(usuario, { id: String(idTarefaDoOutroUsuario) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.total).toBe("1");
    });

    it("esta: some so a ocorrencia pedida", async () => {
      const serie = await criarSerie(diariaVezes(5), "2027-05-10");

      await expect(
        criarGestor().excluir(
          usuario,
          { id: String(serie.id) },
          { escopo: "esta", dataOriginal: "2027-05-11" },
        ),
      ).resolves.toEqual({ alteracaoId: expect.any(Number) as number });

      const semana = await listar("2027-05-10", "2027-05-16");
      expect(
        semana.filter((o) => o.tarefaId === serie.id).map((o) => o.dataOriginal),
      ).toEqual(["2027-05-10", "2027-05-12", "2027-05-13", "2027-05-14"]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        {
          data_original: "2027-05-11",
          excluida: true,
          concluida_em: null,
          editada: false,
        },
      ]);
    });

    // Fase 22: a linha excluida nao prende a categoria da edicao.
    it("esta numa ocorrencia editada: a linha fica so excluida, sem os campos nem a categoria da edicao, e a conclusao fica", async () => {
      const serie = await criarSerie(diariaVezes(3), "2029-12-03");
      await editarSerie(serie.id, {
        escopo: "esta",
        dataOriginal: "2029-12-04",
        titulo: "Editada",
        data: "2029-12-06",
        hora: "18:00",
        categoriaId: categoriaDe(usuario, "Sono"),
      });
      await concluirOcorrencias(serie.id, "2029-12-04");

      await criarGestor().excluir(
        usuario,
        { id: String(serie.id) },
        { escopo: "esta", dataOriginal: "2029-12-04" },
      );

      expect(await linhasDeOcorrencia(serie.id)).toEqual([
        {
          data_original: "2029-12-04",
          excluida: true,
          concluida_em: new Date(agoraDoTeste),
          editada: false,
        },
      ]);
      expect(await categoriaDaLinha(serie.id, "2029-12-04")).toBeNull();
      expect(categorias(await listar("2029-12-03", "2029-12-06"), serie.id)).toEqual([
        ["2029-12-03", "2029-12-03", categoriaDe(usuario)],
        ["2029-12-05", "2029-12-05", categoriaDe(usuario)],
      ]);
    });

    it("esta numa ocorrencia nao feita: a linha fica excluida e guarda a marca, como guarda a conclusao", async () => {
      const serie = await criarSerie(diariaVezes(3), "2026-10-05", usuarioSemTarefas);
      await definirNaoFeita(serie.id, { naoFeita: true, dataOriginal: "2026-10-06" });

      await criarGestor().excluir(
        usuarioSemTarefas,
        { id: String(serie.id) },
        { escopo: "esta", dataOriginal: "2026-10-06" },
      );

      expect(await marcasDasOcorrencias(serie.id)).toEqual([
        ["2026-10-06", true, null, agoraDoTeste],
      ]);
      expect(await situacoesDe2026(serie.id, "2026-10-01", "2026-10-31")).toEqual([
        ["2026-10-05", "2026-10-05", false, false],
        ["2026-10-07", "2026-10-07", false, false],
      ]);
    });

    it("esta: excluir de novo a mesma ocorrencia responde 404", async () => {
      const serie = await criarSerie(diariaVezes(5), "2027-05-17");
      const parametros = { id: String(serie.id) };
      const consulta = { escopo: "esta", dataOriginal: "2027-05-18" };
      await criarGestor().excluir(usuario, parametros, consulta);

      await esperarNaoEncontrada(
        criarGestor().excluir(usuario, parametros, consulta),
        ocorrenciaNaoEncontrada,
      );
    });

    it("seguintes numa serie com COUNT=10 a partir da 4a ocorrencia deixa exatamente 3", async () => {
      const serie = await criarSerie(diariaVezes(10), "2027-06-01");
      const parametros = { id: String(serie.id) };
      for (const dataOriginal of ["2027-06-02", "2027-06-05"]) {
        await criarGestor().definirConclusao(usuario, parametros, {
          concluida: true,
          dataOriginal,
        });
      }

      await criarGestor(agoraDepois).excluir(usuario, parametros, {
        escopo: "seguintes",
        dataOriginal: "2027-06-04",
      });

      const junho = await listar("2027-06-01", "2027-06-30");
      expect(
        junho
          .filter((o) => o.tarefaId === serie.id)
          .map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2027-06-01", false],
        ["2027-06-02", true],
        ["2027-06-03", false],
      ]);
      const lida = await criarGestor().buscarPorId(usuario, parametros);
      expect(lida.repeticao).toEqual({
        frequencia: "diaria",
        intervalo: 1,
        termino: { tipo: "em", data: "2027-06-03" },
      });
      expect(await regraGravada(serie.id)).toBe(
        "FREQ=DAILY;INTERVAL=1;UNTIL=20270603;WKST=SU",
      );
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual([
        "2027-06-02",
      ]);
    });

    it("seguintes apaga a ocorrencia de depois do corte mesmo movida para antes dele", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-07-05");
      await gravarOcorrenciaEditada(serie.id, "2027-07-10", {
        titulo: "Movida para tras",
        descricao: "",
        data: "2027-07-06",
        hora: null,
        peso: 4,
      });

      await criarGestor().excluir(
        usuario,
        { id: String(serie.id) },
        { escopo: "seguintes", dataOriginal: "2027-07-08" },
      );

      const julho = await listar("2027-07-01", "2027-07-31");
      expect(
        julho.filter((o) => o.tarefaId === serie.id).map((o) => o.dataOriginal),
      ).toEqual(["2027-07-05", "2027-07-06", "2027-07-07"]);
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("seguintes na primeira ocorrencia apaga a serie, como todas", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-07-12");
      await criarGestor().definirConclusao(
        usuario,
        { id: String(serie.id) },
        { concluida: true, dataOriginal: "2027-07-12" },
      );

      await criarGestor().excluir(
        usuario,
        { id: String(serie.id) },
        { escopo: "seguintes", dataOriginal: "2027-07-12" },
      );

      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, { id: String(serie.id) }),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("todas apaga a serie e as linhas de ocorrencia dela", async () => {
      const serie = await criarSerie(diariaSemFim, "2027-07-19");
      await criarGestor().definirConclusao(
        usuario,
        { id: String(serie.id) },
        { concluida: true, dataOriginal: "2027-07-20" },
      );

      await criarGestor().excluir(
        usuario,
        { id: String(serie.id) },
        { escopo: "todas", dataOriginal: "2027-07-21" },
      );

      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, { id: String(serie.id) }),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("seguintes e uma transacao so: se uma escrita falha, a regra nao muda", async () => {
      const serie = await criarSerie(diariaVezes(10), "2027-08-02");
      await criarGestor().definirConclusao(
        usuario,
        { id: String(serie.id) },
        { concluida: true, dataOriginal: "2027-08-06" },
      );
      const gestor = new GestorTarefa(
        comFalhaAoApagarExcecoes(new RepositorioTarefaEmBDR(exigirPool())),
        new RepositorioCategoriaEmBDR(exigirPool()),
        new ValidadorTarefa(),
        { agora: () => new Date(agoraDoTeste) },
      );

      await expect(
        gestor.excluir(
          usuario,
          { id: String(serie.id) },
          { escopo: "seguintes", dataOriginal: "2027-08-04" },
        ),
      ).rejects.toThrow("falha plantada");

      expect(await regraGravada(serie.id)).toBe(
        "FREQ=DAILY;INTERVAL=1;COUNT=10;WKST=SU",
      );
      expect((await linhasDeOcorrencia(serie.id)).map((l) => l.data_original)).toEqual([
        "2027-08-06",
      ]);
    });

    it.each([
      ["sem escopo", { dataOriginal: "2026-10-14" }, "escopo: escopo e obrigatorio na tarefa repetida"],
      ["sem dataOriginal", { escopo: "esta" }, "dataOriginal: dataOriginal e obrigatoria na tarefa repetida"],
      ["com escopo invalido", { escopo: "algumas", dataOriginal: "2026-10-14" }, "escopo"],
      ["com escopo repetido", { escopo: ["esta", "todas"], dataOriginal: "2026-10-14" }, "escopo"],
      ["com dataOriginal fora do formato", { escopo: "esta", dataOriginal: "14/10/2026" }, "dataOriginal"],
    ])("responde 422 na repetida %s, sem excluir", async (_nome, consulta, trecho) => {
      await esperarEntradaInvalida(
        criarGestor().excluir(usuario, { id: String(idAgua) }, consulta),
        trecho,
      );

      const outubro = await listar("2026-10-14", "2026-10-14");
      expect(outubro.map((o) => o.tarefaId)).toEqual([idAgua]);
    });

    it.each([
      ["com escopo", { escopo: "todas" }, "escopo: escopo nao se aplica a tarefa avulsa"],
      ["com dataOriginal", { dataOriginal: "2026-10-06" }, "dataOriginal: dataOriginal nao se aplica a tarefa avulsa"],
    ])("responde 422 na avulsa %s, sem excluir", async (_nome, consulta, trecho) => {
      await esperarEntradaInvalida(
        criarGestor().excluir(usuario, { id: String(idTarefaD) }, consulta),
        trecho,
      );

      await expect(
        criarGestor().buscarPorId(usuario, { id: String(idTarefaD) }),
      ).resolves.toBeInstanceOf(TarefaDto);
    });

    it.each(["esta", "seguintes", "todas"])(
      "responde 404 com %s para a dataOriginal que nao e da serie",
      async (escopo) => {
        await esperarNaoEncontrada(
          criarGestor().excluir(
            usuario,
            { id: String(idAgua) },
            { escopo, dataOriginal: "2026-10-13" },
          ),
          ocorrenciaNaoEncontrada,
        );
      },
    );

    it("responde 404 para a serie de outro usuario, sem excluir", async () => {
      const serieDoOutro = await criarSerie(diariaSemFim, "2027-05-24", outroUsuario);

      await esperarNaoEncontrada(
        criarGestor().excluir(
          usuario,
          { id: String(serieDoOutro.id) },
          { escopo: "todas", dataOriginal: "2027-05-24" },
        ),
        "Tarefa nao encontrada",
      );
      await expect(
        criarGestor().buscarPorId(outroUsuario, { id: String(serieDoOutro.id) }),
      ).resolves.toBeInstanceOf(TarefaDto);
    });

    // A serie que fica sem nenhuma ocorrencia visivel (nao excluida) e apagada
    // na mesma operacao: senao a linha ficaria para sempre, sem nada na tela e
    // sem dataOriginal valida para o "todas".
    it("seguintes que deixa so ocorrencias excluidas apaga a serie", async () => {
      const serie = await criarSerie(diariaVezes(5), "2028-02-07");
      const parametros = { id: String(serie.id) };
      await criarGestor().excluir(usuario, parametros, {
        escopo: "esta",
        dataOriginal: "2028-02-07",
      });

      await criarGestor().excluir(usuario, parametros, {
        escopo: "seguintes",
        dataOriginal: "2028-02-08",
      });

      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, parametros),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("esta na ultima ocorrencia visivel de uma COUNT=3 apaga a serie, e nao antes", async () => {
      const serie = await criarSerie(diariaVezes(3), "2028-02-14");
      const parametros = { id: String(serie.id) };
      for (const dataOriginal of ["2028-02-14", "2028-02-16"]) {
        await criarGestor().excluir(usuario, parametros, {
          escopo: "esta",
          dataOriginal,
        });
      }
      const comUmaVisivel = await criarGestor().buscarPorId(usuario, parametros);

      await criarGestor().excluir(usuario, parametros, {
        escopo: "esta",
        dataOriginal: "2028-02-15",
      });

      expect(comUmaVisivel.id).toBe(serie.id);
      await esperarNaoEncontrada(
        criarGestor().buscarPorId(usuario, parametros),
        "Tarefa nao encontrada",
      );
      expect(await linhasDeOcorrencia(serie.id)).toEqual([]);
    });

    it("a ocorrencia editada conta como visivel: a serie fica", async () => {
      const serie = await criarSerie(diariaVezes(2), "2028-02-21");
      await gravarOcorrenciaEditada(serie.id, "2028-02-22", {
        titulo: "Movida",
        descricao: "",
        data: "2028-03-01",
        hora: null,
        peso: 4,
      });

      await criarGestor().excluir(
        usuario,
        { id: String(serie.id) },
        { escopo: "esta", dataOriginal: "2028-02-21" },
      );

      await expect(
        criarGestor().buscarPorId(usuario, { id: String(serie.id) }),
      ).resolves.toBeInstanceOf(TarefaDto);
    });

    it("esta numa serie sem termino nunca apaga a serie", async () => {
      const serie = await criarSerie(diariaSemFim, "2028-02-28");
      const parametros = { id: String(serie.id) };

      for (const dataOriginal of ["2028-02-28", "2028-02-29", "2028-03-01"]) {
        await criarGestor().excluir(usuario, parametros, {
          escopo: "esta",
          dataOriginal,
        });
      }

      await expect(
        criarGestor().buscarPorId(usuario, parametros),
      ).resolves.toBeInstanceOf(TarefaDto);
    });

    it("esta numa diaria ate 9999-12-31 com exclusoes responde rapido e nao apaga a serie", async () => {
      const serie = await criarSerie(
        { ...diariaSemFim, termino: { tipo: "em", data: "9999-12-31" } },
        "2028-03-06",
      );
      const parametros = { id: String(serie.id) };
      const tempos: number[] = [];

      for (const dataOriginal of ["2028-03-06", "2028-03-07", "2028-03-08"]) {
        const inicio = performance.now();
        await criarGestor().excluir(usuario, parametros, {
          escopo: "esta",
          dataOriginal,
        });
        tempos.push(performance.now() - inicio);
      }

      await expect(
        criarGestor().buscarPorId(usuario, parametros),
      ).resolves.toBeInstanceOf(TarefaDto);
      // Expandir ate o termino (~2,9 milhoes de datas) leva segundos.
      expect(Math.max(...tempos)).toBeLessThan(250);
    });
  });

  describe("listarOcorrencias", () => {
    it("devolve as tarefas do mes na ordem data, hora (nula primeiro), titulo e id", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
      });

      expect(ocorrencias.map((o) => o.tarefaId)).toEqual(idsDeOutubroEmOrdem);
      expect(ocorrencias[0]).toBeInstanceOf(Ocorrencia);
      // Mesma data, hora, titulo e tarefa: desempata a data original.
      expect(chaves(ocorrencias).slice(1, 3)).toEqual([
        [idCaminhada, "2026-09-30"],
        [idCaminhada, "2026-10-02"],
      ]);
    });

    it("devolve a forma definitiva da ocorrencia de uma avulsa", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-06",
        ate: "2026-10-06",
      });

      expect(JSON.parse(JSON.stringify(ocorrencias))).toEqual([
        {
          tarefaId: 3,
          dataOriginal: null,
          data: "2026-10-06",
          hora: null,
          horaFim: null,
          duracaoMinutos: null,
          titulo: "C",
          descricao: "ter 06, concluida",
          peso: 8,
          categoriaId: categoriaDe(usuario, "Habilidades sociais"),
          concluida: true,
          naoFeita: false,
          minutosRealizados: null,
          repetida: false,
          itemBacklogId: null,
          origemBacklog: null,
        },
        {
          tarefaId: 4,
          dataOriginal: null,
          data: "2026-10-06",
          hora: "14:00",
          horaFim: "14:30",
          duracaoMinutos: null,
          titulo: "D",
          descricao: "ter 06, pendente",
          peso: 2,
          categoriaId: categoriaDe(usuario, "Habilidades sociais"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: false,
          itemBacklogId: null,
          origemBacklog: null,
        },
      ]);
    });

    it("inclui os dois extremos do intervalo e deixa de fora os vizinhos", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-09-30",
        ate: "2026-10-01",
      });

      expect(ocorrencias.map((o) => o.tarefaId)).toEqual([16, 7]);
    });

    it("so enxerga as tarefas do proprio usuario", async () => {
      const doUsuario = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-06",
        ate: "2026-10-06",
      });
      const doOutro = await criarGestor().listarOcorrencias(outroUsuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
      });

      expect(doUsuario.map((o) => o.tarefaId)).not.toContain(
        idTarefaDoOutroUsuario,
      );
      expect(doOutro.map((o) => o.tarefaId)).toEqual([idTarefaDoOutroUsuario]);
    });

    it("devolve lista vazia quando nada cai no intervalo", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-12-01",
        ate: "2026-12-31",
      });

      expect(ocorrencias).toEqual([]);
    });

    it("aceita um dia so (de igual a ate) e o periodo maximo", async () => {
      const de = dataCivil("2026-01-01");

      await expect(
        criarGestor().listarOcorrencias(usuario, { de, ate: de }),
      ).resolves.toEqual([]);
      const noPeriodoMaximo = await criarGestor().listarOcorrencias(usuario, {
        de,
        ate: somarDias(de, 3660),
      });
      expect(noPeriodoMaximo.length).toBeGreaterThanOrEqual(
        idsDeOutubroEmOrdem.length + 2,
      );
    });

    it.each([
      ["de depois de ate", { de: "2026-10-31", ate: "2026-10-01" }],
      ["periodo de 3661 dias", { de: "2026-01-01", ate: somarDias(dataCivil("2026-01-01"), 3661) }],
      ["data inexistente", { de: "2026-02-30", ate: "2026-03-05" }],
      ["de ausente", { ate: "2026-10-31" }],
      ["ate ausente", { de: "2026-10-01" }],
      ["data fora do formato", { de: "01/10/2026", ate: "31/10/2026" }],
    ])("responde 422 para %s", async (_nome, consulta) => {
      await esperarEntradaInvalida(
        criarGestor().listarOcorrencias(usuario, consulta),
      );
    });

    it("a ocorrencia movida de 30/09 para 02/10 aparece em outubro e nao em setembro", async () => {
      const outubro = await listar("2026-10-01", "2026-10-31");
      const setembro = await listar("2026-09-01", "2026-09-30");

      expect(outubro).toContainEqual(
        expect.objectContaining({
          tarefaId: idCaminhada,
          dataOriginal: "2026-09-30",
          data: "2026-10-02",
          descricao: "Movida de 30/09",
          repetida: true,
        }),
      );
      expect(chaves(setembro)).toEqual([[16, null]]);
    });

    it("aplica as excecoes: a excluida some, a concluida vem concluida e a editada usa os proprios campos", async () => {
      const ocorrencias = await listar("2026-10-01", "2026-10-03");

      expect(JSON.parse(JSON.stringify(ocorrencias))).toEqual([
        {
          tarefaId: 7,
          dataOriginal: null,
          data: "2026-10-01",
          hora: null,
          horaFim: null,
          duracaoMinutos: null,
          titulo: "Pagar a conta de luz",
          descricao: "",
          peso: 4,
          categoriaId: categoriaDe(usuario, "FAR"),
          concluida: true,
          naoFeita: false,
          minutosRealizados: null,
          repetida: false,
          itemBacklogId: null,
          origemBacklog: null,
        },
        {
          tarefaId: idCaminhada,
          dataOriginal: "2026-09-30",
          data: "2026-10-02",
          hora: "07:00",
          horaFim: "07:30",
          duracaoMinutos: null,
          titulo: "Caminhada",
          descricao: "Movida de 30/09",
          peso: 3,
          categoriaId: categoriaDe(usuario, "Atividade física"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: true,
          itemBacklogId: null,
          origemBacklog: null,
        },
        {
          tarefaId: idCaminhada,
          dataOriginal: "2026-10-02",
          data: "2026-10-02",
          hora: "07:00",
          horaFim: "07:30",
          duracaoMinutos: null,
          titulo: "Caminhada",
          descricao: "Volta no quarteirao",
          peso: 3,
          categoriaId: categoriaDe(usuario, "Atividade física"),
          concluida: true,
          naoFeita: false,
          minutosRealizados: null,
          repetida: true,
          itemBacklogId: null,
          origemBacklog: null,
        },
        {
          tarefaId: 8,
          dataOriginal: null,
          data: "2026-10-02",
          hora: "10:00",
          horaFim: "10:30",
          duracaoMinutos: null,
          titulo: "Reuniao com a equipe",
          descricao: "Pauta: planejamento do trimestre",
          peso: 6,
          categoriaId: categoriaDe(usuario, "Habilidades sociais"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: false,
          itemBacklogId: null,
          origemBacklog: null,
        },
        {
          tarefaId: idCaminhada,
          dataOriginal: "2026-10-03",
          data: "2026-10-03",
          hora: "07:00",
          horaFim: "07:30",
          duracaoMinutos: null,
          titulo: "Caminhada",
          descricao: "Volta no quarteirao",
          peso: 3,
          categoriaId: categoriaDe(usuario, "Atividade física"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: true,
          itemBacklogId: null,
          origemBacklog: null,
        },
      ]);
      expect(ocorrencias[1]).toBeInstanceOf(Ocorrencia);
    });

    it("ordena o titulo pelo colador pt-BR, sem depender de acento", async () => {
      const dia12 = await listar("2026-10-12", "2026-10-12");

      expect(dia12.map((o) => o.titulo)).toEqual([
        "Zeta",
        "Água nas plantas",
        "Alfa",
        "Beta",
        "Repetido",
        "Repetido",
      ]);
    });

    it("expande a serie que comecou antes do intervalo e para no termino dela", async () => {
      const ocorrencias = await listar("2026-10-27", "2026-11-30");

      expect(chaves(ocorrencias)).toEqual([
        [idAgua, "2026-10-28"],
        [idFinancas, "2026-10-30"],
        [idAgua, "2026-10-30"],
        [15, null],
        [17, null],
        [idFinancas, "2026-11-27"],
      ]);
    });

    it("traz a editada cuja data nova cai no intervalo, mesmo movida para antes do inicio da serie", async () => {
      const serie = await criarSerie(diariaVezes(3), "2027-09-06");
      await gravarOcorrenciaEditada(serie.id, "2027-09-07", {
        titulo: "Adiantada",
        descricao: "Movida para agosto",
        data: "2027-08-20",
        hora: "06:15",
        horaFim: "06:45",
        peso: 9,
        categoriaId: categoriaDe(usuario, "Sono"),
      });

      const agosto = await listar("2027-08-20", "2027-08-20");
      const setembro = await listar("2027-09-06", "2027-09-08");

      expect(
        JSON.parse(JSON.stringify(agosto.filter((o) => o.tarefaId === serie.id))),
      ).toEqual([
        {
          tarefaId: serie.id,
          dataOriginal: "2027-09-07",
          data: "2027-08-20",
          hora: "06:15",
          horaFim: "06:45",
          duracaoMinutos: null,
          titulo: "Adiantada",
          descricao: "Movida para agosto",
          peso: 9,
          categoriaId: categoriaDe(usuario, "Sono"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: true,
          itemBacklogId: null,
          origemBacklog: null,
        },
      ]);
      expect(
        setembro.filter((o) => o.tarefaId === serie.id).map((o) => o.dataOriginal),
      ).toEqual(["2027-09-06", "2027-09-08"]);
    });

    it("ignora a editada excluida e a linha cuja data original nao e da serie", async () => {
      const serie = await criarSerie(diariaVezes(3), "2027-10-04");
      await gravarOcorrenciaEditada(serie.id, "2027-10-05", {
        titulo: "Editada e excluida",
        descricao: "",
        data: "2027-10-20",
        hora: null,
        peso: 4,
      });
      await exigirPool().query(
        "update ocorrencia set excluida = true where tarefa_id = $1",
        [serie.id],
      );
      await gravarOcorrenciaEditada(serie.id, "2027-10-12", {
        titulo: "Orfa",
        descricao: "",
        data: "2027-10-21",
        hora: null,
        peso: 4,
      });

      const outubro = await listar("2027-10-01", "2027-10-31");

      expect(
        outubro.filter((o) => o.tarefaId === serie.id).map((o) => o.dataOriginal),
      ).toEqual(["2027-10-04", "2027-10-06"]);
    });

    it("ignora a linha orfa de data original fora do intervalo e data nova dentro dele", async () => {
      // 3 vezes, de 25 a 27/10: 20/11 nao e ocorrencia da serie.
      const serie = await criarSerie(diariaVezes(3), "2027-10-25");
      await gravarOcorrenciaEditada(serie.id, "2027-11-20", {
        titulo: "Orfa de fora",
        descricao: "",
        data: "2027-10-29",
        hora: null,
        peso: 4,
      });

      const outubro = await listar("2027-10-01", "2027-10-31");

      expect(
        outubro.filter((o) => o.tarefaId === serie.id).map((o) => o.dataOriginal),
      ).toEqual(["2027-10-25", "2027-10-26", "2027-10-27"]);
    });

    it("nao traz as series nem as movidas de outro usuario", async () => {
      const serieDoOutro = await criarSerie(diariaVezes(2), "2027-11-01", outroUsuario);
      await gravarOcorrenciaEditada(serieDoOutro.id, "2027-11-02", {
        titulo: "Movida do outro",
        descricao: "",
        data: "2027-12-15",
        hora: null,
        peso: 4,
      });

      const doUsuario = await listar("2027-11-01", "2027-12-31");
      const doOutro = (
        await listar("2027-11-01", "2027-12-31", outroUsuario)
      ).filter((o) => o.tarefaId === serieDoOutro.id);

      expect(doUsuario.map((o) => o.tarefaId)).not.toContain(serieDoOutro.id);
      expect(chaves(doOutro)).toEqual([
        [serieDoOutro.id, "2027-11-01"],
        [serieDoOutro.id, "2027-11-02"],
      ]);
      expect(doOutro[1]?.data).toBe("2027-12-15");
    });

    // --- a vespera que atravessa a meia-noite (fase 21) ---

    it("traz a tarefa da vespera que atravessa a meia-noite, com a data dela e antes das do intervalo", async () => {
      const noite = await criarAvulsaDoUsuario3("Noite de sono", "2026-10-05", "23:00", "07:00");
      await criarAvulsaDoUsuario3("Antes da meia-noite", "2026-10-05", "22:00", "23:30");
      await criarAvulsaDoUsuario3("Ate a meia-noite", "2026-10-05", "23:00", "00:00");
      await criarAvulsaDoUsuario3("Antevespera", "2026-10-04", "23:00", "07:00");
      const doDia = await criarAvulsaDoUsuario3("Do dia", "2026-10-06", "06:00");

      const ocorrencias = await listar("2026-10-06", "2026-10-06", usuarioSemTarefas);

      expect(chaves(ocorrencias)).toEqual([
        [noite, null],
        [doDia, null],
      ]);
      expect(ocorrencias[0]).toBeInstanceOf(Ocorrencia);
      expect(JSON.parse(JSON.stringify(ocorrencias[0]))).toEqual({
        tarefaId: noite,
        dataOriginal: null,
        data: "2026-10-05",
        hora: "23:00",
        horaFim: "07:00",
        duracaoMinutos: null,
        titulo: "Noite de sono",
        descricao: "",
        peso: 5,
        categoriaId: categoriaDe(usuarioSemTarefas),
        concluida: false,
        naoFeita: false,
        minutosRealizados: null,
        repetida: false,
        itemBacklogId: null,
        origemBacklog: null,
      });
    });

    it("traz a ocorrencia da vespera de uma serie, inclusive a movida para a vespera", async () => {
      const { tarefa: serie } = await criarGestor().criar(usuarioSemTarefas, {
        categoriaId: categoriaDe(usuarioSemTarefas),
        titulo: "Plantao",
        data: "2026-10-03",
        hora: "23:30",
        horaFim: "00:45",
        repeticao: diariaVezes(5),
      });
      // A de 07/10 vai para a vespera de 06/10, das 21:00 as 02:00.
      await criarGestor().editar(
        usuarioSemTarefas,
        { id: String(serie.id) },
        { escopo: "esta", dataOriginal: "2026-10-07", data: "2026-10-05", hora: "21:00", horaFim: "02:00" },
      );

      const ocorrencias = await listar("2026-10-06", "2026-10-06", usuarioSemTarefas);

      expect(
        ocorrencias.map((o) => [o.dataOriginal, o.data, o.hora, o.horaFim]),
      ).toEqual([
        ["2026-10-07", "2026-10-05", "21:00", "02:00"],
        ["2026-10-05", "2026-10-05", "23:30", "00:45"],
        ["2026-10-06", "2026-10-06", "23:30", "00:45"],
      ]);
    });

    it("nao traz a ocorrencia da vespera que atravessa a meia-noite e foi excluida com esta", async () => {
      const id = await criarPlantao();
      await criarGestor().excluir(
        usuarioSemTarefas,
        { id: String(id) },
        { escopo: "esta", dataOriginal: "2026-10-05" },
      );

      const ocorrencias = await listar("2026-10-06", "2026-10-06", usuarioSemTarefas);

      expect(chaves(ocorrencias)).toEqual([[id, "2026-10-06"]]);
    });

    it("nao traz a ocorrencia da vespera que atravessa a meia-noite e foi movida com esta para fora do intervalo", async () => {
      const id = await criarPlantao();
      await editarPlantao(id, { escopo: "esta", dataOriginal: "2026-10-05", data: "2026-10-09" });

      const ocorrencias = await listar("2026-10-06", "2026-10-06", usuarioSemTarefas);

      expect(chaves(ocorrencias)).toEqual([[id, "2026-10-06"]]);
    });

    it("a ocorrencia da vespera movida com esta para dentro do intervalo vem com a data nova", async () => {
      const id = await criarPlantao();
      await editarPlantao(id, { escopo: "esta", dataOriginal: "2026-10-05", data: "2026-10-06" });

      const ocorrencias = await listar("2026-10-06", "2026-10-06", usuarioSemTarefas);

      expect(ocorrencias.map((o) => [o.dataOriginal, o.data, o.hora, o.horaFim])).toEqual([
        ["2026-10-05", "2026-10-06", "23:30", "00:45"],
        ["2026-10-06", "2026-10-06", "23:30", "00:45"],
      ]);
    });

    it("com o intervalo a partir de 0001-01-01, nao procura vespera", async () => {
      expect(await listar("0001-01-01", "0001-01-02")).toEqual([]);
    });
  });
});
