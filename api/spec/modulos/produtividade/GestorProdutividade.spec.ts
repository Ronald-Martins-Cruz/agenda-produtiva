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
// (usuario 1; "hoje" = terca, 06/10/2026). Ver os handoffs 02 e 04.
const usuario = 1;
const outroUsuario = 2;
/** Sem tarefa na massa: os testes que escrevem usam este. */
const usuarioSemTarefas = 3;
const hoje = "2026-10-06";
/** Exemplo do design 4.1. */
const semana = { de: "2026-10-04", ate: "2026-10-10", hoje };
/** Fase 33: a B (seg 05, peso 3, atrasada) e a F (qui 08, peso 10, futura). */
const idTarefaB = 2;
const idTarefaF = 6;

type Consulta = { de?: unknown; ate?: unknown; hoje?: unknown };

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
    it("da 18 de 23, 78%, na semana do exemplo do design 4.1", async () => {
      expect(await criarGestor().doPeriodo(usuario, semana)).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 23,
        percentual: 78,
      });
    });

    it("a F (futura) marcada nao fiz leva a semana a 54%; a B (atrasada), deixa em 78%", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: true });
        const comF = await criarGestor().doPeriodo(usuario, semana);
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: false });
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaB) }, { naoFeita: true });
        const comB = await criarGestor().doPeriodo(usuario, semana);

        expect(comF).toEqual({ pontosConcluidos: 18, pontosTotais: 33, percentual: 54 });
        expect(comB).toEqual({ pontosConcluidos: 18, pontosTotais: 23, percentual: 78 });
      } finally {
        for (const id of [idTarefaF, idTarefaB]) {
          await gestorTarefa.definirNaoFeita(usuario, { id: String(id) }, { naoFeita: false });
        }
      }
    });

    it("a ocorrencia futura nao feita de uma serie conta no periodo", async () => {
      // 26 a 31/10: a Agua (21) em 26, 28 e 30/10 (peso 2), pendentes e futuras;
      // as Financas (22) em 30/10 e a 15 em 31/10, tambem.
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      const periodo = { de: "2026-10-26", ate: "2026-10-31", hoje };
      const antes = await criarGestor().doPeriodo(usuario, periodo);
      try {
        await gestorTarefa.definirNaoFeita(
          usuario,
          { id: "21" },
          { naoFeita: true, dataOriginal: "2026-10-28" },
        );

        expect(antes).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
        expect(await criarGestor().doPeriodo(usuario, periodo)).toEqual({
          pontosConcluidos: 0,
          pontosTotais: 2,
          percentual: 0,
        });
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
        await criarGestor().doPeriodo(usuario, { de: "2026-12-01", ate: "2026-12-31", hoje }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("periodo todo futuro e pendente da percentual nulo", async () => {
      // Novembro: a 17 (01/11) e a serie 22 (27/11), as duas pendentes.
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-11-01", ate: "2026-11-30", hoje }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("periodo futuro com uma concluida da 100", async () => {
      // 19 a 25/10: a 14 (20/10, peso 9) concluida; a serie 21 em 19, 21 e 23, pendente.
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-10-19", ate: "2026-10-25", hoje }),
      ).toEqual({ pontosConcluidos: 9, pontosTotais: 9, percentual: 100 });
    });

    it("a atrasada concluida depois conta no periodo dela", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-01T12:00:00.000Z");
      const { tarefa } = await gestorTarefa.criar(usuarioSemTarefas, {
        categoriaId: categoriaDe(usuarioSemTarefas),
        titulo: "Atrasada",
        data: "2026-10-01",
        peso: 4,
      });
      const dia = { de: "2026-10-01", ate: "2026-10-01", hoje };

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
        await criarGestor().doPeriodo(usuario, { de: "2026-10-01", ate: "2026-10-01", hoje }),
      ).toEqual({ pontosConcluidos: 4, pontosTotais: 4, percentual: 100 });
    });

    it("a ocorrencia movida conta no dia novo, nao no original", async () => {
      const gestor = criarGestor();

      // 30/09: so a 16 (peso 5); a Caminhada de 30/09 foi movida para 02/10.
      expect(
        await gestor.doPeriodo(usuario, { de: "2026-09-30", ate: "2026-09-30", hoje }),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 5, percentual: 0 });
      // 02/10: a 8 (6), a Caminhada do dia (3, concluida) e a movida de 30/09 (3).
      expect(
        await gestor.doPeriodo(usuario, { de: "2026-10-02", ate: "2026-10-02", hoje }),
      ).toEqual({ pontosConcluidos: 3, pontosTotais: 12, percentual: 25 });
    });

    it("a tarefa que atravessa a meia-noite conta so no dia do inicio, nao no dia seguinte", async () => {
      await criarNoiteQueAtravessa();
      try {
        expect(
          await criarGestor().doPeriodo(usuarioSemTarefas, { de: "2026-10-06", ate: "2026-10-06", hoje }),
        ).toEqual({ pontosConcluidos: 0, pontosTotais: 2, percentual: 0 });
        expect(
          await criarGestor().doPeriodo(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-05", hoje }),
        ).toEqual({ pontosConcluidos: 7, pontosTotais: 7, percentual: 100 });
      } finally {
        await apagarTarefasDoUsuario3();
      }
    });

    it("o mes de outubro conta as futuras concluidas e nao as pendentes", async () => {
      expect(
        await criarGestor().doPeriodo(usuario, { de: "2026-10-01", ate: "2026-10-31", hoje }),
      ).toEqual({ pontosConcluidos: 34, pontosTotais: 51, percentual: 66 });
    });

    it("o mes de outubro nao conta 30/09 nem 01/11", async () => {
      // Com hoje em 15/11, tudo de outubro conta: 114 pontos, sem a 16 (30/09) e a 17 (01/11).
      expect(
        await criarGestor().doPeriodo(usuario, {
          de: "2026-10-01",
          ate: "2026-10-31",
          hoje: "2026-11-15",
        }),
      ).toEqual({ pontosConcluidos: 34, pontosTotais: 114, percentual: 29 });
    });

    it("conta so as tarefas do usuario", async () => {
      expect(await criarGestor().doPeriodo(outroUsuario, semana)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 5,
        percentual: 0,
      });
    });

    it("aceita hoje fora do periodo", async () => {
      const gestor = criarGestor();

      expect(await gestor.doPeriodo(usuario, { ...semana, hoje: "2026-09-01" })).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 18,
        percentual: 100,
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
      });

      expect(resultado.pontosConcluidos).toBe(34);
    });

    it.each<[string, Consulta, string[]]>([
      [
        "sem nenhum parametro",
        {},
        [
          "de: de deve ser uma data no formato AAAA-MM-DD",
          "ate: ate deve ser uma data no formato AAAA-MM-DD",
          "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        ],
      ],
      [
        "sem hoje",
        { de: "2026-10-04", ate: "2026-10-10" },
        ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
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
        { de: "2026-10-10", ate: "2026-10-04", hoje },
        ["de deve ser anterior ou igual a ate"],
      ],
      [
        "periodo de 3661 dias",
        { de: "2026-01-01", ate: "2036-01-10", hoje },
        ["o periodo deve ter no maximo 3660 dias"],
      ],
    ])("responde 422 %s", async (_caso, consulta, mensagens) => {
      expect(await mensagensDe(criarGestor().doPeriodo(usuario, consulta))).toEqual(mensagens);
    });
  });

  describe("dosDias", () => {
    it("da os dias ate hoje na semana do exemplo do design 4.1", async () => {
      expect(await criarGestor().dosDias(usuario, semana)).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 8, pontosTotais: 10, percentual: 80 },
      ]);
    });

    it("aplica a excluida e a movida, e pula os dias sem nada", async () => {
      // Semana de 27/09 a 03/10: nada de 27 a 29/09.
      expect(
        await criarGestor().dosDias(usuario, { de: "2026-09-27", ate: "2026-10-03", hoje }),
      ).toEqual([
        { data: "2026-09-30", pontosConcluidos: 0, pontosTotais: 5, percentual: 0 },
        { data: "2026-10-01", pontosConcluidos: 4, pontosTotais: 4, percentual: 100 },
        { data: "2026-10-02", pontosConcluidos: 3, pontosTotais: 12, percentual: 25 },
        { data: "2026-10-03", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
      ]);
    });

    it("a futura nao feita conta no periodo e nao aparece por dia", async () => {
      const gestorTarefa = criarGestorTarefa("2026-10-06T12:00:00.000Z");
      const antes = await criarGestor().dosDias(usuario, semana);
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: true });

        expect(await criarGestor().dosDias(usuario, semana)).toEqual(antes);
      } finally {
        await gestorTarefa.definirNaoFeita(usuario, { id: String(idTarefaF) }, { naoFeita: false });
      }
    });

    it("nao devolve dias futuros, nem com tarefa concluida", async () => {
      // A E (07/10) e a 14 (20/10) estao concluidas, mas sao futuras.
      const dias = await criarGestor().dosDias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
        hoje,
      });

      expect(dias.map((dia) => dia.data)).toEqual([
        "2026-10-01",
        "2026-10-02",
        "2026-10-03",
        "2026-10-04",
        "2026-10-05",
        "2026-10-06",
      ]);
    });

    it("a tarefa que atravessa a meia-noite conta so no dia do inicio, nao no dia seguinte", async () => {
      await criarNoiteQueAtravessa();
      try {
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-05", ate: "2026-10-06", hoje }),
        ).toEqual([
          { data: "2026-10-05", pontosConcluidos: 7, pontosTotais: 7, percentual: 100 },
          { data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
        ]);
        expect(
          await criarGestor().dosDias(usuarioSemTarefas, { de: "2026-10-06", ate: "2026-10-06", hoje }),
        ).toEqual([{ data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 }]);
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
      ]);
      expect(
        await mensagensDe(
          criarGestor().dosDias(usuario, { de: "2026-10-10", ate: "2026-10-04", hoje }),
        ),
      ).toEqual(["de deve ser anterior ou igual a ate"]);
    });
  });
});
