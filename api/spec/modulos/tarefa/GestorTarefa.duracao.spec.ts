import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { GestorAlteracao } from "../../../src/modulos/alteracao/GestorAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../../../src/modulos/alteracao/RepositorioAlteracaoEmBDR.js";
import { ValidadorAlteracao } from "../../../src/modulos/alteracao/ValidadorAlteracao.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { type ResultadoTarefa } from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "./categoriasDaMassa.js";

// A duracao da tarefa de dia inteiro (v3.2, fase 53): o campo, a validacao, o
// caminho entre a faixa e a grade (`resolverHorario`), os escopos e o
// desfazer. As tarefas daqui ficam em 2028, longe de qualquer listagem
// ancorada na massa; cada teste olha so as dele.

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario = 1;
const agoraDoTeste = "2028-01-10T15:00:00.000Z";
const agoraDoDesfazer = "2028-01-10T15:00:05.000Z";

const diariaVezes = (ocorrencias: number): Record<string, unknown> => ({
  frequencia: "diaria",
  intervalo: 1,
  termino: { tipo: "apos", ocorrencias },
});

/** `[dataOriginal, data, hora, horaFim, duracaoMinutos]` de cada ocorrencia. */
type Retrato = [string | null, string, string | null, string | null, number | null];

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

  function exigirPool(): Pool {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return pool;
  }

  function criarGestor(): GestorTarefa {
    const relogio: Relogio = { agora: () => new Date(agoraDoTeste) };

    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogio,
    );
  }

  async function desfazer(resultado: { alteracaoId: number }): Promise<void> {
    const relogio: Relogio = { agora: () => new Date(agoraDoDesfazer) };
    await new GestorAlteracao(
      new RepositorioAlteracaoEmBDR(exigirPool()),
      new ValidadorAlteracao(),
      relogio,
    ).desfazer(usuario, { id: String(resultado.alteracaoId) });
  }

  async function criar(corpo: Record<string, unknown>): Promise<ResultadoTarefa> {
    return criarGestor().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Estudar",
      ...corpo,
    });
  }

  async function editar(id: number, corpo: Record<string, unknown>): Promise<ResultadoTarefa> {
    return criarGestor().editar(usuario, { id: String(id) }, corpo);
  }

  /** As ocorrencias da tarefa no intervalo, como `GET /ocorrencias` as da. */
  async function retratoDe(id: number, de: string, ate: string): Promise<Retrato[]> {
    const ocorrencias = await criarGestor().listarOcorrencias(usuario, { de, ate });
    return ocorrencias
      .filter((o) => o.tarefaId === id)
      .map((o) => [o.dataOriginal, o.data, o.hora, o.horaFim, o.duracaoMinutos]);
  }

  /** `duracao_minutos` gravada na linha de `tarefa`. */
  async function duracaoGravada(id: number): Promise<number | null | undefined> {
    const { rows } = await exigirPool().query<{ duracao_minutos: number | null }>(
      "select duracao_minutos from tarefa where id = $1",
      [id],
    );
    return rows[0]?.duracao_minutos;
  }

  async function totalDeTarefas(): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from tarefa",
    );
    return Number(rows[0]?.total);
  }

  async function mensagensDe(promessa: Promise<unknown>): Promise<string[]> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    expect((erro as EntradaInvalidaException).status).toBe(422);
    return (erro as EntradaInvalidaException).mensagens;
  }

  describe("criar", () => {
    it("cria a de dia inteiro com duracaoMinutos e a devolve no buscarPorId e na ocorrencia", async () => {
      const { tarefa } = await criar({ data: "2028-02-01", duracaoMinutos: 120 });

      expect(tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: 120 }),
      );
      expect(await criarGestor().buscarPorId(usuario, { id: String(tarefa.id) })).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: 120 }),
      );
      expect(await retratoDe(tarefa.id, "2028-02-01", "2028-02-01")).toEqual([
        [null, "2028-02-01", null, null, 120],
      ]);
      expect(await duracaoGravada(tarefa.id)).toBe(120);
    });

    it("sem o campo, a duracao e nula, na de dia inteiro e na com hora", async () => {
      const diaInteiro = await criar({ data: "2028-02-02" });
      const comHora = await criar({ data: "2028-02-02", hora: "09:00" });
      const comHoraENulo = await criar({ data: "2028-02-02", hora: "09:00", duracaoMinutos: null });

      expect(diaInteiro.tarefa).toEqual(expect.objectContaining({ hora: null, duracaoMinutos: null }));
      expect(comHora.tarefa).toEqual(
        expect.objectContaining({ hora: "09:00", horaFim: "10:00", duracaoMinutos: null }),
      );
      expect(comHoraENulo.tarefa).toEqual(
        expect.objectContaining({ hora: "09:00", horaFim: "10:00", duracaoMinutos: null }),
      );
      expect(await retratoDe(diaInteiro.tarefa.id, "2028-02-02", "2028-02-02")).toEqual([
        [null, "2028-02-02", null, null, null],
      ]);
    });

    it("aceita de 1 a 1439 minutos", async () => {
      const um = await criar({ data: "2028-02-03", duracaoMinutos: 1 });
      const quaseUmDia = await criar({ data: "2028-02-03", duracaoMinutos: 1439 });

      expect(um.tarefa.duracaoMinutos).toBe(1);
      expect(quaseUmDia.tarefa.duracaoMinutos).toBe(1439);
    });

    it.each<[string, Record<string, unknown>, string]>([
      ["com hora", { hora: "09:00", duracaoMinutos: 60 }, "duracaoMinutos: duracaoMinutos so existe sem hora"],
      ["com hora e termino", { hora: "09:00", horaFim: "11:00", duracaoMinutos: 120 }, "duracaoMinutos: duracaoMinutos so existe sem hora"],
      ["zero", { duracaoMinutos: 0 }, "duracaoMinutos: duracaoMinutos deve ser maior que zero"],
      ["negativa", { duracaoMinutos: -30 }, "duracaoMinutos: duracaoMinutos deve ser maior que zero"],
      ["de 1440", { duracaoMinutos: 1440 }, "duracaoMinutos: duracaoMinutos deve ser no maximo 1439"],
      ["nao inteira", { duracaoMinutos: 90.5 }, "duracaoMinutos: duracaoMinutos deve ser um numero inteiro"],
      ["em texto", { duracaoMinutos: "120" }, "duracaoMinutos: duracaoMinutos deve ser um numero"],
    ])("responde 422 para a duracao %s, sem criar nada", async (_nome, corpo, mensagem) => {
      const antes = await totalDeTarefas();

      expect(await mensagensDe(criar({ data: "2028-02-04", ...corpo }))).toEqual([mensagem]);
      expect(await totalDeTarefas()).toBe(antes);
    });

    it("a serie de dia inteiro leva a duracao a todas as ocorrencias", async () => {
      const { tarefa } = await criar({
        data: "2028-02-07",
        duracaoMinutos: 45,
        repeticao: diariaVezes(2),
      });

      expect(tarefa.duracaoMinutos).toBe(45);
      expect(await retratoDe(tarefa.id, "2028-02-07", "2028-02-08")).toEqual([
        ["2028-02-07", "2028-02-07", null, null, 45],
        ["2028-02-08", "2028-02-08", null, null, 45],
      ]);
    });
  });

  describe("editar", () => {
    it("levar a de 14:00 a 16:30 para a faixa guarda 150 minutos, e traze-la de volta para as 09:00 da 09:00 a 11:30, sem a coluna", async () => {
      const { tarefa } = await criar({ data: "2028-03-01", hora: "14:00", horaFim: "16:30" });

      const naFaixa = await editar(tarefa.id, { hora: null });

      expect(naFaixa.tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: 150 }),
      );
      expect(await duracaoGravada(tarefa.id)).toBe(150);

      const naGrade = await editar(tarefa.id, { hora: "09:00" });

      expect(naGrade.tarefa).toEqual(
        expect.objectContaining({ hora: "09:00", horaFim: "11:30", duracaoMinutos: null }),
      );
      expect(await duracaoGravada(tarefa.id)).toBeNull();
    });

    it("a de dia inteiro sem duracao movida para as 09:00 fica de 09:00 a 10:00", async () => {
      const { tarefa } = await criar({ data: "2028-03-02" });

      const movida = await editar(tarefa.id, { hora: "09:00" });

      expect(movida.tarefa).toEqual(
        expect.objectContaining({ hora: "09:00", horaFim: "10:00", duracaoMinutos: null }),
      );
    });

    it("hora nula com duracaoMinutos nulo leva a faixa sem duracao, e com um numero, com ele", async () => {
      const semDuracao = await criar({ data: "2028-03-03", hora: "14:00", horaFim: "16:30" });
      const comOutra = await criar({ data: "2028-03-03", hora: "14:00", horaFim: "16:30" });

      const tirada = await editar(semDuracao.tarefa.id, { hora: null, duracaoMinutos: null });
      const trocada = await editar(comOutra.tarefa.id, { hora: null, duracaoMinutos: 45 });

      expect(tirada.tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: null }),
      );
      expect(trocada.tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: 45 }),
      );
    });

    it("hora nula numa que ja e de dia inteiro mantem a duracao dela", async () => {
      const { tarefa } = await criar({ data: "2028-03-06", duracaoMinutos: 120 });

      const resultado = await editar(tarefa.id, { hora: null });

      expect(resultado.tarefa.duracaoMinutos).toBe(120);
    });

    it("so a duracao muda a de dia inteiro, e nula a tira", async () => {
      const { tarefa } = await criar({ data: "2028-03-07" });

      const posta = await editar(tarefa.id, { duracaoMinutos: 90 });
      expect(posta.tarefa).toEqual(expect.objectContaining({ hora: null, duracaoMinutos: 90 }));

      const tirada = await editar(tarefa.id, { duracaoMinutos: null });
      expect(tirada.tarefa).toEqual(expect.objectContaining({ hora: null, duracaoMinutos: null }));
    });

    it("a duracao numa tarefa com hora responde 422, sem mudar nada", async () => {
      const { tarefa } = await criar({ data: "2028-03-08", hora: "14:00", horaFim: "16:30" });

      expect(await mensagensDe(editar(tarefa.id, { duracaoMinutos: 60 }))).toEqual([
        "duracaoMinutos: duracaoMinutos so existe sem hora",
      ]);
      expect(await mensagensDe(editar(tarefa.id, { hora: "09:00", duracaoMinutos: 60 }))).toEqual([
        "duracaoMinutos: duracaoMinutos so existe sem hora",
      ]);
      expect(await criarGestor().buscarPorId(usuario, { id: String(tarefa.id) })).toEqual(
        expect.objectContaining({ hora: "14:00", horaFim: "16:30", duracaoMinutos: null }),
      );
    });

    it("hora e termino numa de dia inteiro com duracao valem como vieram, e a coluna fica nula", async () => {
      const { tarefa } = await criar({ data: "2028-03-09", duracaoMinutos: 120 });

      const resultado = await editar(tarefa.id, { hora: "08:00", horaFim: "08:45" });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ hora: "08:00", horaFim: "08:45", duracaoMinutos: null }),
      );
      expect(await duracaoGravada(tarefa.id)).toBeNull();
    });

    it("mudar outro campo, ou so a data, mantem a duracao", async () => {
      const { tarefa } = await criar({ data: "2028-03-10", duracaoMinutos: 75 });

      const renomeada = await editar(tarefa.id, { titulo: "Estudar mais" });
      const movida = await editar(tarefa.id, { data: "2028-03-13" });

      expect(renomeada.tarefa.duracaoMinutos).toBe(75);
      expect(movida.tarefa).toEqual(
        expect.objectContaining({ data: "2028-03-13", hora: null, duracaoMinutos: 75 }),
      );
    });

    it.each<[string, unknown, string]>([
      ["zero", 0, "duracaoMinutos: duracaoMinutos deve ser maior que zero"],
      ["de 1440", 1440, "duracaoMinutos: duracaoMinutos deve ser no maximo 1439"],
    ])("responde 422 para a duracao %s, sem mudar nada", async (_nome, duracaoMinutos, mensagem) => {
      const { tarefa } = await criar({ data: "2028-03-14", duracaoMinutos: 30 });

      expect(await mensagensDe(editar(tarefa.id, { duracaoMinutos }))).toEqual([mensagem]);
      expect(await duracaoGravada(tarefa.id)).toBe(30);
    });

    // --- os escopos (design 3.1): a duracao anda como o termino ---

    it("esta: a duracao vale so na ocorrencia, e o desfazer a tira", async () => {
      const { tarefa } = await criar({ data: "2028-04-03", repeticao: diariaVezes(3) });

      const resultado = await editar(tarefa.id, {
        escopo: "esta",
        dataOriginal: "2028-04-04",
        duracaoMinutos: 45,
      });

      expect(await retratoDe(tarefa.id, "2028-04-03", "2028-04-05")).toEqual([
        ["2028-04-03", "2028-04-03", null, null, null],
        ["2028-04-04", "2028-04-04", null, null, 45],
        ["2028-04-05", "2028-04-05", null, null, null],
      ]);
      expect(await duracaoGravada(tarefa.id)).toBeNull();

      await desfazer(resultado);

      expect(await retratoDe(tarefa.id, "2028-04-03", "2028-04-05")).toEqual([
        ["2028-04-03", "2028-04-03", null, null, null],
        ["2028-04-04", "2028-04-04", null, null, null],
        ["2028-04-05", "2028-04-05", null, null, null],
      ]);
    });

    it("esta: levar a ocorrencia para a faixa guarda a duracao dela, e voltar a grade a usa", async () => {
      const { tarefa } = await criar({
        data: "2028-04-10",
        hora: "14:00",
        horaFim: "16:30",
        repeticao: diariaVezes(2),
      });

      await editar(tarefa.id, { escopo: "esta", dataOriginal: "2028-04-11", hora: null });

      expect(await retratoDe(tarefa.id, "2028-04-10", "2028-04-11")).toEqual([
        ["2028-04-10", "2028-04-10", "14:00", "16:30", null],
        ["2028-04-11", "2028-04-11", null, null, 150],
      ]);

      await editar(tarefa.id, { escopo: "esta", dataOriginal: "2028-04-11", hora: "09:00" });

      expect(await retratoDe(tarefa.id, "2028-04-10", "2028-04-11")).toEqual([
        ["2028-04-10", "2028-04-10", "14:00", "16:30", null],
        ["2028-04-11", "2028-04-11", "09:00", "11:30", null],
      ]);
    });

    it("seguintes: a serie nova leva a duracao, a original fica como estava, e o desfazer devolve", async () => {
      const { tarefa } = await criar({
        data: "2028-04-17",
        duracaoMinutos: 60,
        repeticao: diariaVezes(4),
      });

      const resultado = await editar(tarefa.id, {
        escopo: "seguintes",
        dataOriginal: "2028-04-19",
        duracaoMinutos: 90,
      });

      expect(resultado.tarefa.id).not.toBe(tarefa.id);
      expect(resultado.tarefa.duracaoMinutos).toBe(90);
      expect(await retratoDe(tarefa.id, "2028-04-17", "2028-04-20")).toEqual([
        ["2028-04-17", "2028-04-17", null, null, 60],
        ["2028-04-18", "2028-04-18", null, null, 60],
      ]);
      expect(await retratoDe(resultado.tarefa.id, "2028-04-17", "2028-04-20")).toEqual([
        ["2028-04-19", "2028-04-19", null, null, 90],
        ["2028-04-20", "2028-04-20", null, null, 90],
      ]);

      await desfazer(resultado);

      expect(await retratoDe(tarefa.id, "2028-04-17", "2028-04-20")).toEqual([
        ["2028-04-17", "2028-04-17", null, null, 60],
        ["2028-04-18", "2028-04-18", null, null, 60],
        ["2028-04-19", "2028-04-19", null, null, 60],
        ["2028-04-20", "2028-04-20", null, null, 60],
      ]);
    });

    it("todas: a serie inteira muda, a edicao da ocorrencia sai, e o desfazer devolve", async () => {
      const { tarefa } = await criar({
        data: "2028-04-24",
        duracaoMinutos: 60,
        repeticao: diariaVezes(3),
      });
      await editar(tarefa.id, { escopo: "esta", dataOriginal: "2028-04-25", duracaoMinutos: 20 });

      const resultado = await editar(tarefa.id, {
        escopo: "todas",
        dataOriginal: "2028-04-26",
        duracaoMinutos: 30,
      });

      expect(resultado.tarefa.duracaoMinutos).toBe(30);
      expect(await retratoDe(tarefa.id, "2028-04-24", "2028-04-26")).toEqual([
        ["2028-04-24", "2028-04-24", null, null, 30],
        ["2028-04-25", "2028-04-25", null, null, 30],
        ["2028-04-26", "2028-04-26", null, null, 30],
      ]);

      await desfazer(resultado);

      expect(await retratoDe(tarefa.id, "2028-04-24", "2028-04-26")).toEqual([
        ["2028-04-24", "2028-04-24", null, null, 60],
        ["2028-04-25", "2028-04-25", null, null, 20],
        ["2028-04-26", "2028-04-26", null, null, 60],
      ]);
    });

    it("todas: levar para a faixa guarda a duracao da ocorrencia arrastada", async () => {
      const { tarefa } = await criar({
        data: "2028-05-01",
        hora: "09:00",
        repeticao: diariaVezes(2),
      });
      await editar(tarefa.id, {
        escopo: "esta",
        dataOriginal: "2028-05-02",
        hora: "14:00",
        horaFim: "16:30",
      });

      await editar(tarefa.id, { escopo: "todas", dataOriginal: "2028-05-02", hora: null });

      expect(await retratoDe(tarefa.id, "2028-05-01", "2028-05-02")).toEqual([
        ["2028-05-01", "2028-05-01", null, null, 150],
        ["2028-05-02", "2028-05-02", null, null, 150],
      ]);
    });

    it("todas: da faixa para a grade, o termino e a hora mais a duracao da serie", async () => {
      const { tarefa } = await criar({
        data: "2028-05-08",
        duracaoMinutos: 120,
        repeticao: diariaVezes(2),
      });

      await editar(tarefa.id, { escopo: "todas", dataOriginal: "2028-05-08", hora: "07:00" });

      expect(await retratoDe(tarefa.id, "2028-05-08", "2028-05-09")).toEqual([
        ["2028-05-08", "2028-05-08", "07:00", "09:00", null],
        ["2028-05-09", "2028-05-09", "07:00", "09:00", null],
      ]);
      expect(await duracaoGravada(tarefa.id)).toBeNull();
    });

    it("por a repeticao numa avulsa com duracao, e tira-la depois, levam a duracao junto", async () => {
      const { tarefa } = await criar({ data: "2028-05-15", duracaoMinutos: 100 });

      const serie = await editar(tarefa.id, { repeticao: diariaVezes(2) });

      expect(serie.tarefa.duracaoMinutos).toBe(100);
      expect(await retratoDe(tarefa.id, "2028-05-15", "2028-05-16")).toEqual([
        ["2028-05-15", "2028-05-15", null, null, 100],
        ["2028-05-16", "2028-05-16", null, null, 100],
      ]);

      const avulsa = await editar(tarefa.id, {
        escopo: "todas",
        dataOriginal: "2028-05-15",
        repeticao: null,
      });

      expect(avulsa.tarefa).toEqual(
        expect.objectContaining({ repeticao: null, hora: null, duracaoMinutos: 100 }),
      );
    });

    it("seguintes sem repeticao: a avulsa que nasce da ocorrencia leva a duracao", async () => {
      const { tarefa } = await criar({
        data: "2028-05-22",
        duracaoMinutos: 50,
        repeticao: diariaVezes(3),
      });

      const resultado = await editar(tarefa.id, {
        escopo: "seguintes",
        dataOriginal: "2028-05-23",
        repeticao: null,
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ repeticao: null, data: "2028-05-23", duracaoMinutos: 50 }),
      );
    });
  });

  describe("excluir", () => {
    it("esta numa ocorrencia editada com duracao tira a duracao da linha, com a edicao", async () => {
      const { tarefa } = await criar({ data: "2028-06-05", repeticao: diariaVezes(3) });
      await editar(tarefa.id, { escopo: "esta", dataOriginal: "2028-06-06", duracaoMinutos: 40 });

      await criarGestor().excluir(
        usuario,
        { id: String(tarefa.id) },
        { escopo: "esta", dataOriginal: "2028-06-06" },
      );

      const { rows } = await exigirPool().query<{
        excluida: boolean;
        editada: boolean;
        duracao_minutos: number | null;
      }>(
        `select excluida, editada, duracao_minutos from ocorrencia
         where tarefa_id = $1 and data_original = '2028-06-06'`,
        [tarefa.id],
      );
      expect(rows).toEqual([{ excluida: true, editada: false, duracao_minutos: null }]);
    });
  });
});
