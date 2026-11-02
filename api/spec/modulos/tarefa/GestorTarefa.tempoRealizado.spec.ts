import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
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

// O tempo realizado (v3.2, fase 55): a rota de corrigir, o que o apaga, o
// caminho nos escopos e o desfazer. As tarefas daqui ficam em 2028, longe de
// qualquer listagem ancorada na massa; cada teste olha so as dele.

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario = 1;
const outroUsuario = 2;
const agoraDoTeste = "2028-01-10T15:00:00.000Z";
const agoraDoDesfazer = "2028-01-10T15:00:05.000Z";

const SO_CONCLUIDA = "minutos: o tempo realizado so existe na tarefa concluida";
const SO_COM_DURACAO = "minutos: o tempo realizado so existe na tarefa com duracao";

const diariaVezes = (ocorrencias: number): Record<string, unknown> => ({
  frequencia: "diaria",
  intervalo: 1,
  termino: { tipo: "apos", ocorrencias },
});

/** `[dataOriginal, data, concluida, minutosRealizados]` de cada ocorrencia. */
type Retrato = [string | null, string, boolean, number | null];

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

  /** Uma tarefa das 09:00 as 10:00 (60 min), salvo o que `corpo` mudar. */
  async function criar(corpo: Record<string, unknown>): Promise<ResultadoTarefa> {
    return criarGestor().criar(usuario, {
      categoriaId: categoriaDe(usuario),
      titulo: "Estudar",
      hora: "09:00",
      horaFim: "10:00",
      ...corpo,
    });
  }

  async function editar(id: number, corpo: Record<string, unknown>): Promise<ResultadoTarefa> {
    return criarGestor().editar(usuario, { id: String(id) }, corpo);
  }

  async function concluir(id: number, dataOriginal?: string): Promise<ResultadoTarefa> {
    return criarGestor().definirConclusao(usuario, { id: String(id) }, { concluida: true, dataOriginal });
  }

  async function tempo(
    id: number,
    minutos: unknown,
    dataOriginal?: string,
  ): Promise<ResultadoTarefa> {
    return criarGestor().definirTempoRealizado(
      usuario,
      { id: String(id) },
      { minutos, dataOriginal },
    );
  }

  /** As ocorrencias da tarefa no intervalo, como `GET /ocorrencias` as da. */
  async function retratoDe(id: number, de: string, ate: string): Promise<Retrato[]> {
    const ocorrencias = await criarGestor().listarOcorrencias(usuario, { de, ate });
    return ocorrencias
      .filter((o) => o.tarefaId === id)
      .map((o) => [o.dataOriginal, o.data, o.concluida, o.minutosRealizados]);
  }

  /** `minutos_realizados` gravado na linha de `tarefa`. */
  async function tempoGravado(id: number): Promise<number | null | undefined> {
    const { rows } = await exigirPool().query<{ minutos_realizados: number | null }>(
      "select minutos_realizados from tarefa where id = $1",
      [id],
    );
    return rows[0]?.minutos_realizados;
  }

  async function totalDeAlteracoes(): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from alteracao where usuario_id = $1",
      [usuario],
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

  /** Uma serie diaria das 09:00 as 10:00, de 06 a 10/03/2028, com a 07/03 concluida em 50 min. */
  async function serieComTempo(): Promise<number> {
    const { tarefa } = await criar({ data: "2028-03-06", repeticao: diariaVezes(5) });
    await concluir(tarefa.id, "2028-03-07");
    await tempo(tarefa.id, 50, "2028-03-07");
    return tarefa.id;
  }

  describe("definirTempoRealizado", () => {
    it("corrige o tempo da avulsa concluida e volta ao planejado com nulo", async () => {
      const { tarefa } = await criar({ data: "2028-02-01" });
      await concluir(tarefa.id);

      const corrigida = await tempo(tarefa.id, 50);

      expect(corrigida.tarefa).toEqual(
        expect.objectContaining({ id: tarefa.id, concluida: true, minutosRealizados: 50 }),
      );
      expect(corrigida.alteracaoId).toEqual(expect.any(Number));
      expect(await retratoDe(tarefa.id, "2028-02-01", "2028-02-01")).toEqual([
        [null, "2028-02-01", true, 50],
      ]);

      const planejada = await tempo(tarefa.id, null);

      expect(planejada.tarefa.minutosRealizados).toBeNull();
      expect(await tempoGravado(tarefa.id)).toBeNull();
    });

    it("aceita de 1 a 1439 minutos, mais ou menos que o planejado", async () => {
      const { tarefa } = await criar({ data: "2028-02-02" });
      await concluir(tarefa.id);

      expect((await tempo(tarefa.id, 1)).tarefa.minutosRealizados).toBe(1);
      expect((await tempo(tarefa.id, 1439)).tarefa.minutosRealizados).toBe(1439);
    });

    it("desfazer a correcao devolve o tempo de antes", async () => {
      const { tarefa } = await criar({ data: "2028-02-03" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 40);

      await desfazer(await tempo(tarefa.id, 70));

      expect(await tempoGravado(tarefa.id)).toBe(40);
    });

    it("recusa a pendente e a nao feita, sem gravar nada", async () => {
      const { tarefa: pendente } = await criar({ data: "2028-02-04" });
      const { tarefa: naoFeita } = await criar({ data: "2028-02-04" });
      await criarGestor().definirNaoFeita(usuario, { id: String(naoFeita.id) }, { naoFeita: true });
      const antes = await totalDeAlteracoes();

      expect(await mensagensDe(tempo(pendente.id, 50))).toEqual([SO_CONCLUIDA]);
      expect(await mensagensDe(tempo(pendente.id, null))).toEqual([SO_CONCLUIDA]);
      expect(await mensagensDe(tempo(naoFeita.id, 50))).toEqual([SO_CONCLUIDA]);
      expect(await totalDeAlteracoes()).toBe(antes);
    });

    it("recusa a de dia inteiro sem duracao e aceita a com duracao", async () => {
      const { tarefa: semDuracao } = await criar({ data: "2028-02-05", hora: null, horaFim: null });
      const { tarefa: comDuracao } = await criar({
        data: "2028-02-05",
        hora: null,
        horaFim: null,
        duracaoMinutos: 120,
      });
      await concluir(semDuracao.id);
      await concluir(comDuracao.id);

      expect(await mensagensDe(tempo(semDuracao.id, 50))).toEqual([SO_COM_DURACAO]);
      expect((await tempo(comDuracao.id, 90)).tarefa.minutosRealizados).toBe(90);
    });

    it("recusa minutos fora de 1 a 1439, que nao sao inteiros ou que nao vieram", async () => {
      const { tarefa } = await criar({ data: "2028-02-06" });
      await concluir(tarefa.id);
      const id = { id: String(tarefa.id) };

      expect(await mensagensDe(tempo(tarefa.id, 0))).toEqual(["minutos: minutos deve ser maior que zero"]);
      expect(await mensagensDe(tempo(tarefa.id, 1440))).toEqual([
        "minutos: minutos deve ser no maximo 1439",
      ]);
      expect(await mensagensDe(tempo(tarefa.id, 50.5))).toEqual([
        "minutos: minutos deve ser um numero inteiro",
      ]);
      expect(await mensagensDe(tempo(tarefa.id, "50"))).toEqual([
        "minutos: minutos deve ser um numero ou nulo",
      ]);
      expect(await mensagensDe(criarGestor().definirTempoRealizado(usuario, id, {}))).toEqual([
        "minutos: minutos deve ser um numero ou nulo",
      ]);
      expect(await mensagensDe(criarGestor().definirTempoRealizado(usuario, id, "50"))).toEqual([
        "Dados do tempo realizado devem formar um objeto",
      ]);
      expect(await tempoGravado(tarefa.id)).toBeNull();
    });

    it("responde 404 para a tarefa de outro usuario, e o id vem antes do corpo", async () => {
      const { tarefa } = await criar({ data: "2028-02-07" });
      await concluir(tarefa.id);

      await expect(
        criarGestor().definirTempoRealizado(outroUsuario, { id: String(tarefa.id) }, { minutos: 50 }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      expect(
        await mensagensDe(criarGestor().definirTempoRealizado(usuario, { id: "x" }, { minutos: "x" })),
      ).toEqual(["id: id deve ser um numero"]);
    });

    it("na avulsa, recusa a dataOriginal", async () => {
      const { tarefa } = await criar({ data: "2028-02-08" });
      await concluir(tarefa.id);

      expect(await mensagensDe(tempo(tarefa.id, 50, "2028-02-08"))).toEqual([
        "dataOriginal: dataOriginal nao se aplica a tarefa avulsa",
      ]);
    });

    it("na repetida, vale so na ocorrencia da dataOriginal, que e obrigatoria", async () => {
      const id = await serieComTempo();

      expect(await retratoDe(id, "2028-03-06", "2028-03-08")).toEqual([
        ["2028-03-06", "2028-03-06", false, null],
        ["2028-03-07", "2028-03-07", true, 50],
        ["2028-03-08", "2028-03-08", false, null],
      ]);
      expect(await mensagensDe(tempo(id, 50))).toEqual([
        "dataOriginal: dataOriginal e obrigatoria na tarefa repetida",
      ]);
      expect(await mensagensDe(tempo(id, 50, "2028-03-08"))).toEqual([SO_CONCLUIDA]);
      await expect(tempo(id, 50, "2028-03-20")).rejects.toBeInstanceOf(NaoEncontradoException);
    });

    it("na repetida, desfazer a correcao devolve o tempo da ocorrencia", async () => {
      const id = await serieComTempo();

      await desfazer(await tempo(id, null, "2028-03-07"));

      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", true, 50],
      ]);
    });

    it("na repetida, a ocorrencia editada sem duracao recusa o tempo", async () => {
      const { tarefa } = await criar({ data: "2028-03-13", repeticao: diariaVezes(3) });
      await editar(tarefa.id, {
        escopo: "esta",
        dataOriginal: "2028-03-14",
        hora: null,
        duracaoMinutos: null,
      });
      await concluir(tarefa.id, "2028-03-14");

      expect(await mensagensDe(tempo(tarefa.id, 50, "2028-03-14"))).toEqual([SO_COM_DURACAO]);
    });
  });

  describe("definirConclusao", () => {
    it("desmarcar a avulsa apaga o tempo, e desfazer o devolve", async () => {
      const { tarefa } = await criar({ data: "2028-04-03" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 45);

      const desmarcada = await criarGestor().definirConclusao(
        usuario,
        { id: String(tarefa.id) },
        { concluida: false },
      );

      expect(desmarcada.tarefa).toEqual(
        expect.objectContaining({ concluida: false, minutosRealizados: null }),
      );
      await desfazer(desmarcada);
      expect(await tempoGravado(tarefa.id)).toBe(45);
    });

    it("concluir de novo a concluida mantem o tempo", async () => {
      const { tarefa } = await criar({ data: "2028-04-04" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 45);

      expect((await concluir(tarefa.id)).tarefa.minutosRealizados).toBe(45);
    });

    it("desmarcar a ocorrencia apaga o tempo dela, e desfazer o devolve", async () => {
      const id = await serieComTempo();

      const desmarcada = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: false, dataOriginal: "2028-03-07" },
      );

      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", false, null],
      ]);
      await desfazer(desmarcada);
      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", true, 50],
      ]);
    });
  });

  describe("definirNaoFeita", () => {
    it("marcar nao fiz na avulsa concluida apaga o tempo, e desfazer o devolve", async () => {
      const { tarefa } = await criar({ data: "2028-04-05" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 30);

      const marcada = await criarGestor().definirNaoFeita(
        usuario,
        { id: String(tarefa.id) },
        { naoFeita: true },
      );

      expect(marcada.tarefa).toEqual(
        expect.objectContaining({ concluida: false, naoFeita: true, minutosRealizados: null }),
      );
      await desfazer(marcada);
      expect(await tempoGravado(tarefa.id)).toBe(30);
    });

    it("marcar nao fiz na ocorrencia concluida apaga o tempo dela, e desfazer o devolve", async () => {
      const id = await serieComTempo();

      const marcada = await criarGestor().definirNaoFeita(
        usuario,
        { id: String(id) },
        { naoFeita: true, dataOriginal: "2028-03-07" },
      );

      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", false, null],
      ]);
      await desfazer(marcada);
      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", true, 50],
      ]);
    });
  });

  describe("editar", () => {
    it("mudar a duracao planejada ou mover a avulsa mantem o tempo", async () => {
      const { tarefa } = await criar({ data: "2028-05-01" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 50);

      await editar(tarefa.id, { horaFim: "13:00" });
      const movida = await editar(tarefa.id, { data: "2028-05-02", hora: "15:00" });

      expect(movida.tarefa).toEqual(
        expect.objectContaining({ data: "2028-05-02", hora: "15:00", minutosRealizados: 50 }),
      );
    });

    it("levar a avulsa a faixa guarda a duracao e o tempo; tirar a duracao apaga o tempo, e desfazer o devolve", async () => {
      const { tarefa } = await criar({ data: "2028-05-03" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 50);

      const naFaixa = await editar(tarefa.id, { hora: null });
      expect(naFaixa.tarefa).toEqual(
        expect.objectContaining({ duracaoMinutos: 60, minutosRealizados: 50 }),
      );

      const semDuracao = await editar(tarefa.id, { duracaoMinutos: null });

      expect(semDuracao.tarefa).toEqual(
        expect.objectContaining({ concluida: true, duracaoMinutos: null, minutosRealizados: null }),
      );
      await desfazer(semDuracao);
      expect(await tempoGravado(tarefa.id)).toBe(50);
    });

    it("esta: mover a ocorrencia leva o tempo; tirar a duracao dela o apaga", async () => {
      const id = await serieComTempo();

      await editar(id, { escopo: "esta", dataOriginal: "2028-03-07", data: "2028-03-12", hora: "14:00" });
      expect(await retratoDe(id, "2028-03-12", "2028-03-12")).toEqual([
        ["2028-03-07", "2028-03-12", true, 50],
      ]);

      await editar(id, {
        escopo: "esta",
        dataOriginal: "2028-03-07",
        hora: null,
        duracaoMinutos: null,
      });
      expect(await retratoDe(id, "2028-03-12", "2028-03-12")).toEqual([
        ["2028-03-07", "2028-03-12", true, null],
      ]);
    });

    it("seguintes: o tempo passa para a serie nova, com a data andando", async () => {
      const id = await serieComTempo();

      const { tarefa: nova } = await editar(id, {
        escopo: "seguintes",
        dataOriginal: "2028-03-07",
        data: "2028-03-09",
      });

      expect(nova.id).not.toBe(id);
      expect(await retratoDe(nova.id, "2028-03-09", "2028-03-10")).toEqual([
        ["2028-03-09", "2028-03-09", true, 50],
        ["2028-03-10", "2028-03-10", false, null],
      ]);
    });

    it("todas: o tempo anda d dias com a conclusao", async () => {
      const id = await serieComTempo();

      await editar(id, { escopo: "todas", dataOriginal: "2028-03-07", data: "2028-03-08" });

      expect(await retratoDe(id, "2028-03-07", "2028-03-09")).toEqual([
        ["2028-03-07", "2028-03-07", false, null],
        ["2028-03-08", "2028-03-08", true, 50],
        ["2028-03-09", "2028-03-09", false, null],
      ]);
    });

    it("todas: levar a serie a faixa com a duracao mantem o tempo; sem duracao, o apaga", async () => {
      const id = await serieComTempo();

      await editar(id, { escopo: "todas", dataOriginal: "2028-03-07", hora: null });
      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", true, 50],
      ]);

      await editar(id, { escopo: "todas", dataOriginal: "2028-03-07", duracaoMinutos: null });
      expect(await retratoDe(id, "2028-03-07", "2028-03-07")).toEqual([
        ["2028-03-07", "2028-03-07", true, null],
      ]);
    });

    it("todas: a edicao descartada que deixa a ocorrencia sem duracao apaga o tempo dela", async () => {
      // A serie e de dia inteiro sem duracao; so a ocorrencia de 21/03 ganhou
      // hora com "Esta tarefa", e foi concluida em 40 min.
      const { tarefa } = await criar({
        data: "2028-03-20",
        hora: null,
        horaFim: null,
        repeticao: diariaVezes(3),
      });
      await editar(tarefa.id, { escopo: "esta", dataOriginal: "2028-03-21", hora: "09:00" });
      await concluir(tarefa.id, "2028-03-21");
      await tempo(tarefa.id, 40, "2028-03-21");

      await editar(tarefa.id, { escopo: "todas", dataOriginal: "2028-03-20", titulo: "Ler" });

      expect(await retratoDe(tarefa.id, "2028-03-21", "2028-03-21")).toEqual([
        ["2028-03-21", "2028-03-21", true, null],
      ]);
    });

    it("tirar a repeticao com todas: a avulsa nasce com o tempo da primeira ocorrencia", async () => {
      const { tarefa } = await criar({ data: "2028-03-27", repeticao: diariaVezes(3) });
      await concluir(tarefa.id, "2028-03-27");
      await tempo(tarefa.id, 35, "2028-03-27");

      const { tarefa: avulsa } = await editar(tarefa.id, {
        escopo: "todas",
        dataOriginal: "2028-03-28",
        repeticao: null,
      });

      expect(avulsa).toEqual(
        expect.objectContaining({ repeticao: null, concluida: true, minutosRealizados: 35 }),
      );
    });

    it("tirar a repeticao com seguintes: a avulsa nasce com o tempo da ocorrencia", async () => {
      const id = await serieComTempo();

      const { tarefa: avulsa } = await editar(id, {
        escopo: "seguintes",
        dataOriginal: "2028-03-07",
        repeticao: null,
      });

      expect(avulsa).toEqual(
        expect.objectContaining({ data: "2028-03-07", concluida: true, minutosRealizados: 50 }),
      );
    });

    it("tirar a repeticao e a duracao juntas: a avulsa nasce concluida, sem tempo", async () => {
      const id = await serieComTempo();

      const { tarefa: avulsa } = await editar(id, {
        escopo: "seguintes",
        dataOriginal: "2028-03-07",
        repeticao: null,
        hora: null,
        duracaoMinutos: null,
      });

      expect(avulsa).toEqual(expect.objectContaining({ concluida: true, minutosRealizados: null }));
    });

    it("por repeticao numa avulsa com tempo: a primeira ocorrencia nasce com ele", async () => {
      const { tarefa } = await criar({ data: "2028-04-10" });
      await concluir(tarefa.id);
      await tempo(tarefa.id, 25);

      const { tarefa: serie } = await editar(tarefa.id, { repeticao: diariaVezes(2) });

      expect(serie.minutosRealizados).toBeNull();
      expect(await tempoGravado(tarefa.id)).toBeNull();
      expect(await retratoDe(tarefa.id, "2028-04-10", "2028-04-11")).toEqual([
        ["2028-04-10", "2028-04-10", true, 25],
        ["2028-04-11", "2028-04-11", false, null],
      ]);
    });
  });

  describe("excluir", () => {
    it("esta: a linha da ocorrencia excluida guarda o tempo, como guarda a conclusao", async () => {
      const id = await serieComTempo();

      await criarGestor().excluir(usuario, { id: String(id) }, { escopo: "esta", dataOriginal: "2028-03-07" });

      const { rows } = await exigirPool().query<{ excluida: boolean; minutos_realizados: number | null }>(
        "select excluida, minutos_realizados from ocorrencia where tarefa_id = $1 and data_original = '2028-03-07'",
        [id],
      );
      expect(rows).toEqual([{ excluida: true, minutos_realizados: 50 }]);
    });
  });
});
