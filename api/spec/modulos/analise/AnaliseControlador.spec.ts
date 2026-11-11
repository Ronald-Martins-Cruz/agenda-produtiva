import { execFile } from "node:child_process";
import { type Server } from "node:http";
import { type AddressInfo } from "node:net";
import path from "node:path";
import { promisify } from "node:util";
import cookieParser from "cookie-parser";
import express from "express";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PERIODO_MAXIMO_DIAS } from "../../../src/config/constantes.js";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EmissorTokenSessaoJWT } from "../../../src/infraestrutura/EmissorTokenSessaoJWT.js";
import { Instanciador } from "../../../src/instanciador/Instanciador.js";
import { dataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import { expandir } from "../../../src/modulos/repeticao/MotorRepeticao.js";
import { registrarRotas } from "../../../src/rotas/registrarRotas.js";
import {
  criarPrng,
  criarSeriesDeCusto,
  type ExcecaoGerada,
  gravarExcecoes,
  gravarTarefas,
  gravarUsuarios,
  type TarefaGerada,
} from "../produtividade/massaGerada.js";
import { sortearTemposRealizados } from "../produtividade/cenariosAleatorios.js";
import { feitasEmOutroTempo, terminamNoAgora } from "../produtividade/referenciaIngenua.js";
import {
  analiseIngenua,
  cargaIngenua,
  type CenarioDaAnalise,
  comDuracaoNoPeriodo,
  concluidasNoPeriodo,
  fatiasIngenuas,
  gerarCenarioDaAnalise,
  gravarDuracoes,
} from "./referenciaDaAnalise.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/ (usuario 1; o agora e terca,
// 06/10/2026, as 10:00, o relogio do E2E).
const usuario = 1;
const periodoDaSemana = "de=2026-10-04&ate=2026-10-10";
const agora = "hoje=2026-10-06&hora=10:00";
const semana = `${periodoDaSemana}&${agora}`;
/** As 14:30 de terca: a D (14:00 - 14:30) acabou de terminar. */
const semanaAs1430 = `${periodoDaSemana}&hoje=2026-10-06&hora=14:30`;

// Teste de referencia: usuarios 1001 a 1050, tarefas a partir do id 20000
// (os mesmos da produtividade; o seed deste arquivo limpa o banco antes).
const SEMENTE = 20261014;
const CENARIOS = 50;
const PRIMEIRO_USUARIO_GERADO = 1001;
const PRIMEIRA_TAREFA_GERADA = 20_000;
const IDS_POR_CENARIO = 100;
// Fase 55: o tempo realizado vem de outro sorteio, e os cenarios de antes nao mudam.
const SEMENTE_DO_TEMPO = SEMENTE + 55;
// A hora do agora tambem vem de outro sorteio, pelo mesmo motivo.
const SEMENTE_DA_HORA = SEMENTE + 1440;
const ARQUIVADA_EM = "2026-10-01T12:00:00.000Z";

// Custo: o mesmo da produtividade (fase 06), com o mesmo alvo.
const PRIMEIRA_SERIE_DE_CUSTO = 10_000;
const CUSTO_MAXIMO_MS = 300;

type Resultado = { status: number; corpo: unknown };
type Pontos = { planejado: number; concluido: number; contam: number; cumprimento: number | null };
type CorpoAnalise = {
  categorias: {
    nome: string;
    arquivada: boolean;
    pontos: Pontos;
    subcategorias: { geral: boolean }[];
  }[];
  total: { pontos: Pontos; minutos: Pontos; diaInteiro: number };
};

describe("AnaliseControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";
  const emissor = new EmissorTokenSessaoJWT(env.autenticacao);
  const cenarios: CenarioDaAnalise[] = [];
  /** Os ids das categorias de cada usuario gerado, pelo nome. */
  const idsDe = new Map<number, Map<string, number>>();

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

    // Mesma composicao do bootstrap, numa porta livre.
    const app = express();
    app.use(cookieParser());
    app.use(express.json());
    const instanciador = new Instanciador(pool, env.autenticacao);
    registrarRotas(app, instanciador);
    app.use(instanciador.getExceptionMiddleware().criarExceptionsHandler());

    servidor = await new Promise<Server>((resolver) => {
      const ouvindo = app.listen(0, () => {
        resolver(ouvindo);
      });
    });
    baseUrl = `http://127.0.0.1:${String((servidor.address() as AddressInfo).port)}`;

    // Os cenarios do teste de referencia, gravados de uma vez, com a arvore
    // de cada um mexida como a tela Categorias mexe.
    const sorteio = criarPrng(SEMENTE);
    const sorteioDoTempo = criarPrng(SEMENTE_DO_TEMPO);
    const sorteioDaHora = criarPrng(SEMENTE_DA_HORA);
    for (let i = 0; i < CENARIOS; i++) {
      const cenario = gerarCenarioDaAnalise(
        sorteio,
        PRIMEIRO_USUARIO_GERADO + i,
        PRIMEIRA_TAREFA_GERADA + i * IDS_POR_CENARIO,
        sorteioDaHora,
      );
      sortearTemposRealizados(sorteioDoTempo, cenario);
      cenarios.push(cenario);
    }
    await gravarUsuarios(pool, cenarios.map((c) => c.usuarioId));
    await gravarTarefas(pool, cenarios.flatMap((c) => c.tarefas));
    await gravarExcecoes(pool, cenarios.flatMap((c) => c.excecoes));
    await gravarDuracoes(pool, cenarios);
    for (const { usuarioId, movida, arquivada } of cenarios) {
      if (movida) {
        await pool.query(
          `update categoria set pai_id = (
             select id from categoria where usuario_id = $1 and nome = $3 and pai_id is null
           ) where usuario_id = $1 and nome = $2`,
          [usuarioId, movida.subcategoria, movida.para],
        );
      }
      if (arquivada) {
        await pool.query(
          `update categoria set arquivada_em = $3
           where usuario_id = $1 and (nome = $2 and pai_id is null or pai_id = (
             select id from categoria where usuario_id = $1 and nome = $2 and pai_id is null
           ))`,
          [usuarioId, arquivada, ARQUIVADA_EM],
        );
      }
    }
    const { rows } = await pool.query<{ usuario_id: string; nome: string; id: string }>(
      "select usuario_id, nome, id from categoria where usuario_id = any($1::bigint[])",
      [cenarios.map((c) => c.usuarioId)],
    );
    for (const { usuario_id, nome, id } of rows) {
      const ids = idsDe.get(Number(usuario_id)) ?? new Map<string, number>();
      ids.set(nome, Number(id));
      idsDe.set(Number(usuario_id), ids);
    }
  }, 60_000);

  afterAll(async () => {
    await new Promise((resolver) => {
      if (!servidor) {
        resolver(undefined);
        return;
      }
      servidor.close(resolver);
    });
    await pool?.end();
  });

  async function chamar(
    caminho: string,
    usuarioId: number | null = usuario,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      headers: usuarioId === null ? {} : { Cookie: `sessao=${emissor.emitir(usuarioId)}` },
    });
    const texto = await resposta.text();
    const ehJson = resposta.headers.get("content-type")?.includes("json") ?? false;

    return {
      status: resposta.status,
      corpo: ehJson ? (JSON.parse(texto) as unknown) : texto,
    };
  }

  function idsDoCenario(cenario: CenarioDaAnalise): Map<string, number> {
    return idsDe.get(cenario.usuarioId) ?? new Map<string, number>();
  }

  /** Igualdade profunda, sem depender da ordem das chaves. */
  function iguais(obtido: unknown, esperado: unknown): boolean {
    try {
      expect(obtido).toEqual(esperado);
      return true;
    } catch {
      return false;
    }
  }

  type Divergencia = { cenario: CenarioDaAnalise; esperado: unknown; obtido: unknown };

  /** Falha com a semente e o primeiro cenario divergente inteiro. */
  function semDivergencias(divergencias: Divergencia[]): void {
    const [primeira] = divergencias;
    const mensagem = primeira
      ? `semente ${String(SEMENTE)}: ${String(divergencias.length)} de ${String(CENARIOS)} cenarios ` +
        `divergem da referencia. Primeiro: esperado ${JSON.stringify(primeira.esperado)}, ` +
        `obtido ${JSON.stringify(primeira.obtido)}, cenario ${JSON.stringify(primeira.cenario)}`
      : "";
    expect(divergencias.length, mensagem).toBe(0);
  }

  describe("doPeriodo", () => {
    it("GET /analise sem sessao responde 401", async () => {
      const { status, corpo } = await chamar(`/analise?${semana}`, null);

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("responde 200 com as categorias e o total da semana do design 4.1", async () => {
      const { status, corpo } = await chamar(`/analise?${semana}`);
      const analise = corpo as CorpoAnalise;

      expect(status).toBe(200);
      // As 10:00 de terca so terminaram a A (Saude, concluida) e a B (Saude):
      // de FAR, nada conta ainda (a C e sem hora, a D termina as 14:30).
      expect(analise.categorias.map((c) => [c.nome, c.pontos])).toEqual([
        ["FAR", { planejado: 20, concluido: 0, contam: 0, cumprimento: null }],
        ["Saúde", { planejado: 13, concluido: 5, contam: 8, cumprimento: 62 }],
      ]);
      expect(analise.total).toEqual({
        pontos: { planejado: 33, concluido: 5, contam: 8, cumprimento: 62 },
        minutos: { planejado: 30, concluido: 0, contam: 0, cumprimento: null },
        diaInteiro: 5,
      });
    });

    it("a hora muda o resultado: as 14:30 de terca, a D entra no contam de FAR, em pontos e em horas", async () => {
      const { status, corpo } = await chamar(`/analise?${semanaAs1430}`);
      const analise = corpo as CorpoAnalise;

      expect(status).toBe(200);
      expect(analise.categorias.map((c) => [c.nome, c.pontos])).toEqual([
        ["FAR", { planejado: 20, concluido: 0, contam: 2, cumprimento: 0 }],
        ["Saúde", { planejado: 13, concluido: 5, contam: 8, cumprimento: 62 }],
      ]);
      expect(analise.total).toEqual({
        pontos: { planejado: 33, concluido: 5, contam: 10, cumprimento: 50 },
        minutos: { planejado: 30, concluido: 0, contam: 30, cumprimento: 0 },
        diaInteiro: 5,
      });
    });

    it("responde 422 no envelope de erro", async () => {
      const { status, corpo } = await chamar(`/analise?de=2026-01-01&ate=2036-01-10&${agora}`);

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["o periodo deve ter no maximo 3660 dias"],
      });
    });

    it("responde 422 sem a hora e com a hora fora do formato HH:mm", async () => {
      const semHora = await chamar(`/analise?${periodoDaSemana}&hoje=2026-10-06`);
      const foraDoFormato = await chamar(`/analise?${periodoDaSemana}&hoje=2026-10-06&hora=10:60`);

      expect(semHora).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve ser um texto no formato HH:mm"],
        },
      });
      expect(foraDoFormato).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve estar no formato HH:mm"],
        },
      });
    });

    it(`confere com a referencia ingenua em ${String(CENARIOS)} cenarios aleatorios`, async () => {
      const divergencias: Divergencia[] = [];
      for (const cenario of cenarios) {
        const { status, corpo } = await chamar(
          `/analise?de=${cenario.de}&ate=${cenario.ate}&hoje=${cenario.hoje}&hora=${cenario.hora}`,
          cenario.usuarioId,
        );
        const esperado = analiseIngenua(cenario, idsDoCenario(cenario));
        if (status !== 200 || !iguais(corpo, esperado)) {
          divergencias.push({ cenario, esperado, obtido: { status, corpo } });
        }
      }

      semDivergencias(divergencias);
      // O gerador cobre o que importa: horas, dia inteiro (com duracao e sem
      // ela, fase 53), a vespera que atravessa, subcategorias, a "geral", a
      // movida e a arquivada.
      const esperados = cenarios.map((c) => analiseIngenua(c, idsDoCenario(c)) as CorpoAnalise);
      expect(esperados.filter((a) => a.total.minutos.planejado > 0).length).toBeGreaterThan(CENARIOS / 2);
      expect(esperados.filter((a) => a.total.diaInteiro > 0).length).toBeGreaterThan(CENARIOS / 4);
      expect(cenarios.filter((c) => comDuracaoNoPeriodo(c) > 0).length).toBeGreaterThan(CENARIOS / 4);
      expect(esperados.filter((a) => a.categorias.some((c) => c.arquivada)).length).toBeGreaterThan(0);
      expect(
        esperados.filter((a) => a.categorias.some((c) => c.subcategorias.some((s) => s.geral))).length,
      ).toBeGreaterThan(0);
      expect(cenarios.filter((c) => c.movida !== null).length).toBeGreaterThan(0);
      expect(cenarios.filter((c) => c.hoje < c.ate && c.hoje >= c.de).length).toBeGreaterThan(0);
      // Ha concluidas do periodo que ja terminaram no agora, e outras que nao
      // (e por isso ficam fora do concluido e do que conta).
      const concluidas = cenarios.map((c) => concluidasNoPeriodo(c));
      expect(concluidas.filter((n) => n.terminadas > 0).length).toBeGreaterThan(CENARIOS / 10);
      expect(concluidas.filter((n) => n.porTerminar > 0).length).toBeGreaterThan(CENARIOS / 4);
      // O agora cai exatamente no termino de alguma ocorrencia do periodo.
      const noTermino = cenarios.filter((c) => terminamNoAgora(c, c.de, c.ate, c.hoje, c.hora, c.limite) > 0);
      expect(noTermino.length).toBeGreaterThan(3);
      // Fase 55: ha concluidas feitas em menos e em mais tempo que o planejado,
      // e categorias com o cumprimento em horas acima de 100.
      const tempos = cenarios.map((c) => feitasEmOutroTempo(c, c.de, c.ate, c.limite));
      expect(tempos.filter((t) => t.menos > 0).length).toBeGreaterThan(5);
      expect(tempos.filter((t) => t.mais > 0).length).toBeGreaterThan(5);
      expect(
        esperados.filter((a) => (a.total.minutos.cumprimento ?? 0) > 100).length,
      ).toBeGreaterThan(0);
    }, 60_000);

    it(`as categorias somam o painel do mesmo periodo nos ${String(CENARIOS)} cenarios`, async () => {
      const divergencias: Divergencia[] = [];
      for (const cenario of cenarios) {
        const consulta = `de=${cenario.de}&ate=${cenario.ate}&hoje=${cenario.hoje}&hora=${cenario.hora}`;
        const analise = (await chamar(`/analise?${consulta}`, cenario.usuarioId)).corpo as CorpoAnalise;
        const painel = (await chamar(`/produtividade?${consulta}`, cenario.usuarioId)).corpo;
        // Fase 55: os pontos concluidos tem ate tres casas; a soma e em
        // milesimos inteiros, sem o erro de somar em ponto flutuante.
        const emMilesimos = (pontos: number) => Math.round(pontos * 1000);
        const somadas = {
          pontosConcluidos:
            analise.categorias.reduce((soma, c) => soma + emMilesimos(c.pontos.concluido), 0) / 1000,
          pontosTotais: analise.categorias.reduce((soma, c) => soma + c.pontos.contam, 0),
          percentual: analise.total.pontos.cumprimento,
        };
        if (!iguais(somadas, painel)) {
          divergencias.push({ cenario, esperado: painel, obtido: somadas });
        }
      }

      semDivergencias(divergencias);
    }, 60_000);

    it("mede o custo de PERIODO_MAXIMO_DIAS com a massa e 300 series", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      const de = dataCivil("2026-01-01");
      const ate = somarDias(de, PERIODO_MAXIMO_DIAS);
      const caminho = `/analise?de=${de}&ate=${ate}&${agora}`;
      const series: TarefaGerada[] = criarSeriesDeCusto(de).map((serie, i) => ({
        id: PRIMEIRA_SERIE_DE_CUSTO + i,
        usuarioId: usuario,
        titulo: `Serie de custo ${String(i)}`,
        data: serie.inicio,
        hora: i % 4 === 0 ? null : `${String(6 + (i % 12)).padStart(2, "0")}:00`,
        peso: 1 + (i % 10),
        repeticao: serie.repeticao,
        concluida: false,
      }));
      // Dez linhas de ocorrencia por serie, espalhadas pelo periodo:
      // concluidas, excluidas e movidas um dia para frente.
      const excecoes: ExcecaoGerada[] = series.flatMap((serie) => {
        const datas = serie.repeticao ? expandir(serie.repeticao, serie.data, de, ate) : [];
        const passo = Math.max(1, Math.floor(datas.length / 10));
        return datas
          .filter((_, i) => i % passo === 0)
          .slice(0, 10)
          .map((dataOriginal, k) => ({
            tarefaId: serie.id,
            dataOriginal,
            excluida: k % 5 === 1,
            concluida: k % 5 !== 1,
            edicao:
              k % 5 === 2
                ? { titulo: "Movida", data: somarDias(dataOriginal, 1), hora: null, peso: 3 }
                : null,
          }));
      });

      const medir = async (): Promise<{ ms: number; corpo: unknown }> => {
        const tempos: number[] = [];
        let corpo: unknown;
        // A primeira rodada aquece; vale a melhor das outras cinco, como na
        // produtividade: a maquina e dividida com as outras vagas do plano.
        for (let rodada = 0; rodada < 6; rodada++) {
          const inicio = performance.now();
          const resposta = await chamar(caminho);
          tempos.push(performance.now() - inicio);
          expect(resposta.status).toBe(200);
          corpo = resposta.corpo;
        }
        return { ms: Math.min(...tempos.slice(1)), corpo };
      };

      try {
        await gravarTarefas(pool, series);
        const semExcecoes = await medir();
        await gravarExcecoes(pool, excecoes);
        const comExcecoes = await medir();
        console.info(
          `custo: GET /analise de ${String(PERIODO_MAXIMO_DIAS)} dias, massa + 300 series: ` +
            `${semExcecoes.ms.toFixed(1)} ms; com mais ${String(excecoes.length)} linhas de ` +
            `ocorrencia: ${comExcecoes.ms.toFixed(1)} ms`,
        );

        // A massa conclui 34 pontos, mas as 10:00 de 06/10 so terminaram a 7
        // (4), a Caminhada de 02/10 (3) e a A (5): 12. As series de custo,
        // sem linhas, nenhum.
        expect((semExcecoes.corpo as CorpoAnalise).total.pontos.concluido).toBe(12);
        expect(semExcecoes.ms).toBeLessThan(CUSTO_MAXIMO_MS);
        expect(comExcecoes.ms).toBeLessThan(CUSTO_MAXIMO_MS);
      } finally {
        await pool.query("delete from tarefa where id between $1 and $2", [
          PRIMEIRA_SERIE_DE_CUSTO,
          PRIMEIRA_SERIE_DE_CUSTO + series.length - 1,
        ]);
      }
    }, 60_000);
  });

  describe("dasFatias", () => {
    it("GET /analise/fatias sem sessao responde 401", async () => {
      const { status } = await chamar(`/analise/fatias?${semana}`, null);

      expect(status).toBe(401);
    });

    it("responde 200 com o tipo e as fatias do periodo", async () => {
      // De 01 a 03/10, tudo ja terminou as 10:00 de 06/10.
      const { status, corpo } = await chamar(`/analise/fatias?de=2026-10-01&ate=2026-10-31&${agora}`);

      expect(status).toBe(200);
      expect(corpo).toEqual(
        expect.objectContaining({
          tipo: "semana",
          fatias: expect.arrayContaining([
            { de: "2026-10-01", ate: "2026-10-03", concluido: [{ id: 6, pontos: 4, minutos: 0 }, { id: 1, pontos: 3, minutos: 30 }] },
          ]) as unknown,
        }),
      );
    });

    it("a hora muda o resultado: a Caminhada de 02/10, concluida, so entra as 07:30, quando termina", async () => {
      const dia = "de=2026-10-02&ate=2026-10-02&hoje=2026-10-02";
      const antes = await chamar(`/analise/fatias?${dia}&hora=07:29`);
      const depois = await chamar(`/analise/fatias?${dia}&hora=07:30`);

      expect(antes).toEqual({
        status: 200,
        corpo: { tipo: "dia", fatias: [{ de: "2026-10-02", ate: "2026-10-02", concluido: [] }] },
      });
      // Atividade fisica e de Saude (id 1): 3 pontos e os 30 min dela.
      expect(depois).toEqual({
        status: 200,
        corpo: {
          tipo: "dia",
          fatias: [{ de: "2026-10-02", ate: "2026-10-02", concluido: [{ id: 1, pontos: 3, minutos: 30 }] }],
        },
      });
    });

    it("responde 422 sem o hoje e a hora do navegador, e com a hora fora do formato", async () => {
      const semAgora = await chamar(`/analise/fatias?${periodoDaSemana}`);
      const foraDoFormato = await chamar(`/analise/fatias?${periodoDaSemana}&hoje=2026-10-06&hora=1000`);

      expect(semAgora).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: [
            "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
            "hora: hora deve ser um texto no formato HH:mm",
          ],
        },
      });
      expect(foraDoFormato).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve estar no formato HH:mm"],
        },
      });
    });

    it("responde 404 e 422 no envelope de erro", async () => {
      const outro = await chamar(`/analise/fatias?${semana}&categoria=13`);
      const sub = await chamar(`/analise/fatias?${semana}&categoria=2`);

      expect(outro).toEqual({
        status: 404,
        corpo: { codigo: "NaoEncontradoException", errors: ["Categoria nao encontrada"] },
      });
      expect(sub).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["categoria: categoria deve ser uma categoria, e nao uma subcategoria"],
        },
      });
    });

    it(`confere com a referencia ingenua em ${String(CENARIOS)} cenarios, sem e com a categoria`, async () => {
      const divergencias: Divergencia[] = [];
      for (const cenario of cenarios) {
        const ids = idsDoCenario(cenario);
        const consulta = `de=${cenario.de}&ate=${cenario.ate}&hoje=${cenario.hoje}&hora=${cenario.hora}`;
        const todas = await chamar(`/analise/fatias?${consulta}`, cenario.usuarioId);
        const detalhe = await chamar(
          `/analise/fatias?${consulta}&categoria=${String(ids.get(cenario.detalhe))}`,
          cenario.usuarioId,
        );
        const esperado = {
          todas: { status: 200, corpo: fatiasIngenuas(cenario, ids, null) },
          detalhe: { status: 200, corpo: fatiasIngenuas(cenario, ids, cenario.detalhe) },
        };
        if (!iguais({ todas, detalhe }, esperado)) {
          divergencias.push({ cenario, esperado, obtido: { todas, detalhe } });
        }
      }

      semDivergencias(divergencias);
      // Os tres tipos de fatia aparecem.
      const tipos = new Set(
        cenarios.map((c) => (fatiasIngenuas(c, idsDoCenario(c), null) as { tipo: string }).tipo),
      );
      expect([...tipos].sort()).toEqual(["dia", "mes", "semana"]);
    }, 60_000);
  });

  describe("dosDias", () => {
    type CargaDoDia = { data: string; pontos: number; minutos: number; diaInteiro: number };

    it("GET /analise/dias sem sessao responde 401", async () => {
      const { status, corpo } = await chamar("/analise/dias?de=2026-10-04&ate=2026-10-10", null);

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("responde 200 com a carga dos dias da semana do design 4.1, sem o hoje", async () => {
      const { status, corpo } = await chamar("/analise/dias?de=2026-10-04&ate=2026-10-10");

      expect(status).toBe(200);
      expect(corpo).toEqual([
        { data: "2026-10-04", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-05", pontos: 3, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-06", pontos: 10, minutos: 30, diaInteiro: 1 },
        { data: "2026-10-07", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-08", pontos: 10, minutos: 0, diaInteiro: 1 },
      ]);
    });

    it("responde 422 no envelope de erro", async () => {
      const { status, corpo } = await chamar("/analise/dias?de=2026-10-10&ate=2026-10-04");

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["de deve ser anterior ou igual a ate"],
      });
    });

    it(`confere com a referencia ingenua em ${String(CENARIOS)} cenarios aleatorios`, async () => {
      const divergencias: Divergencia[] = [];
      for (const cenario of cenarios) {
        const { status, corpo } = await chamar(
          `/analise/dias?de=${cenario.de}&ate=${cenario.ate}`,
          cenario.usuarioId,
        );
        const esperado = cargaIngenua(cenario);
        if (status !== 200 || !iguais(corpo, esperado)) {
          divergencias.push({ cenario, esperado, obtido: { status, corpo } });
        }
      }

      semDivergencias(divergencias);
    }, 60_000);

    it(`os dias somam o planejado da Analise do mesmo periodo nos ${String(CENARIOS)} cenarios`, async () => {
      const divergencias: Divergencia[] = [];
      for (const cenario of cenarios) {
        const periodo = `de=${cenario.de}&ate=${cenario.ate}`;
        const consulta = `${periodo}&hoje=${cenario.hoje}&hora=${cenario.hora}`;
        const analise = (await chamar(`/analise?${consulta}`, cenario.usuarioId)).corpo as CorpoAnalise;
        const { status, corpo } = await chamar(`/analise/dias?${periodo}`, cenario.usuarioId);
        const dias = status === 200 ? (corpo as CargaDoDia[]) : [];
        const somados = {
          status,
          pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
          minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
          diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
        };
        const planejado = {
          status: 200,
          pontos: analise.total.pontos.planejado,
          minutos: analise.total.minutos.planejado,
          diaInteiro: analise.total.diaInteiro,
        };
        if (!iguais(somados, planejado)) {
          divergencias.push({ cenario, esperado: planejado, obtido: somados });
        }
      }

      semDivergencias(divergencias);
    }, 60_000);
  });
});
