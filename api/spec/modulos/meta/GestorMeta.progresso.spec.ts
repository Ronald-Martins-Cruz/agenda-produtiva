import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { GestorMeta } from "../../../src/modulos/meta/GestorMeta.js";
import {
  MetaComProgresso,
  MetaDaSemana,
  type Progresso,
  type Veredito,
} from "../../../src/modulos/meta/ProgressoMeta.js";
import { RepositorioMetaEmBDR } from "../../../src/modulos/meta/RepositorioMetaEmBDR.js";
import { ValidadorMeta } from "../../../src/modulos/meta/ValidadorMeta.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const agoraDoTeste = "2026-11-04T15:00:00.000Z";

// Os usuarios 3 e 4 da massa nao tem tarefa nenhuma, so a lista inicial de
// categorias (`007-categorias.sql`, doze ids seguidos por usuario): este spec
// cria as tarefas de cada cenario. O 3 lista; o 4, as metas da semana.
const usuario3 = 3;
const sono3 = 26;
const atividadeFisica3 = 28;
const far3 = 30;
const concursos3 = 35;
const usuario4 = 4;
const far4 = 42;

// 01/11/2026 e um domingo. O agora das consultas e quarta, 04/11, as 10:00: o
// periodo se julga pelo dia, e conta o que ja terminou no agora.
const hoje = "2026-11-04";
const hora = "10:00";

type DadosTarefa = {
  usuarioId: number;
  categoriaId: number;
  data: string;
  peso?: number;
  horario?: [string, string];
  duracaoMinutos?: number;
  concluida?: boolean;
  naoFeita?: boolean;
  minutosRealizados?: number;
  regra?: string;
};

const p = (
  de: string,
  ate: string,
  valor: number,
  numero: number | null,
  veredito: Veredito,
): Progresso => ({ de: de as Progresso["de"], ate: ate as Progresso["ate"], valor, numero, veredito });

describe("GestorMeta", () => {
  let pool: Pool | undefined;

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

  function criarGestor(): GestorMeta {
    const relogio: Relogio = { agora: () => new Date(agoraDoTeste) };

    return new GestorMeta(
      new RepositorioMetaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new RepositorioTarefaEmBDR(exigirPool()),
      new ValidadorMeta(),
      relogio,
    );
  }

  async function criarMeta(
    usuarioId: number,
    corpo: Record<string, unknown>,
    hojeDaCriacao = hoje,
  ): Promise<number> {
    const meta = await criarGestor().criar(usuarioId, { hoje: hojeDaCriacao }, corpo);
    return meta.id;
  }

  async function inserirTarefa(dados: DadosTarefa): Promise<number> {
    const [hora = null, horaFim = null] = dados.horario ?? [];
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa
         (usuario_id, titulo, data, hora, hora_fim, duracao_minutos, peso, regra,
          concluida_em, nao_feita_em, minutos_realizados, categoria_id)
       values ($1, 'Tarefa da meta', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       returning id`,
      [
        dados.usuarioId,
        dados.data,
        hora,
        horaFim,
        dados.duracaoMinutos ?? null,
        dados.peso ?? 1,
        dados.regra ?? null,
        dados.concluida ? agoraDoTeste : null,
        dados.naoFeita ? agoraDoTeste : null,
        dados.minutosRealizados ?? null,
        dados.categoriaId,
      ],
    );
    return Number(rows[0]?.id);
  }

  async function concluirOcorrencia(tarefaId: number, dataOriginal: string): Promise<void> {
    await exigirPool().query(
      "insert into ocorrencia (tarefa_id, data_original, concluida_em) values ($1, $2, $3)",
      [tarefaId, dataOriginal, agoraDoTeste],
    );
  }

  async function listar(
    usuarioId: number,
    hojeDaConsulta = hoje,
    horaDaConsulta = hora,
  ): Promise<MetaComProgresso[]> {
    return criarGestor().listar(usuarioId, { hoje: hojeDaConsulta, hora: horaDaConsulta });
  }

  async function esperarEntradaInvalida(
    promessa: Promise<unknown>,
    mensagens: string[],
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (falha: unknown) => falha,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    expect((erro as EntradaInvalidaException).status).toBe(422);
    expect((erro as EntradaInvalidaException).mensagens).toEqual(mensagens);
  }

  describe("listar", () => {
    it("exige o hoje e a hora do navegador", async () => {
      await esperarEntradaInvalida(criarGestor().listar(usuario3, {}), [
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      await esperarEntradaInvalida(criarGestor().listar(usuario3, { hoje }), [
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      await esperarEntradaInvalida(criarGestor().listar(usuario3, { hoje, hora: "24:00" }), [
        "hora: hora deve estar no formato HH:mm",
      ]);
    });

    it("Atividade fisica (escopo 3.1): as concluidas da tarefa e da ocorrencia, com o tempo realizado; a Nao fiz nao e uma vez, e so conta na produtividade quando termina", async () => {
      const vezes = await criarMeta(usuario3, {
        categoriaId: atividadeFisica3,
        medida: "vezes",
        periodo: "semanal",
        valor: 3,
      });
      const produtividade = await criarMeta(usuario3, {
        categoriaId: atividadeFisica3,
        medida: "produtividade",
        periodo: "semanal",
        valor: 50,
      });
      const horas = await criarMeta(usuario3, {
        categoriaId: atividadeFisica3,
        medida: "horas",
        periodo: "semanal",
        valor: 60,
      });
      // seg 02/11: Corrida (30 min) e Alongamento, a primeira de uma serie de
      // tres dias, concluidas; qua 04/11: Corrida em 20 de 40 min; sex 06/11:
      // Musculacao "Nao fiz". O Alongamento de 03 e 04/11 fica pendente.
      await inserirTarefa({
        usuarioId: usuario3,
        categoriaId: atividadeFisica3,
        data: "2026-11-02",
        peso: 3,
        horario: ["07:00", "07:30"],
        concluida: true,
      });
      const alongamento = await inserirTarefa({
        usuarioId: usuario3,
        categoriaId: atividadeFisica3,
        data: "2026-11-02",
        peso: 2,
        regra: "FREQ=DAILY;INTERVAL=1;COUNT=3;WKST=SU",
      });
      await concluirOcorrencia(alongamento, "2026-11-02");
      await inserirTarefa({
        usuarioId: usuario3,
        categoriaId: atividadeFisica3,
        data: "2026-11-04",
        peso: 3,
        horario: ["07:00", "07:40"],
        concluida: true,
        minutosRealizados: 20,
      });
      await inserirTarefa({
        usuarioId: usuario3,
        categoriaId: atividadeFisica3,
        data: "2026-11-06",
        peso: 4,
        horario: ["18:00", "19:00"],
        naoFeita: true,
      });
      await inserirTarefa({ usuarioId: usuario3, categoriaId: far3, data: "2026-11-03", concluida: true });

      // As 19:00 de sexta, a Musculacao "Nao fiz" (18:00 - 19:00) acabou de
      // terminar; o resto da semana ate sexta tambem ja terminou.
      const metas = await listar(usuario3, "2026-11-06", "19:00");
      const as10h = await listar(usuario3, "2026-11-06", "10:00");

      const doId = (id: number) => metas.find((meta) => meta.id === id);
      expect(doId(vezes)).toBeInstanceOf(MetaComProgresso);
      expect(doId(vezes)).toEqual({
        id: vezes,
        categoriaId: atividadeFisica3,
        medida: "vezes",
        periodo: "semanal",
        de: "2026-11-01",
        ate: null,
        valores: [{ desde: "2026-11-01", valor: 3 }],
        situacao: "em_andamento",
        periodoAtual: p("2026-11-01", "2026-11-07", 3, 3, "atingida"),
        historico: [],
      });
      // Contam 3 + 2 + 2 + 2 + 3 + 4 = 16 pontos; concluidos 3 + 2 + 1,5 = 6,5: 40%.
      expect(doId(produtividade)?.periodoAtual).toEqual(
        p("2026-11-01", "2026-11-07", 50, 40, "em_andamento"),
      );
      // As 10:00, a Musculacao ainda nao terminou: contam 12, e os 6,5 dao 54%.
      expect(as10h.find((meta) => meta.id === produtividade)?.periodoAtual).toEqual(
        p("2026-11-01", "2026-11-07", 50, 54, "em_andamento"),
      );
      // 30 min da primeira Corrida e os 20 realizados da segunda.
      expect(doId(horas)?.periodoAtual).toEqual(p("2026-11-01", "2026-11-07", 60, 50, "em_andamento"));
    });

    it("concluir depois uma atrasada de uma semana passada muda o veredito dela: o resultado nao se guarda", async () => {
      const meta = await criarMeta(
        usuario3,
        { categoriaId: sono3, medida: "vezes", periodo: "semanal", valor: 1 },
        "2026-10-28",
      );
      const atrasada = await inserirTarefa({ usuarioId: usuario3, categoriaId: sono3, data: "2026-10-27" });

      const antes = (await listar(usuario3)).find((m) => m.id === meta);
      await exigirPool().query("update tarefa set concluida_em = $2 where id = $1", [
        atrasada,
        agoraDoTeste,
      ]);
      const depois = (await listar(usuario3)).find((m) => m.id === meta);

      expect(antes?.historico).toEqual([p("2026-10-25", "2026-10-31", 1, 0, "nao_atingida")]);
      expect(depois?.historico).toEqual([p("2026-10-25", "2026-10-31", 1, 1, "atingida")]);
    });

    it("uma semanal com mais de PERIODO_MAXIMO_DIAS de historico traz todas as semanas, lidas em pedacos", async () => {
      const meta = await criarMeta(
        usuario3,
        { categoriaId: concursos3, medida: "vezes", periodo: "semanal", valor: 1 },
        "2015-01-07",
      );
      // O primeiro pedaco vai de 04/01/2015 a 11/01/2025 (3660 dias depois); o
      // segundo comeca em 12/01/2025. Uma concluida em cada ponta dos dois.
      for (const data of ["2015-01-05", "2025-01-11", "2025-01-12", "2026-11-03"]) {
        await inserirTarefa({ usuarioId: usuario3, categoriaId: concursos3, data, concluida: true });
      }

      const resultado = (await listar(usuario3)).find((m) => m.id === meta);

      // De 04/01/2015 a 31/10/2026: 4319 dias, 617 semanas.
      expect(resultado?.historico).toHaveLength(617);
      expect(resultado?.periodoAtual).toEqual(p("2026-11-01", "2026-11-07", 1, 1, "atingida"));
      expect(resultado?.historico.filter((h) => h.veredito === "atingida")).toEqual([
        p("2025-01-12", "2025-01-18", 1, 1, "atingida"),
        p("2025-01-05", "2025-01-11", 1, 1, "atingida"),
        p("2015-01-04", "2015-01-10", 1, 1, "atingida"),
      ]);
      expect(resultado?.historico[0]).toEqual(p("2026-10-25", "2026-10-31", 1, 0, "nao_atingida"));
    });
  });

  describe("daSemana", () => {
    it("exige uma data, o hoje e a hora do navegador", async () => {
      await esperarEntradaInvalida(criarGestor().daSemana(usuario4, {}), [
        "data: data deve ser uma data no formato AAAA-MM-DD",
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      await esperarEntradaInvalida(
        criarGestor().daSemana(usuario4, { data: "2026-02-30", hoje, hora }),
        ["data: data deve ser uma data valida no formato AAAA-MM-DD"],
      );
      await esperarEntradaInvalida(
        criarGestor().daSemana(usuario4, { data: "2026-11-03", hoje, hora: "18h" }),
        ["hora: hora deve estar no formato HH:mm"],
      );
    });

    it("antes da criacao a semanal nao entra; dentro da fixa, o numero do periodo inteiro; numa semana futura, futura com o valor dela", async () => {
      const fixa = await criarMeta(usuario4, {
        categoriaId: far4,
        medida: "vezes",
        periodo: "fixo",
        valor: 5,
        de: "2026-10-01",
        ate: "2026-12-31",
      });
      const semanal = await criarMeta(usuario4, {
        categoriaId: far4,
        medida: "vezes",
        periodo: "semanal",
        valor: 2,
      });
      await criarGestor().editar(usuario4, { id: String(semanal) }, { hoje: "2026-11-18" }, { valor: 3 });
      for (const data of ["2026-10-06", "2026-10-28", "2026-11-03", "2026-11-20"]) {
        await inserirTarefa({ usuarioId: usuario4, categoriaId: far4, data, concluida: true });
      }
      // A fixa conta o periodo inteiro, mas so o que ja terminou: a de 20/11,
      // concluida e futura, ainda nao (3 de 5).
      const fixaInteira = p("2026-10-01", "2026-12-31", 5, 3, "em_andamento");
      const daSemana = (data: string) => criarGestor().daSemana(usuario4, { data, hoje, hora });

      const anterior = await daSemana("2026-10-28");
      const atual = await daSemana("2026-11-03");
      const futura = await daSemana("2026-11-18");

      expect(anterior).toHaveLength(1);
      expect(anterior[0]).toBeInstanceOf(MetaDaSemana);
      expect(anterior[0]).toEqual({
        id: fixa,
        categoriaId: far4,
        medida: "vezes",
        periodo: "fixo",
        de: "2026-10-01",
        ate: "2026-12-31",
        valores: [{ desde: "2026-10-01", valor: 5 }],
        progresso: fixaInteira,
      });
      expect(atual.map((m) => [m.id, m.progresso])).toEqual([
        [semanal, p("2026-11-01", "2026-11-07", 2, 1, "em_andamento")],
        [fixa, fixaInteira],
      ]);
      // Na semana futura, a concluida de 20/11 ainda nao terminou: 0 de 3.
      expect(futura.map((m) => [m.id, m.progresso])).toEqual([
        [semanal, p("2026-11-15", "2026-11-21", 3, 0, "futura")],
        [fixa, fixaInteira],
      ]);
    });

    it("conta so o que ja terminou na hora do navegador: a concluida das 14:00 as 14:30 entra as 14:30", async () => {
      const fixa = await criarMeta(usuario4, {
        categoriaId: far4,
        medida: "vezes",
        periodo: "fixo",
        valor: 1,
        de: "2027-01-03",
        ate: "2027-01-09",
      });
      await inserirTarefa({
        usuarioId: usuario4,
        categoriaId: far4,
        data: "2027-01-05",
        horario: ["14:00", "14:30"],
        concluida: true,
      });
      const progresso = async (horaDoAgora: string) =>
        (await criarGestor().daSemana(usuario4, { data: "2027-01-05", hoje: "2027-01-05", hora: horaDoAgora }))
          .find((m) => m.id === fixa)?.progresso;

      expect(await progresso("14:29")).toEqual(p("2027-01-03", "2027-01-09", 1, 0, "em_andamento"));
      expect(await progresso("14:30")).toEqual(p("2027-01-03", "2027-01-09", 1, 1, "atingida"));
    });
  });
});
