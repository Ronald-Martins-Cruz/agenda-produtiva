import { execFile } from "node:child_process";
import { type Server } from "node:http";
import { type AddressInfo } from "node:net";
import path from "node:path";
import { promisify } from "node:util";
import cookieParser from "cookie-parser";
import express from "express";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EmissorTokenSessaoJWT } from "../../../src/infraestrutura/EmissorTokenSessaoJWT.js";
import { Instanciador } from "../../../src/instanciador/Instanciador.js";
import { registrarRotas } from "../../../src/rotas/registrarRotas.js";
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
const idTarefaDoOutroUsuario = 100;

type Resultado = { status: number; corpo: unknown };

describe("TarefaControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";
  let cookie = "";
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
    cookie = `sessao=${new EmissorTokenSessaoJWT(env.autenticacao).emitir(usuario)}`;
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
    metodo: string,
    caminho: string,
    corpo?: unknown,
    comSessao = true,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: {
        ...(comSessao ? { Cookie: cookie } : {}),
        ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();

    return {
      status: resposta.status,
      corpo: texto === "" ? undefined : (JSON.parse(texto) as unknown),
    };
  }

  describe("rotas", () => {
    it.each([
      ["GET", "/ocorrencias?de=2026-10-01&ate=2026-10-31"],
      ["POST", "/tarefas"],
      ["GET", "/tarefas/1"],
      ["PATCH", "/tarefas/1"],
      ["DELETE", "/tarefas/1"],
      ["PUT", "/tarefas/1/conclusao"],
      ["PUT", "/tarefas/1/nao-feita"],
      ["PUT", "/tarefas/1/tempo-realizado"],
    ])("%s %s sem sessao responde 401", async (metodo, caminho) => {
      const corpoDaChamada = metodo === "GET" ? undefined : {};
      const { status, corpo } = await chamar(
        metodo,
        caminho,
        corpoDaChamada,
        false,
      );

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("cria (201), le, edita, conclui e exclui (200) uma tarefa", async () => {
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "  Fluxo HTTP ",
        data: "2027-05-10",
        hora: "08:15",
      });
      expect(criada.status).toBe(201);
      const { tarefa, alteracaoId } = criada.corpo as {
        tarefa: { id: number };
        alteracaoId: number;
      };
      expect(alteracaoId).toEqual(expect.any(Number));
      expect(tarefa).toEqual({
        id: expect.any(Number) as number,
        titulo: "Fluxo HTTP",
        descricao: "",
        data: "2027-05-10",
        hora: "08:15",
        horaFim: "09:15",
        duracaoMinutos: null,
        peso: 5,
        categoriaId: categoriaDe(usuario),
        concluida: false,
        concluidaEm: null,
        naoFeita: false,
        minutosRealizados: null,
        repeticao: null,
        itemBacklogId: null,
        origemBacklog: null,
      });
      const caminho = `/tarefas/${String(tarefa.id)}`;

      const lida = await chamar("GET", caminho);
      expect(lida.status).toBe(200);
      expect(lida.corpo).toEqual({ tarefa });

      const editada = await chamar("PATCH", caminho, { peso: 9 });
      expect(editada.status).toBe(200);
      expect(editada.corpo).toEqual({
        tarefa: { ...tarefa, peso: 9 },
        alteracaoId: expect.any(Number) as number,
      });

      const concluida = await chamar("PUT", `${caminho}/conclusao`, {
        concluida: true,
      });
      expect(concluida.status).toBe(200);
      expect(
        (concluida.corpo as { tarefa: { concluida: boolean } }).tarefa
          .concluida,
      ).toBe(true);

      const excluida = await chamar("DELETE", caminho);
      expect(excluida.status).toBe(200);
      expect(excluida.corpo).toEqual({ alteracaoId: expect.any(Number) as number });
      expect((await chamar("GET", caminho)).status).toBe(404);
    });

    it("responde 404 com o envelope de erro para a tarefa de outro usuario, em todas as rotas", async () => {
      const caminho = `/tarefas/${String(idTarefaDoOutroUsuario)}`;
      const esperado = {
        codigo: "NaoEncontradoException",
        errors: ["Tarefa nao encontrada"],
      };

      for (const resultado of [
        await chamar("GET", caminho),
        await chamar("PATCH", caminho, { peso: 1 }),
        await chamar("PUT", `${caminho}/conclusao`, { concluida: true }),
        await chamar("DELETE", caminho),
      ]) {
        expect(resultado.status).toBe(404);
        expect(resultado.corpo).toEqual(esperado);
      }
    });

    it("responde 422 com o envelope de erro para entrada invalida", async () => {
      const { status, corpo } = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "   ",
        data: "2026-02-30",
        peso: 0,
      });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: expect.arrayContaining([
          "titulo: titulo nao pode ser vazio",
          "data: data deve ser uma data valida no formato AAAA-MM-DD",
          "peso: peso deve ser maior que zero",
        ]) as string[],
      });
    });

    it("responde 422 com o envelope de erro ao criar sem categoria", async () => {
      const { status, corpo } = await chamar("POST", "/tarefas", {
        titulo: "Sem categoria",
        data: "2027-05-12",
      });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["categoriaId: categoriaId e obrigatorio"],
      });
    });

    it("responde 422 com o envelope de erro para a categoria de outro usuario, sem criar", async () => {
      const { status, corpo } = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(2),
        titulo: "Na categoria do outro",
        data: "2027-05-12",
      });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["categoriaId: categoria nao encontrada"],
      });
    });

    it("responde 409 com o envelope de erro ao trocar para uma categoria arquivada, e o PATCH troca para uma ativa", async () => {
      const arquivada = await chamar("POST", "/categorias", { nome: "Arquivada HTTP", cor: "cinza" });
      const { id: arquivadaId } = arquivada.corpo as { id: number };
      await chamar("PATCH", `/categorias/${String(arquivadaId)}`, { arquivada: true });
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Troca de categoria",
        data: "2027-05-13",
      });
      const { tarefa } = criada.corpo as { tarefa: { id: number } };
      const caminho = `/tarefas/${String(tarefa.id)}`;

      const recusada = await chamar("PATCH", caminho, { categoriaId: arquivadaId });
      const trocada = await chamar("PATCH", caminho, { categoriaId: categoriaDe(usuario, "Sono") });

      expect(recusada.status).toBe(409);
      expect(recusada.corpo).toEqual({
        codigo: "RegraNegocioException",
        errors: ['A categoria "Arquivada HTTP" está arquivada.'],
      });
      expect(trocada.status).toBe(200);
      expect(trocada.corpo).toEqual({
        tarefa: { ...tarefa, categoriaId: categoriaDe(usuario, "Sono") },
        alteracaoId: expect.any(Number) as number,
      });
    });

    it("lista as ocorrencias do intervalo como array de objetos", async () => {
      const { status, corpo } = await chamar(
        "GET",
        "/ocorrencias?de=2026-10-05&ate=2026-10-05",
      );

      expect(status).toBe(200);
      expect(corpo).toEqual([
        {
          tarefaId: 2,
          dataOriginal: null,
          data: "2026-10-05",
          hora: null,
          horaFim: null,
          duracaoMinutos: null,
          titulo: "B",
          descricao: "seg 05, pendente (atrasada)",
          peso: 3,
          categoriaId: categoriaDe(usuario, "Atividade física"),
          concluida: false,
          naoFeita: false,
          minutosRealizados: null,
          repetida: false,
          itemBacklogId: null,
          origemBacklog: null,
        },
      ]);
    });

    it("marca e desmarca o nao fiz (200) de uma avulsa e de uma ocorrencia, com o alteracaoId", async () => {
      const avulsa = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Nao fiz pelo HTTP",
        data: "2027-05-17",
      });
      const serie = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Serie do nao fiz pelo HTTP",
        data: "2027-05-17",
        repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 2 } },
      });
      const idAvulsa = (avulsa.corpo as { tarefa: { id: number } }).tarefa.id;
      const idSerie = (serie.corpo as { tarefa: { id: number } }).tarefa.id;

      const marcada = await chamar("PUT", `/tarefas/${String(idAvulsa)}/nao-feita`, {
        naoFeita: true,
      });
      const daOcorrencia = await chamar("PUT", `/tarefas/${String(idSerie)}/nao-feita`, {
        naoFeita: true,
        dataOriginal: "2027-05-18",
      });
      const lista = await chamar("GET", "/ocorrencias?de=2027-05-17&ate=2027-05-18");
      const desmarcada = await chamar("PUT", `/tarefas/${String(idAvulsa)}/nao-feita`, {
        naoFeita: false,
      });

      expect(marcada.status).toBe(200);
      expect(marcada.corpo).toEqual({
        tarefa: expect.objectContaining({ id: idAvulsa, concluida: false, naoFeita: true }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
      expect(daOcorrencia.status).toBe(200);
      expect(daOcorrencia.corpo).toEqual({
        tarefa: expect.objectContaining({ id: idSerie, naoFeita: false }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
      expect(
        (lista.corpo as { tarefaId: number; dataOriginal: string | null; naoFeita: boolean }[])
          .filter((o) => o.tarefaId === idAvulsa || o.tarefaId === idSerie)
          .map((o) => [o.tarefaId, o.dataOriginal, o.naoFeita]),
      ).toEqual([
        [idAvulsa, null, true],
        [idSerie, "2027-05-17", false],
        [idSerie, "2027-05-18", true],
      ]);
      expect(desmarcada.status).toBe(200);
      expect((desmarcada.corpo as { tarefa: { naoFeita: boolean } }).tarefa.naoFeita).toBe(false);
    });

    it("corrige o tempo realizado (200) de uma avulsa e de uma ocorrencia, com o alteracaoId", async () => {
      const comHora = { categoriaId: categoriaDe(usuario), data: "2027-05-24", hora: "09:00", horaFim: "10:00" };
      const avulsa = await chamar("POST", "/tarefas", { ...comHora, titulo: "Tempo pelo HTTP" });
      const serie = await chamar("POST", "/tarefas", {
        ...comHora,
        titulo: "Serie do tempo pelo HTTP",
        repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 2 } },
      });
      const idAvulsa = (avulsa.corpo as { tarefa: { id: number } }).tarefa.id;
      const idSerie = (serie.corpo as { tarefa: { id: number } }).tarefa.id;
      await chamar("PUT", `/tarefas/${String(idAvulsa)}/conclusao`, { concluida: true });
      await chamar("PUT", `/tarefas/${String(idSerie)}/conclusao`, {
        concluida: true,
        dataOriginal: "2027-05-25",
      });

      const daAvulsa = await chamar("PUT", `/tarefas/${String(idAvulsa)}/tempo-realizado`, {
        minutos: 45,
      });
      const daOcorrencia = await chamar("PUT", `/tarefas/${String(idSerie)}/tempo-realizado`, {
        minutos: 75,
        dataOriginal: "2027-05-25",
      });
      const lista = await chamar("GET", "/ocorrencias?de=2027-05-24&ate=2027-05-25");

      expect(daAvulsa.status).toBe(200);
      expect(daAvulsa.corpo).toEqual({
        tarefa: expect.objectContaining({ id: idAvulsa, concluida: true, minutosRealizados: 45 }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
      expect(daOcorrencia.status).toBe(200);
      expect(daOcorrencia.corpo).toEqual({
        tarefa: expect.objectContaining({ id: idSerie, minutosRealizados: null }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
      expect(
        (lista.corpo as { tarefaId: number; dataOriginal: string | null; minutosRealizados: number | null }[])
          .filter((o) => o.tarefaId === idAvulsa || o.tarefaId === idSerie)
          .map((o) => [o.tarefaId, o.dataOriginal, o.minutosRealizados]),
      ).toEqual([
        // Na mesma hora, pelo titulo: "Serie..." antes de "Tempo...".
        [idSerie, "2027-05-24", null],
        [idAvulsa, null, 45],
        [idSerie, "2027-05-25", 75],
      ]);
    });

    it("responde 404 e 422 com o envelope de erro no tempo realizado", async () => {
      const deOutro = await chamar("PUT", `/tarefas/${String(idTarefaDoOutroUsuario)}/tempo-realizado`, {
        minutos: 30,
      });
      const foraDaFaixa = await chamar("PUT", "/tarefas/4/tempo-realizado", { minutos: 1440 });
      const pendente = await chamar("PUT", "/tarefas/4/tempo-realizado", { minutos: 30 });

      expect(deOutro).toEqual({
        status: 404,
        corpo: { codigo: "NaoEncontradoException", errors: ["Tarefa nao encontrada"] },
      });
      expect(foraDaFaixa).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["minutos: minutos deve ser no maximo 1439"],
        },
      });
      expect(pendente).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["minutos: o tempo realizado so existe na tarefa concluida"],
        },
      });
    });

    it("responde 404 e 422 com o envelope de erro no nao fiz", async () => {
      const deOutro = await chamar("PUT", `/tarefas/${String(idTarefaDoOutroUsuario)}/nao-feita`, {
        naoFeita: true,
      });
      const semMarca = await chamar("PUT", "/tarefas/4/nao-feita", {});
      const naSerieSemData = await chamar("PUT", "/tarefas/21/nao-feita", { naoFeita: true });
      const foraDaRegra = await chamar("PUT", "/tarefas/21/nao-feita", {
        naoFeita: true,
        dataOriginal: "2026-10-13",
      });

      expect(deOutro).toEqual({
        status: 404,
        corpo: { codigo: "NaoEncontradoException", errors: ["Tarefa nao encontrada"] },
      });
      expect(semMarca).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["naoFeita: naoFeita deve ser verdadeiro ou falso"],
        },
      });
      expect(naSerieSemData).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["dataOriginal: dataOriginal e obrigatoria na tarefa repetida"],
        },
      });
      expect(foraDaRegra).toEqual({
        status: 404,
        corpo: { codigo: "NaoEncontradoException", errors: ["Ocorrencia nao encontrada"] },
      });
    });

    it("cria uma serie (201), conclui uma ocorrencia e exclui outra pela query string", async () => {
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Serie HTTP",
        data: "2027-05-11",
        repeticao: {
          frequencia: "semanal",
          intervalo: 1,
          diasSemana: [5, 3],
          termino: { tipo: "apos", ocorrencias: 4 },
        },
      });
      expect(criada.status).toBe(201);
      const { tarefa } = criada.corpo as { tarefa: { id: number } };
      expect(tarefa).toEqual(
        expect.objectContaining({
          data: "2027-05-12",
          repeticao: {
            frequencia: "semanal",
            intervalo: 1,
            diasSemana: [3, 5],
            termino: { tipo: "apos", ocorrencias: 4 },
          },
        }),
      );
      const caminho = `/tarefas/${String(tarefa.id)}`;
      expect((await chamar("GET", caminho)).corpo).toEqual({ tarefa });

      const concluida = await chamar("PUT", `${caminho}/conclusao`, {
        concluida: true,
        dataOriginal: "2027-05-14",
      });
      const excluida = await chamar(
        "DELETE",
        `${caminho}?escopo=esta&dataOriginal=2027-05-19`,
      );
      const lista = await chamar(
        "GET",
        "/ocorrencias?de=2027-05-10&ate=2027-05-23",
      );

      expect(concluida.status).toBe(200);
      expect(concluida.corpo).toEqual({ tarefa, alteracaoId: expect.any(Number) as number });
      expect(excluida.status).toBe(200);
      expect(
        (lista.corpo as { tarefaId: number; dataOriginal: string; concluida: boolean }[])
          .filter((o) => o.tarefaId === tarefa.id)
          .map((o) => [o.dataOriginal, o.concluida]),
      ).toEqual([
        ["2027-05-12", false],
        ["2027-05-14", true],
        ["2027-05-21", false],
      ]);
    });

    it("responde 422 com o envelope de erro sem escopo na serie e com dataOriginal na avulsa", async () => {
      const semEscopo = await chamar(
        "DELETE",
        "/tarefas/21?dataOriginal=2026-10-14",
      );
      const naAvulsa = await chamar("PUT", "/tarefas/4/conclusao", {
        concluida: true,
        dataOriginal: "2026-10-06",
      });

      expect(semEscopo.status).toBe(422);
      expect(semEscopo.corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["escopo: escopo e obrigatorio na tarefa repetida"],
      });
      expect(naAvulsa.status).toBe(422);
      expect(naAvulsa.corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["dataOriginal: dataOriginal nao se aplica a tarefa avulsa"],
      });
    });

    it("responde 404 com o envelope de erro para a ocorrencia que nao e da serie", async () => {
      const { status, corpo } = await chamar("PUT", "/tarefas/21/conclusao", {
        concluida: true,
        dataOriginal: "2026-10-13",
      });

      expect(status).toBe(404);
      expect(corpo).toEqual({
        codigo: "NaoEncontradoException",
        errors: ["Ocorrencia nao encontrada"],
      });
    });

    it("edita uma ocorrencia pelo PATCH com escopo e dataOriginal no corpo, e responde 422 sem eles", async () => {
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Serie editada por HTTP",
        data: "2027-06-07",
        hora: "18:00",
        repeticao: {
          frequencia: "diaria",
          intervalo: 1,
          termino: { tipo: "apos", ocorrencias: 3 },
        },
      });
      const { tarefa } = criada.corpo as { tarefa: { id: number } };
      const caminho = `/tarefas/${String(tarefa.id)}`;

      const semEscopo = await chamar("PATCH", caminho, { titulo: "Sem escopo" });
      const esta = await chamar("PATCH", caminho, {
        escopo: "esta",
        dataOriginal: "2027-06-08",
        data: "2027-06-10",
        hora: null,
      });
      const seguintes = await chamar("PATCH", caminho, {
        escopo: "seguintes",
        dataOriginal: "2027-06-09",
        titulo: "Parte nova",
      });
      const lista = await chamar("GET", "/ocorrencias?de=2027-06-07&ate=2027-06-10");

      expect(semEscopo.status).toBe(422);
      expect(semEscopo.corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: [
          "escopo: escopo e obrigatorio na tarefa repetida",
          "dataOriginal: dataOriginal e obrigatoria na tarefa repetida",
        ],
      });
      expect(esta.status).toBe(200);
      expect(esta.corpo).toEqual({ tarefa, alteracaoId: expect.any(Number) as number });
      expect(seguintes.status).toBe(200);
      const nova = (seguintes.corpo as { tarefa: { id: number } }).tarefa;
      expect(nova).toEqual(
        expect.objectContaining({
          titulo: "Parte nova",
          data: "2027-06-09",
          repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 1 } },
        }),
      );
      expect(
        (lista.corpo as { tarefaId: number; dataOriginal: string; data: string; hora: string | null }[])
          .filter((o) => o.tarefaId === tarefa.id || o.tarefaId === nova.id)
          .map((o) => [o.tarefaId, o.dataOriginal, o.data, o.hora]),
      ).toEqual([
        [tarefa.id, "2027-06-07", "2027-06-07", "18:00"],
        [nova.id, "2027-06-09", "2027-06-09", "18:00"],
        [tarefa.id, "2027-06-08", "2027-06-10", null],
      ]);
    });

    it("mede o custo de GET /ocorrencias com a massa: um mes e 3660 dias", async () => {
      const medir = async (
        de: string,
        ate: string,
      ): Promise<{ ms: number; total: number }> => {
        const tempos: number[] = [];
        let total = 0;
        // A primeira rodada aquece; vale a melhor das outras tres.
        for (let rodada = 0; rodada < 4; rodada++) {
          const inicio = performance.now();
          const { status, corpo } = await chamar(
            "GET",
            `/ocorrencias?de=${de}&ate=${ate}`,
          );
          tempos.push(performance.now() - inicio);
          expect(status).toBe(200);
          total = (corpo as unknown[]).length;
        }
        return { ms: Math.min(...tempos.slice(1)), total };
      };

      const mes = await medir("2026-10-01", "2026-10-31");
      const periodoMaximo = await medir("2026-01-01", "2036-01-09");
      console.log(
        `custo: mes ${mes.ms.toFixed(1)} ms (${String(mes.total)} ocorrencias); ` +
          `3660 dias ${periodoMaximo.ms.toFixed(1)} ms (${String(periodoMaximo.total)})`,
      );

      expect(mes.total).toBe(28);
      // Folga larga: a guarda e contra um caminho patologico (consulta por
      // serie, expansao desde muito antes), nao uma meta de desempenho.
      expect(mes.ms).toBeLessThan(300);
      expect(periodoMaximo.ms).toBeLessThan(300);
    });

    it("responde 422 para de depois de ate", async () => {
      const { status } = await chamar(
        "GET",
        "/ocorrencias?de=2026-10-31&ate=2026-10-01",
      );

      expect(status).toBe(422);
    });
  });
});
