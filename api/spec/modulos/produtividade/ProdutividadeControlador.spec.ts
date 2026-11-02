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
import { type Cenario, gerarCenario, sortearTemposRealizados } from "./cenariosAleatorios.js";
import {
  criarPrng,
  criarSeriesDeCusto,
  type ExcecaoGerada,
  gravarExcecoes,
  gravarTarefas,
  gravarUsuarios,
  type TarefaGerada,
} from "./massaGerada.js";
import {
  diasIngenuos,
  feitasEmOutroTempo,
  futurasNaoFeitas,
  produtividadeIngenua,
} from "./referenciaIngenua.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/ (usuario 1; "hoje" = 06/10/2026).
const usuario = 1;
const semana = "de=2026-10-04&ate=2026-10-10&hoje=2026-10-06";

// Teste de referencia: usuarios 1001 a 1050, tarefas a partir do id 20000.
const SEMENTE = 20261006;
const CENARIOS = 50;
const PRIMEIRO_USUARIO_GERADO = 1001;
const PRIMEIRA_TAREFA_GERADA = 20_000;
const IDS_POR_CENARIO = 100;
// Fase 55: o tempo realizado vem de outro sorteio, e os cenarios de antes nao mudam.
const SEMENTE_DO_TEMPO = SEMENTE + 55;

// Custo: 300 series do usuario 1, ids 10000 a 10299, apagadas no fim do teste.
const PRIMEIRA_SERIE_DE_CUSTO = 10_000;
const CUSTO_MAXIMO_MS = 300;

type Resultado = { status: number; corpo: unknown };

describe("ProdutividadeControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";
  const emissor = new EmissorTokenSessaoJWT(env.autenticacao);
  const cenarios: Cenario[] = [];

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

    // Os cenarios do teste de referencia, gravados de uma vez.
    const sorteio = criarPrng(SEMENTE);
    const sorteioDoTempo = criarPrng(SEMENTE_DO_TEMPO);
    for (let i = 0; i < CENARIOS; i++) {
      const cenario = gerarCenario(
        sorteio,
        PRIMEIRO_USUARIO_GERADO + i,
        PRIMEIRA_TAREFA_GERADA + i * IDS_POR_CENARIO,
      );
      sortearTemposRealizados(sorteioDoTempo, cenario);
      cenarios.push(cenario);
    }
    await gravarUsuarios(pool, cenarios.map((c) => c.usuarioId));
    await gravarTarefas(pool, cenarios.flatMap((c) => c.tarefas));
    await gravarExcecoes(pool, cenarios.flatMap((c) => c.excecoes));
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

  function consulta({ de, ate, hoje }: Cenario): string {
    return `de=${de}&ate=${ate}&hoje=${hoje}`;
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

  /** Falha com a semente e o primeiro cenario divergente inteiro. */
  function semDivergencias(divergencias: { cenario: Cenario; esperado: unknown; obtido: unknown }[]): void {
    const [primeira] = divergencias;
    const mensagem = primeira
      ? `semente ${String(SEMENTE)}: ${String(divergencias.length)} de ${String(CENARIOS)} cenarios ` +
        `divergem da referencia. Primeiro: esperado ${JSON.stringify(primeira.esperado)}, ` +
        `obtido ${JSON.stringify(primeira.obtido)}, cenario ${JSON.stringify(primeira.cenario)}`
      : "";
    expect(divergencias.length, mensagem).toBe(0);
  }

  describe("doPeriodo", () => {
    it("GET /produtividade sem sessao responde 401", async () => {
      const { status, corpo } = await chamar(`/produtividade?${semana}`, null);

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("responde 200 com os pontos e o percentual do exemplo do design 4.1", async () => {
      const { status, corpo } = await chamar(`/produtividade?${semana}`);

      expect(status).toBe(200);
      expect(corpo).toEqual({ pontosConcluidos: 18, pontosTotais: 23, percentual: 78 });
    });

    it("responde 200 com percentual nulo quando nada conta", async () => {
      const { status, corpo } = await chamar(
        "/produtividade?de=2026-12-01&ate=2026-12-31&hoje=2026-10-06",
      );

      expect(status).toBe(200);
      expect(corpo).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("responde 422 no envelope de erro", async () => {
      const { status, corpo } = await chamar("/produtividade?de=2026-10-10&ate=2026-10-04");

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: [
          "de deve ser anterior ou igual a ate",
          "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        ],
      });
    });

    it(`confere com a referencia ingenua em ${String(CENARIOS)} cenarios aleatorios`, async () => {
      const divergencias = [];
      for (const cenario of cenarios) {
        const { status, corpo } = await chamar(
          `/produtividade?${consulta(cenario)}`,
          cenario.usuarioId,
        );
        const esperado = produtividadeIngenua(
          cenario,
          cenario.de,
          cenario.ate,
          cenario.hoje,
          cenario.limite,
        );
        if (status !== 200 || !iguais(corpo, esperado)) {
          divergencias.push({ cenario, esperado, obtido: { status, corpo } });
        }
      }

      semDivergencias(divergencias);
      // O gerador cobre o que importa: algo conta, nada conta, e as excecoes.
      const resultados = cenarios.map((c) =>
        produtividadeIngenua(c, c.de, c.ate, c.hoje, c.limite),
      );
      expect(resultados.filter((r) => r.percentual === null).length).toBeGreaterThan(0);
      expect(resultados.filter((r) => r.percentual !== null).length).toBeGreaterThan(CENARIOS / 2);
      // Fase 33: ha futuras "Nao fiz" no periodo, que contam por estarem fechadas.
      const comFuturaNaoFeita = cenarios.filter(
        (c) => futurasNaoFeitas(c, c.de, c.ate, c.hoje, c.limite) > 0,
      );
      expect(comFuturaNaoFeita.length).toBeGreaterThan(3);
      // Fase 55: ha concluidas feitas em menos e em mais tempo que o planejado
      // (aqui so as series com hora e as movidas com hora tem duracao).
      const tempos = cenarios.map((c) => feitasEmOutroTempo(c, c.de, c.ate, c.limite));
      expect(tempos.filter((t) => t.menos > 0).length).toBeGreaterThan(2);
      expect(tempos.filter((t) => t.mais > 0).length).toBeGreaterThan(5);
    }, 60_000);

    it("mede o custo de PERIODO_MAXIMO_DIAS com a massa e 300 series", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      const de = dataCivil("2026-01-01");
      const ate = somarDias(de, PERIODO_MAXIMO_DIAS);
      const caminho = `/produtividade?de=${de}&ate=${ate}&hoje=2026-10-06`;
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
        // A primeira rodada aquece; vale a melhor das outras cinco. A maquina
        // e dividida com as outras vagas do plano, e o melhor de varias
        // rodadas e o que menos sofre com a carga delas.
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
          `custo: GET /produtividade de ${String(PERIODO_MAXIMO_DIAS)} dias, massa + 300 series: ` +
            `${semExcecoes.ms.toFixed(1)} ms; com mais ${String(excecoes.length)} linhas de ` +
            `ocorrencia: ${comExcecoes.ms.toFixed(1)} ms`,
        );

        // A massa conclui 34 pontos; as series de custo somam os delas.
        expect(semExcecoes.corpo).toEqual(expect.objectContaining({ pontosConcluidos: 34 }));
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

  describe("dosDias", () => {
    it("GET /produtividade/dias sem sessao responde 401", async () => {
      const { status } = await chamar(`/produtividade/dias?${semana}`, null);

      expect(status).toBe(401);
    });

    it("responde 200 com um item por dia ate hoje com algo que conta", async () => {
      const { status, corpo } = await chamar(`/produtividade/dias?${semana}`);

      expect(status).toBe(200);
      expect(corpo).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 8, pontosTotais: 10, percentual: 80 },
      ]);
    });

    it("responde 422 no envelope de erro", async () => {
      const { status, corpo } = await chamar(
        "/produtividade/dias?de=2026-01-01&ate=2036-01-10&hoje=2026-10-06",
      );

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["o periodo deve ter no maximo 3660 dias"],
      });
    });

    it(`confere com a referencia ingenua em ${String(CENARIOS)} cenarios aleatorios`, async () => {
      const divergencias = [];
      for (const cenario of cenarios) {
        const { status, corpo } = await chamar(
          `/produtividade/dias?${consulta(cenario)}`,
          cenario.usuarioId,
        );
        const esperado = diasIngenuos(
          cenario,
          cenario.de,
          cenario.ate,
          cenario.hoje,
          cenario.limite,
        );
        if (status !== 200 || !iguais(corpo, esperado)) {
          divergencias.push({ cenario, esperado, obtido: { status, corpo } });
        }
      }

      semDivergencias(divergencias);
    }, 60_000);
  });
});
