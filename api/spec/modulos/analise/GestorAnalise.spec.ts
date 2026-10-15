import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { Analise, type Numeros } from "../../../src/modulos/analise/Analise.js";
import { CargaDoDia } from "../../../src/modulos/analise/Carga.js";
import { FatiasDaAnalise } from "../../../src/modulos/analise/Fatias.js";
import { GestorAnalise } from "../../../src/modulos/analise/GestorAnalise.js";
import { ValidadorAnalise } from "../../../src/modulos/analise/ValidadorAnalise.js";
import { GestorCategoria } from "../../../src/modulos/categoria/GestorCategoria.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../../../src/modulos/categoria/ValidadorCategoria.js";
import { GestorProdutividade } from "../../../src/modulos/produtividade/GestorProdutividade.js";
import { ValidadorProdutividade } from "../../../src/modulos/produtividade/ValidadorProdutividade.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");

// Ancorado na massa de api/sql/teste/ (usuario 1; "hoje" = terca, 06/10/2026):
// a semana do design 4.1 (010-tarefas.sql), as series (020) e a semana da
// duracao (040-grade-duracao.sql, junho de 2026). Ids da lista inicial (007).
const usuario = 1;
const hoje = "2026-10-06";
const semana = { de: "2026-10-04", ate: "2026-10-10", hoje };
const SAUDE = 1;
const SONO = 2;
const TRATAMENTO_DA_DOR = 3;
const ATIVIDADE_FISICA = 4;
const FAR = 6;
const APARENCIA = 7;
const HABILIDADES_SOCIAIS = 8;
/** "Saude" do usuario 2. */
const CATEGORIA_DE_OUTRO_USUARIO = 13;

const n = (planejado: number, concluido: number, contam: number, cumprimento: number | null): Numeros => ({
  planejado,
  concluido,
  contam,
  cumprimento,
});
const SEM_HORAS = n(0, 0, 0, null);

describe("GestorAnalise", () => {
  let pool: Pool | undefined;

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
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  function criarGestor(): GestorAnalise {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return new GestorAnalise(
      new RepositorioTarefaEmBDR(pool),
      new RepositorioCategoriaEmBDR(pool),
      new ValidadorAnalise(),
    );
  }

  /** As acoes da tela Categorias, para mudar a arvore. */
  function criarGestorCategoria(): GestorCategoria {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    const relogio: Relogio = { agora: () => new Date("2026-10-06T12:00:00.000Z") };
    return new GestorCategoria(new RepositorioCategoriaEmBDR(pool), new ValidadorCategoria(), relogio);
  }

  async function mensagensDe(promessa: Promise<unknown>): Promise<string[]> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    return (erro as EntradaInvalidaException).mensagens;
  }

  describe("doPeriodo", () => {
    it("da os numeros por categoria e subcategoria na semana do design 4.1", async () => {
      const analise = await criarGestor().doPeriodo(usuario, semana);

      expect(analise).toBeInstanceOf(Analise);
      expect(analise.categorias).toEqual([
        {
          id: FAR,
          nome: "FAR",
          cor: "rosa",
          arquivada: false,
          pontos: n(20, 8, 10, 80),
          minutos: n(30, 0, 30, 0),
          diaInteiro: 2,
          subcategorias: [
            { id: APARENCIA, nome: "Aparência", geral: false, arquivada: false, pontos: n(10, 0, 0, null), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: HABILIDADES_SOCIAIS, nome: "Habilidades sociais", geral: false, arquivada: false, pontos: n(10, 8, 10, 80), minutos: n(30, 0, 30, 0), diaInteiro: 1 },
          ],
        },
        {
          id: SAUDE,
          nome: "Saúde",
          cor: "verde",
          arquivada: false,
          pontos: n(13, 10, 13, 76),
          minutos: SEM_HORAS,
          diaInteiro: 3,
          subcategorias: [
            { id: SAUDE, nome: "Saúde", geral: true, arquivada: false, pontos: n(5, 5, 5, 100), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: ATIVIDADE_FISICA, nome: "Atividade física", geral: false, arquivada: false, pontos: n(3, 0, 3, 0), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: TRATAMENTO_DA_DOR, nome: "Tratamento da dor", geral: false, arquivada: false, pontos: n(5, 5, 5, 100), minutos: SEM_HORAS, diaInteiro: 1 },
          ],
        },
      ]);
      expect(analise.total).toEqual({ pontos: n(33, 18, 23, 78), minutos: n(30, 0, 30, 0), diaInteiro: 5 });
    });

    it("soma o mesmo que o painel, com as series, a movida para dentro e as futuras no planejado", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      const outubro = { de: "2026-10-01", ate: "2026-10-31", hoje };
      const painel = await new GestorProdutividade(
        new RepositorioTarefaEmBDR(pool),
        new ValidadorProdutividade(),
      ).doPeriodo(usuario, outubro);

      const analise = await criarGestor().doPeriodo(usuario, outubro);

      expect(painel).toEqual({ pontosConcluidos: 34, pontosTotais: 51, percentual: 66 });
      expect(analise.total.pontos).toEqual(n(114, 34, 51, 66));
      expect(analise.categorias.reduce((soma, c) => soma + c.pontos.concluido, 0)).toBe(34);
      expect(analise.categorias.reduce((soma, c) => soma + c.pontos.contam, 0)).toBe(51);
    });

    it("conta inteira no dia do inicio a tarefa que atravessa a meia-noite, e nao conta a vespera", async () => {
      // A Viagem de onibus (040): sabado 27/06, 23:00 - 07:00, em Aparencia.
      const daSemana = await criarGestor().doPeriodo(usuario, { de: "2026-06-21", ate: "2026-06-27", hoje });
      const daSeguinte = await criarGestor().doPeriodo(usuario, { de: "2026-06-28", ate: "2026-07-04", hoje });

      expect(daSemana.total).toEqual({ pontos: n(55, 0, 55, 0), minutos: n(1645, 0, 1645, 0), diaInteiro: 0 });
      expect(daSemana.categorias.map((c) => [c.nome, c.pontos.planejado, c.minutos.planejado])).toEqual([
        ["FAR", 25, 975],
        ["Saúde", 30, 670],
      ]);
      expect(daSemana.categorias[0]?.subcategorias.map((s) => [s.nome, s.minutos.planejado])).toEqual([
        ["Aparência", 480],
        ["Habilidades sociais", 495],
      ]);
      // Na semana seguinte, so o Desfazer a mala (sem hora, 28/06).
      expect(daSeguinte.categorias).toEqual([
        {
          id: FAR,
          nome: "FAR",
          cor: "rosa",
          arquivada: false,
          pontos: n(5, 0, 5, 0),
          minutos: SEM_HORAS,
          diaInteiro: 1,
          subcategorias: [
            { id: APARENCIA, nome: "Aparência", geral: false, arquivada: false, pontos: n(5, 0, 5, 0), minutos: SEM_HORAS, diaInteiro: 1 },
          ],
        },
      ]);
    });

    it("mover uma subcategoria muda a analise de um periodo passado", async () => {
      const categorias = criarGestorCategoria();
      try {
        await categorias.editar(usuario, { id: String(APARENCIA) }, { paiId: SAUDE });

        const analise = await criarGestor().doPeriodo(usuario, { ...semana, hoje: "2026-10-20" });

        expect(analise.categorias.map((c) => [c.nome, c.pontos.planejado, c.subcategorias.map((s) => s.nome)])).toEqual([
          ["FAR", 10, ["Habilidades sociais"]],
          ["Saúde", 23, ["Saúde", "Aparência", "Atividade física", "Tratamento da dor"]],
        ]);
      } finally {
        await categorias.editar(usuario, { id: String(APARENCIA) }, { paiId: FAR });
      }
    });

    it("mostra a categoria arquivada que tem tarefa no periodo", async () => {
      const categorias = criarGestorCategoria();
      try {
        await categorias.editar(usuario, { id: String(FAR) }, { arquivada: true });

        const analise = await criarGestor().doPeriodo(usuario, semana);

        expect(analise.categorias.map((c) => [c.nome, c.arquivada, c.pontos.planejado, c.subcategorias.map((s) => s.arquivada)])).toEqual([
          ["FAR", true, 20, [true, true]],
          ["Saúde", false, 13, [false, false, false]],
        ]);
      } finally {
        await categorias.editar(usuario, { id: String(FAR) }, { arquivada: false });
      }
    });

    it("a futura nao feita entra no contam e fica fora do concluido; o planejado nao muda", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      // Fase 33: a F (qui 08, peso 10, Aparência) marcada "Nao fiz".
      const gestorTarefa = new GestorTarefa(
        new RepositorioTarefaEmBDR(pool),
        new RepositorioCategoriaEmBDR(pool),
        new ValidadorTarefa(),
        { agora: () => new Date("2026-10-06T12:00:00.000Z") },
      );
      const painel = new GestorProdutividade(new RepositorioTarefaEmBDR(pool), new ValidadorProdutividade());
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: "6" }, { naoFeita: true });

        const analise = await criarGestor().doPeriodo(usuario, semana);

        const far = analise.categorias.find((c) => c.id === FAR);
        expect(far?.pontos).toEqual(n(20, 8, 20, 40));
        expect(far?.subcategorias.find((s) => s.id === APARENCIA)?.pontos).toEqual(n(10, 0, 10, 0));
        expect(analise.total.pontos).toEqual(n(33, 18, 33, 54));
        expect(await painel.doPeriodo(usuario, semana)).toEqual({
          pontosConcluidos: 18,
          pontosTotais: 33,
          percentual: 54,
        });
      } finally {
        await gestorTarefa.definirNaoFeita(usuario, { id: "6" }, { naoFeita: false });
      }
    });

    it("responde 422 com as mensagens do periodo da produtividade", async () => {
      const erro = await mensagensDe(
        criarGestor().doPeriodo(usuario, { de: "2026-10-10", ate: "2026-10-04" }),
      );

      expect(erro).toEqual([
        "de deve ser anterior ou igual a ate",
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
      ]);
    });
  });

  describe("dasFatias", () => {
    it("fatia a semana por dia, com o concluido de cada categoria", async () => {
      const fatias = await criarGestor().dasFatias(usuario, { de: semana.de, ate: semana.ate });

      expect(fatias).toBeInstanceOf(FatiasDaAnalise);
      expect(fatias).toEqual({
        tipo: "dia",
        fatias: [
          { de: "2026-10-04", ate: "2026-10-04", concluido: [{ id: SAUDE, pontos: 5, minutos: 0 }] },
          { de: "2026-10-05", ate: "2026-10-05", concluido: [] },
          { de: "2026-10-06", ate: "2026-10-06", concluido: [{ id: FAR, pontos: 8, minutos: 0 }] },
          { de: "2026-10-07", ate: "2026-10-07", concluido: [{ id: SAUDE, pontos: 5, minutos: 0 }] },
          { de: "2026-10-08", ate: "2026-10-08", concluido: [] },
          { de: "2026-10-09", ate: "2026-10-09", concluido: [] },
          { de: "2026-10-10", ate: "2026-10-10", concluido: [] },
        ],
      });
    });

    it("com uma categoria pedida, fatia o mes por semana e por subcategoria dela", async () => {
      const fatias = await criarGestor().dasFatias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
        categoria: String(SAUDE),
      });

      expect(fatias.tipo).toBe("semana");
      expect(fatias.fatias.map((f) => [f.de, f.ate, f.concluido])).toEqual([
        // A ocorrencia de 02/10 da Caminhada (020), concluida, de 07:00 a 07:30.
        ["2026-10-01", "2026-10-03", [{ id: ATIVIDADE_FISICA, pontos: 3, minutos: 30 }]],
        [
          "2026-10-04",
          "2026-10-10",
          [
            { id: SAUDE, pontos: 5, minutos: 0 },
            { id: TRATAMENTO_DA_DOR, pontos: 5, minutos: 0 },
          ],
        ],
        ["2026-10-11", "2026-10-17", []],
        ["2026-10-18", "2026-10-24", []],
        ["2026-10-25", "2026-10-31", []],
      ]);
    });

    it("responde 404 para a categoria que nao existe ou e de outro usuario", async () => {
      for (const categoria of [String(CATEGORIA_DE_OUTRO_USUARIO), "99999"]) {
        const promessa = criarGestor().dasFatias(usuario, { ...semana, categoria });

        await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
        await expect(promessa).rejects.toThrow("Categoria nao encontrada");
      }
    });

    it("responde 422 para uma subcategoria e para a categoria que nao e numero", async () => {
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { ...semana, categoria: String(SONO) }))).toEqual([
        "categoria: categoria deve ser uma categoria, e nao uma subcategoria",
      ]);
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { ...semana, categoria: "Saude" }))).toEqual([
        "categoria: categoria deve ser um numero",
      ]);
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { de: "2026-10-04", categoria: "0" }))).toEqual([
        "ate: ate deve ser uma data no formato AAAA-MM-DD",
        "categoria: categoria deve ser maior que zero",
      ]);
    });
  });

  describe("dosDias", () => {
    it("da a carga de cada dia da semana do design 4.1, com as concluidas e sem os dias vazios", async () => {
      const dias = await criarGestor().dosDias(usuario, { de: semana.de, ate: semana.ate });

      expect(dias[0]).toBeInstanceOf(CargaDoDia);
      // A, C e E concluidas; D com hora (14:00 - 14:30) junto da C, sem hora,
      // na terca; F futura. Sabado e domingo seguinte (09 e 10/10) sem nada.
      expect(dias).toEqual([
        { data: "2026-10-04", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-05", pontos: 3, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-06", pontos: 10, minutos: 30, diaInteiro: 1 },
        { data: "2026-10-07", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-08", pontos: 10, minutos: 0, diaInteiro: 1 },
      ]);
    });

    it("conta inteira no dia do inicio a que atravessa a meia-noite, tambem no ultimo dia, e nao conta a vespera", async () => {
      // A semana da duracao (040): o Plantao de quarta e a Viagem de onibus de
      // sabado 27/06, as duas das 23:00 as 07:00.
      const daSemana = await criarGestor().dosDias(usuario, { de: "2026-06-21", ate: "2026-06-27" });
      const daSeguinte = await criarGestor().dosDias(usuario, { de: "2026-06-28", ate: "2026-07-04" });

      expect(daSemana).toEqual([
        { data: "2026-06-22", pontos: 5, minutos: 150, diaInteiro: 0 },
        { data: "2026-06-23", pontos: 10, minutos: 150, diaInteiro: 0 },
        { data: "2026-06-24", pontos: 15, minutos: 600, diaInteiro: 0 },
        { data: "2026-06-25", pontos: 15, minutos: 85, diaInteiro: 0 },
        { data: "2026-06-26", pontos: 5, minutos: 180, diaInteiro: 0 },
        { data: "2026-06-27", pontos: 5, minutos: 480, diaInteiro: 0 },
      ]);
      // A manha da Viagem fica no domingo 28/06, mas a tarefa e de sabado.
      expect(daSeguinte).toEqual([{ data: "2026-06-28", pontos: 5, minutos: 0, diaInteiro: 1 }]);
    });

    it("tira a excluida e conta a movida na data nova, tambem a que vem de fora do periodo", async () => {
      // A Caminhada (020), 07:00 - 07:30, peso 3: a de 30/09 movida para 02/10,
      // a de 01/10 excluida, a de 02/10 concluida e a de 03/10 pendente.
      const dias = await criarGestor().dosDias(usuario, { de: "2026-09-30", ate: "2026-10-03" });
      const semAOrigem = await criarGestor().dosDias(usuario, { de: "2026-10-02", ate: "2026-10-03" });

      expect(dias).toEqual([
        { data: "2026-09-30", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-01", pontos: 4, minutos: 0, diaInteiro: 1 },
        // A Reuniao (6, 30 min) e as duas Caminhadas.
        { data: "2026-10-02", pontos: 12, minutos: 90, diaInteiro: 0 },
        { data: "2026-10-03", pontos: 3, minutos: 30, diaInteiro: 0 },
      ]);
      expect(semAOrigem).toEqual(dias.slice(2));
    });

    it("soma o planejado da Analise do mesmo periodo, com as series e as futuras", async () => {
      const outubro = { de: "2026-10-01", ate: "2026-10-31" };
      const { total } = await criarGestor().doPeriodo(usuario, { ...outubro, hoje });

      const dias = await criarGestor().dosDias(usuario, outubro);

      expect({
        pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
        minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
        diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
      }).toEqual({ pontos: 114, minutos: total.minutos.planejado, diaInteiro: total.diaInteiro });
      expect(total.pontos.planejado).toBe(114);
    });

    it("responde 422 com as mensagens do periodo, sem pedir o hoje", async () => {
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-10-10", ate: "2026-10-04" }))).toEqual([
        "de deve ser anterior ou igual a ate",
      ]);
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-10-04" }))).toEqual([
        "ate: ate deve ser uma data no formato AAAA-MM-DD",
      ]);
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-01-01", ate: "2036-01-10" }))).toEqual([
        "o periodo deve ter no maximo 3660 dias",
      ]);
    });
  });
});
