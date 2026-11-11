import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { GestorProdutividade } from "../../../src/modulos/produtividade/GestorProdutividade.js";
import { ValidadorProdutividade } from "../../../src/modulos/produtividade/ValidadorProdutividade.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "../tarefa/categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");

// Ancorado na massa de api/sql/teste/010-tarefas.sql e 020-series.sql
// (usuario 1; o agora e terca, 06/10/2026, as 10:00, o relogio do E2E). Ver
// os handoffs 02 e 04. Conta o que ja terminou no agora (design 4.1, 2): a
// com hora no termino, a sem hora no fim do dia dela.
const usuario = 1;
const outroUsuario = 2;
/** Sem tarefa na massa: os testes que escrevem usam este. */
const usuarioSemTarefas = 3;
const hoje = "2026-10-06";
const hora = "10:00";
/** Exemplo do design 4.1. */
const semana = { de: "2026-10-04", ate: "2026-10-10", hoje, hora };
/** A quarta, a 00:00: tudo o que e de terca (a C, a D, a 100 do usuario 2) ja terminou. */
const quarta = { hoje: "2026-10-07", hora: "00:00" };
/** A sexta, a 00:00: a semana ate a F (qui 08) ja terminou. */
const sexta = { hoje: "2026-10-09", hora: "00:00" };
/** Fase 33: a B (seg 05, peso 3, atrasada) e a F (qui 08, peso 10, futura). */
const idTarefaB = 2;
const idTarefaF = 6;

type Consulta = { de?: unknown; ate?: unknown; hoje?: unknown; hora?: unknown };

describe("GestorProdutividade", () => {
  let pool: Pool | undefined;
  let categoriaDe: CategoriaDe = categoriasNaoLidas;

  beforeAll(async () => {
    const env = carregarEnv();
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

  function criarGestor(): GestorProdutividade {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return new GestorProdutividade(
      new RepositorioTarefaEmBDR(pool),
      new ValidadorProdutividade(),
    );
  }

  function criarGestorTarefa(agoraIso: string): GestorTarefa {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    const relogio: Relogio = { agora: () => new Date(agoraIso) };
    return new GestorTarefa(
      new RepositorioTarefaEmBDR(pool),
      new RepositorioCategoriaEmBDR(pool),
      new ValidadorTarefa(),
      relogio,
    );
  }

  /**
   * Fase 21, usuario 3: "Noite de sono" de 23:00 a 07:00 em 05/10 (peso 7,
   * concluida), que atravessa a meia-noite para 06/10, e "Do dia" em 06/10
   * (peso 2, pendente). `GET /ocorrencias` de 06/10 traz as duas; a
   * produtividade conta a noite so no dia do inicio.
   */
  async function criarNoiteQueAtravessa(): Promise<void> {
    const gestorTarefa = criarGestorTarefa("2026-10-06T08:00:00.000Z");
    const { tarefa } = await gestorTarefa.criar(usuarioSemTarefas, {
      categoriaId: categoriaDe(usuarioSemTarefas),
      titulo: "Noite de sono",
      data: "2026-10-05",
      hora: "23:00",
      horaFim: "07:00",
      peso: 7,
    });
    await gestorTarefa.definirConclusao(
      usuarioSemTarefas,
      { id: String(tarefa.id) },
      { concluida: true },
    );
    await gestorTarefa.criar(usuarioSemTarefas, {
      categoriaId: categoriaDe(usuarioSemTarefas),
      titulo: "Do dia",
      data: "2026-10-06",
      hora: "10:00",
      peso: 2,
    });
    const lista = await gestorTarefa.listarOcorrencias(usuarioSemTarefas, {
      de: "2026-10-06",
      ate: "2026-10-06",
    });
    expect(lista.map((o) => [o.titulo, o.data])).toEqual([
      ["Noite de sono", "2026-10-05"],
      ["Do dia", "2026-10-06"],
    ]);
  }

  async function apagarTarefasDoUsuario3(): Promise<void> {
    await pool?.query("delete from tarefa where usuario_id = $1", [usuarioSemTarefas]);
  }

  async function mensagensDe(promessa: Promise<unknown>): Promise<string[]> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    const excecao = erro as EntradaInvalidaException;
    expect(excecao.status).toBe(422);
    return excecao.mensagens;
  }

  describe("doPeriodo", () => {
    it("da 5 de 8, 62%, na semana do exemplo do design 4.1, as 10:00 de terca", async () => {
      // So a A (concluida) e a B terminaram: a C e sem hora (termina no fim da
      // terca), a D termina as 14:30, e a E e a F sao futuras.
      expect(await criarGestor().doPeriodo(usuario, semana)).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
    });

    it("a hora muda o resultado: a D entra as 14:30, a C na quarta e a E na quinta", async () => {
      const gestor = criarGestor();
      const as = (dia: string, horaDoAgora: string) =>
        gestor.doPeriodo(usuario, { ...semana, hoje: dia, hora: horaDoAgora });

      expect(await as("2026-10-06", "14:29")).toEqual({ pontosConcluidos: 5, pontosTotais: 8, percentual: 62 });
      expect(await as("2026-10-06", "14:30")).toEqual({ pontosConcluidos: 5, pontosTotais: 10, percentual: 50 });
      expect(await as("2026-10-07", "00:00")).toEqual({ pontosConcluidos: 13, pontosTotais: 18, percentual: 72 });
      expect(await as("2026-10-08", "00:00")).toEqual({ pontosConcluidos: 18, pontosTotais: 23, percentual: 78 });
    });

    it("a F (futura) marcada nao fiz so conta quando termina: deixa a terca em 62% e leva a sexta a 54%; a B (atrasada), deixa em 62%", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: true });
        const comF = await criarGestor().doPeriodo(usuario, semana);
        const comFNaSexta = await criarGestor().doPeriodo(usuario, { ...semana, ...sexta });
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: false });
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaB) }, { naoFeita: true });
        const comB = await criarGestor().doPeriodo(usuario, semana);

        // O "Nao fiz" nao muda a conta: a F so entra quando o dia dela acaba.
        expect(comF).toEqual({ pontosConcluidos: 5, pontosTotais: 8, percentual: 62 });
        expect(comFNaSexta).toEqual({ pontosConcluidos: 18, pontosTotais: 33, percentual: 54 });
        expect(comB).toEqual({ pontosConcluidos: 5, pontosTotais: 8, percentual: 62 });
      } finally {
        for (const id of [idTarefaF, idTarefaB]) {
          await gestorTarefa.definirNaoFeita(usuario, { id: String(id) }, { naoFeita: false });
        }
      }
    });

    it("a ocorrencia futura nao feita de uma serie so conta quando termina", async () => {
      // 26 a 31/10: a Agua (21) em 26, 28 e 30/10 (08:00 - 08:30, peso 2),
      // pendentes e futuras; as Financas (22) em 30/10 e a 15 em 31/10, tambem.
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      const periodo = { de: "2026-10-26", ate: "2026-10-31", hoje, hora };
      const antes = await criarGestor().doPeriodo(usuario, periodo);
      try {
        await gestorTarefa.definirNaoFeita(
          usuario,
          { id: "21" },
          { naoFeita: true, dataOriginal: "2026-10-28" },
        );

        expect(antes).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
        // Em 06/10, a nao feita de 28/10 continua de fora, como a pendente.
        expect(await criarGestor().doPeriodo(usuario, periodo)).toEqual(antes);
        // Em 28/10, as 08:29, so a Agua de 26/10 terminou; as 08:30, a de 28/10 tambem.
        expect(
          await criarGestor().doPeriodo(usuario, { ...periodo, hoje: "2026-10-28", hora: "08:29" }),
        ).toEqual({ pontosConcluidos: 0, pontosTotais: 2, percentual: 0 });
        expect(
          await criarGestor().doPeriodo(usuario, { ...periodo, hoje: "2026-10-28", hora: "08:30" }),
        ).toEqual({ pontosConcluidos: 0, pontosTotais: 4, percentual: 0 });
      } finally {
        await gestorTarefa.definirNaoFeita(
          usuario,
          { id: "21" },
          { naoFeita: false, dataOriginal: "2026-10-28" },
        );
      }
    });

    it("periodo sem tarefas da percentual nulo", async () => {
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-12-01", ate: "2026-12-31", hoje, hora }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("periodo todo futuro e pendente da percentual nulo", async () => {
      // Novembro: a 17 (01/11) e a serie 22 (27/11), as duas pendentes.
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-11-01", ate: "2026-11-30", hoje, hora }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("periodo futuro com uma concluida da percentual nulo: nada nele terminou", async () => {
      // 19 a 25/10: a 14 (20/10, 15:00 - 15:30, peso 9) concluida; a serie 21
      // em 19, 21 e 23 (08:00 - 08:30, peso 2), pendente.
      const periodo = { de: "2026-10-19", ate: "2026-10-25", hoje, hora };

      expect(await criarGestor().doPeriodo(usuario, periodo)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
      // Em 20/10, as 15:30: a Agua de 19/10 e a 14, que acabou de terminar.
      expect(
        await criarGestor().doPeriodo(usuario, { ...periodo, hoje: "2026-10-20", hora: "15:30" }),
      ).toEqual({ pontosConcluidos: 9, pontosTotais: 11, percentual: 81 });
    });

    it("a atrasada concluida depois conta no periodo dela", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-01T12:00:00.000Z");
      const { tarefa } = await gestorTarefa.criar(usuarioSemTarefas, {
        categoriaId: categoriaDe(usuarioSemTarefas),
        titulo: "Atrasada",
        data: "2026-10-01",
        peso: 4,
      });
      const dia = { de: "2026-10-01", ate: "2026-10-01", hoje, hora };

      expect(await criarGestor().doPeriodo(usuarioSemTarefas, dia)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 4,
        percentual: 0,
      });

      await criarGestorTarefa("2026-10-06T12:00:00.000Z").definirConclusao(
        usuarioSemTarefas,
        { id: String(tarefa.id) },
        { concluida: true },
      );

      expect(await criarGestor().doPeriodo(usuarioSemTarefas, dia)).toEqual({
        pontosConcluidos: 4,
        pontosTotais: 4,
        percentual: 100,
      });
    });

    it("a ocorrencia excluida nao conta", async () => {
      // 01/10: a 7 (peso 4) concluida; a Caminhada de 01/10 (peso 3) foi excluida.
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-10-01", ate: "2026-10-01", hoje, hora }),
      ).toEqual({ pontosConcluidos: 4, pontosTotais: 4, percentual: 100 });
    });

    it("a ocorrencia movida conta no dia novo, nao no original", async () => {
      const gestor = criarGestor();

      // 30/09: so a 16 (peso 5); a Caminhada de 30/09 foi movida para 02/10.
      expect(
        await gestor.doPeriodo(usuario, { de: "2026-09-30", ate: "2026-09-30", hoje, hora }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 5, percentual: 0 });
      // 02/10: a 8 (6), a Caminhada do dia (3, concluida) e a movida de 30/09 (3).
      expect(
        await gestor.doPeriodo(usuario, { de: "2026-10-02", ate: "2026-10-02", hoje, hora }),
      ).toEqual({ pontosConcluidos: 3, pontosTotais: 12, percentual: 25 });
    });

    it("a tarefa que atravessa a meia-noite conta so no dia do inicio, nao no dia seguinte", async () => {
      await criarNoiteQueAtravessa();
      try {
        // Na quarta, a 00:00, as duas ja terminaram (o "Do dia" as 11:00 de terca).
        expect(
          await criarGestor().doPeriodo(usuarioSemTarefas, { de: "2026-10-06", ate: "2026-10-06", ...quarta }),
        ).toEqual({ pontosConcluidos: 0, pontosTotais: 2, percentual: 0 });
        expect(
          await criarGestor().doPeriodo(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-05", ...quarta }),
        ).toEqual({ pontosConcluidos: 7, pontosTotais: 7, percentual: 100 });
      } finally {
        await apagarTarefasDoUsuario3();
      }
    });

    it("o mes de outubro conta so o que ja terminou: nem as futuras concluidas nem as pendentes", async () => {
      // As 10:00 de 06/10: a 7 (4, concluida), a Caminhada de 02/10 (3,
      // concluida), a movida para 02/10 (3), a Reuniao (6), a Caminhada de 03/10
      // (3), a A (5, concluida) e a B (3). A C e a D, de hoje, ainda nao; a E e
      // a 14, concluidas e futuras, tambem nao.
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-10-01", ate: "2026-10-31", hoje, hora }),
      ).toEqual({ pontosConcluidos: 12, pontosTotais: 27, percentual: 44 });
    });

    it("o mes de outubro nao conta 30/09 nem 01/11", async () => {
      // Com hoje em 15/11, tudo de outubro conta: 114 pontos, sem a 16 (30/09) e a 17 (01/11).
      expect(
        await criarGestor().doPeriodo(usuario, {
          de: "2026-10-01",
          ate: "2026-10-31",
          hoje: "2026-11-15",
          hora,
        }),
      ).toEqual({ pontosConcluidos: 34, pontosTotais: 114, percentual: 29 });
    });

    it("conta so as tarefas do usuario", async () => {
      // Na quarta, a 00:00, a 100 do usuario 2 (terca, sem hora) ja terminou.
      expect(await criarGestor().doPeriodo(outroUsuario, { ...semana, ...quarta })).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 5,
        percentual: 0,
      });
    });

    it("aceita hoje fora do periodo", async () => {
      const gestor = criarGestor();

      // Antes do periodo, nada nele terminou, nem as concluidas.
      expect(await gestor.doPeriodo(usuario, { ...semana, hoje: "2026-09-01" })).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
      expect(await gestor.doPeriodo(usuario, { ...semana, hoje: "2027-01-01" })).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 33,
        percentual: 54,
      });
    });

    it("aceita o periodo de 3660 dias", async () => {
      const resultado = await criarGestor().doPeriodo(usuario, {
        de: "2026-01-01",
        ate: "2036-01-09",
        hoje,
        hora,
      });

      // Das concluidas da massa (34 pontos), as 10:00 de 06/10 so terminaram a
      // 7 (4), a Caminhada de 02/10 (3) e a A (5).
      expect(resultado.pontosConcluidos).toBe(12);
    });

    it.each<[string, Consulta, string[]]>([
      [
        "sem nenhum parametro",
        {},
        [
          "de: de deve ser uma data no formato AAAA-MM-DD",
          "ate: ate deve ser uma data no formato AAAA-MM-DD",
          "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
          "hora: hora deve ser um texto no formato HH:mm",
        ],
      ],
      [
        "sem hoje",
        { de: "2026-10-04", ate: "2026-10-10", hora },
        ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
      ],
      [
        "sem hora",
        { de: "2026-10-04", ate: "2026-10-10", hoje },
        ["hora: hora deve ser um texto no formato HH:mm"],
      ],
      [
        "hora que nao existe",
        { ...semana, hora: "24:00" },
        ["hora: hora deve estar no formato HH:mm"],
      ],
      [
        "hora sem o zero a esquerda",
        { ...semana, hora: "9:30" },
        ["hora: hora deve estar no formato HH:mm"],
      ],
      [
        "hora com os segundos",
        { ...semana, hora: "10:00:00" },
        ["hora: hora deve estar no formato HH:mm"],
      ],
      [
        "hora repetida na query",
        { ...semana, hora: ["10:00", "11:00"] },
        ["hora: hora deve ser um texto no formato HH:mm"],
      ],
      [
        "hoje que nao existe",
        { ...semana, hoje: "2026-02-30" },
        ["hoje: hoje deve ser uma data valida no formato AAAA-MM-DD"],
      ],
      [
        "hoje repetido na query",
        { ...semana, hoje: ["2026-10-06", "2026-10-07"] },
        ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
      ],
      [
        "de que nao e data",
        { ...semana, de: "04/10/2026" },
        ["de: de deve ser uma data valida no formato AAAA-MM-DD"],
      ],
      [
        "de depois de ate",
        { de: "2026-10-10", ate: "2026-10-04", hoje, hora },
        ["de deve ser anterior ou igual a ate"],
      ],
      [
        "periodo de 3661 dias",
        { de: "2026-01-01", ate: "2036-01-10", hoje, hora },
        ["o periodo deve ter no maximo 3660 dias"],
      ],
    ])("responde 422 %s", async (_caso, consulta, mensagens) => {
      expect(await mensagensDe(criarGestor().doPeriodo(usuario, consulta))).toEqual(mensagens);
    });
  });

  describe("dosDias", () => {
    it("da os dias com algo que ja terminou na semana do exemplo do design 4.1", async () => {
      // As 10:00 de terca, a terca nao tem nada terminado: a C e sem hora e a D
      // termina as 14:30.
      expect(await criarGestor().dosDias(usuario, semana)).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
      ]);
    });

    it("a hora muda os dias: a terca entra as 14:30, so com a D, e inteira na quarta", async () => {
      const gestor = criarGestor();

      expect(await gestor.dosDias(usuario, { ...semana, hora: "14:30" })).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
      ]);
      expect(await gestor.dosDias(usuario, { ...semana, ...quarta })).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 8, pontosTotais: 10, percentual: 80 },
      ]);
    });

    it("aplica a excluida e a movida, e pula os dias sem nada", async () => {
      // Semana de 27/09 a 03/10: nada de 27 a 29/09.
      expect(
        await criarGestor().dosDias(usuario, { de: "2026-09-27", ate: "2026-10-03", hoje, hora }),
      ).toEqual([
        { data: "2026-09-30", pontosConcluidos: 0, pontosTotais: 5, percentual: 0 },
        { data: "2026-10-01", pontosConcluidos: 4, pontosTotais: 4, percentual: 100 },
        { data: "2026-10-02", pontosConcluidos: 3, pontosTotais: 12, percentual: 25 },
        { data: "2026-10-03", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
      ]);
    });

    it("a futura nao feita so aparece por dia quando termina, como a pendente", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      const antes = await criarGestor().dosDias(usuario, semana);
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: true });

        expect(await criarGestor().dosDias(usuario, semana)).toEqual(antes);
        // Na sexta, a 00:00, a F (qui 08) terminou e entra no dia dela.
        const naSexta = await criarGestor().dosDias(usuario, { ...semana, ...sexta });
        expect(naSexta.at(-1)).toEqual({
          data: "2026-10-08",
          pontosConcluidos: 0,
          pontosTotais: 10,
          percentual: 0,
        });
      } finally {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: false });
      }
    });

    it("nao devolve dias futuros, nem com tarefa concluida", async () => {
      // A E (07/10) e a 14 (20/10) estao concluidas, mas sao futuras. A terca
      // (06/10) tambem fica de fora: as 10:00, nada dela terminou.
      const dias = await criarGestor().dosDias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
        hoje,
        hora,
      });

      expect(dias.map((dia) => dia.data)).toEqual([
        "2026-10-01",
        "2026-10-02",
        "2026-10-03",
        "2026-10-04",
        "2026-10-05",
      ]);
    });

    it("a tarefa que atravessa a meia-noite conta so no dia do inicio, nao no dia seguinte", async () => {
      await criarNoiteQueAtravessa();
      try {
        // Na quarta, a 00:00, as duas ja terminaram (o "Do dia" as 11:00 de terca).
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-06", ...quarta }),
        ).toEqual([
          { data: "2026-10-05", pontosConcluidos: 7, pontosTotais: 7, percentual: 100 },
          { data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
        ]);
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-06", ate: "2026-10-06", ...quarta }),
        ).toEqual([{ data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 }]);
        // A noite de 05/10 so entra no dia dela quando termina, as 07:00 de 06/10.
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-05", hoje, hora: "06:59" }),
        ).toEqual([]);
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-05", hoje, hora: "07:00" }),
        ).toEqual([{ data: "2026-10-05", pontosConcluidos: 7, pontosTotais: 7, percentual: 100 }]);
      } finally {
        await apagarTarefasDoUsuario3();
      }
    });

    it("da lista vazia com hoje antes do periodo", async () => {
      expect(await criarGestor().dosDias(usuario, { ...semana, hoje: "2026-10-03" })).toEqual([]);
    });

    it("responde 422 com as mesmas regras do periodo", async () => {
      expect(
        await mensagensDe(
          criarGestor().dosDias(usuario, { de: "2026-10-10", ate: "2026-10-04" }),
        ),
      ).toEqual([
        "de deve ser anterior ou igual a ate",
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      expect(
        await mensagensDe(
          criarGestor().dosDias(usuario, { de: "2026-10-10", ate: "2026-10-04", hoje, hora }),
        ),
      ).toEqual(["de deve ser anterior ou igual a ate"]);
      expect(
        await mensagensDe(criarGestor().dosDias(usuario, { ...semana, hora: "10h00" })),
      ).toEqual(["hora: hora deve estar no formato HH:mm"]);
    });
  });
});
