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

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa: usuario 1 (005-usuarios-login.sql) com a lista inicial
// de 007-categorias.sql (Saude = 1, Sono = 2, FAR = 6, Carreira = 9). Os
// testes que escrevem criam as proprias categorias.
const usuario = 1;
const saude = 1;
const sono = 2;
const saudeDoOutroUsuario = 13;

type Resultado = { status: number; corpo: unknown };
type CategoriaHttp = {
  id: number;
  nome: string;
  cor: string | null;
  paiId: number | null;
  arquivada: boolean;
  subcategorias: CategoriaHttp[];
};

describe("CategoriaControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";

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

  function cookieDe(usuarioId: number): string {
    return `sessao=${new EmissorTokenSessaoJWT(env.autenticacao).emitir(usuarioId)}`;
  }

  async function chamar(
    metodo: string,
    caminho: string,
    corpo?: unknown,
    usuarioId: number | null = usuario,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: {
        ...(usuarioId === null ? {} : { Cookie: cookieDe(usuarioId) }),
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
      ["GET", "/categorias"],
      ["POST", "/categorias"],
      ["PATCH", "/categorias/1"],
      ["DELETE", "/categorias/1"],
    ])("%s %s sem sessao responde 401", async (metodo, caminho) => {
      const corpoDaChamada = metodo === "GET" ? undefined : {};
      const { status, corpo } = await chamar(
        metodo,
        caminho,
        corpoDaChamada,
        null,
      );

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("GET responde 200 com a arvore do usuario", async () => {
      const { status, corpo } = await chamar("GET", "/categorias");

      expect(status).toBe(200);
      const categorias = corpo as CategoriaHttp[];
      expect(categorias.map((categoria) => categoria.nome)).toEqual([
        "Carreira",
        "FAR",
        "Saúde",
      ]);
      expect(categorias[2]).toEqual({
        id: saude,
        nome: "Saúde",
        cor: "verde",
        paiId: null,
        arquivada: false,
        subcategorias: [
          { id: 5, nome: "Alimentação", cor: null, paiId: saude, arquivada: false, subcategorias: [] },
          { id: 4, nome: "Atividade física", cor: null, paiId: saude, arquivada: false, subcategorias: [] },
          { id: sono, nome: "Sono", cor: null, paiId: saude, arquivada: false, subcategorias: [] },
          { id: 3, nome: "Tratamento da dor", cor: null, paiId: saude, arquivada: false, subcategorias: [] },
        ],
      });
    });

    it("cria (201), edita e arquiva (200) e exclui (204) uma categoria", async () => {
      const criada = await chamar("POST", "/categorias", {
        nome: " Leitura ",
        cor: "anil",
      });
      expect(criada.status).toBe(201);
      const { id } = criada.corpo as CategoriaHttp;
      expect(criada.corpo).toEqual({
        id: expect.any(Number) as number,
        nome: "Leitura",
        cor: "anil",
        paiId: null,
        arquivada: false,
        subcategorias: [],
      });

      const subcategoria = await chamar("POST", "/categorias", {
        nome: "Romances",
        paiId: id,
      });
      expect(subcategoria.status).toBe(201);
      const idSubcategoria = (subcategoria.corpo as CategoriaHttp).id;

      const editada = await chamar("PATCH", `/categorias/${String(id)}`, {
        nome: "Leituras",
        cor: "roxo",
        arquivada: true,
      });
      expect(editada.status).toBe(200);
      expect(editada.corpo).toEqual({
        id,
        nome: "Leituras",
        cor: "roxo",
        paiId: null,
        arquivada: true,
        subcategorias: [
          {
            id: idSubcategoria,
            nome: "Romances",
            cor: null,
            paiId: id,
            arquivada: true,
            subcategorias: [],
          },
        ],
      });

      const excluida = await chamar("DELETE", `/categorias/${String(id)}`);
      expect(excluida).toEqual({ status: 204, corpo: undefined });
      const depois = (await chamar("GET", "/categorias")).corpo as CategoriaHttp[];
      expect(depois.map((categoria) => categoria.id)).not.toContain(id);
    });

    it("responde 409 com o envelope de erro e a mensagem em pt-BR", async () => {
      const { status, corpo } = await chamar("POST", "/categorias", {
        nome: "SONO",
        paiId: saude,
      });

      expect(status).toBe(409);
      expect(corpo).toEqual({
        codigo: "RegraNegocioException",
        errors: ['"Saúde" já tem uma subcategoria chamada "Sono".'],
      });
    });

    it("responde 422 com o envelope de erro para entrada invalida", async () => {
      const { status, corpo } = await chamar("PATCH", `/categorias/${String(sono)}`, {
        cor: "azul",
      });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["cor: a subcategoria nao tem cor"],
      });
    });

    it.each([
      ["PATCH", { nome: "Tomada" }],
      ["DELETE", undefined],
    ])("%s na categoria de outro usuario responde 404", async (metodo, corpoDaChamada) => {
      const { status, corpo } = await chamar(
        metodo,
        `/categorias/${String(saudeDoOutroUsuario)}`,
        corpoDaChamada,
      );

      expect(status).toBe(404);
      expect(corpo).toEqual({
        codigo: "NaoEncontradoException",
        errors: ["Categoria nao encontrada"],
      });
    });
  });

  describe("POST /usuarios", () => {
    it("o usuario criado pela rota ja tem a lista inicial", async () => {
      const cadastro = await chamar("POST", "/usuarios", {
        nome: "Usuario com categorias",
        email: "usuario.categorias@example.com",
        senha: "senha-valida-123",
      });
      expect(cadastro.status).toBe(201);
      const novo = (cadastro.corpo as { usuario: { id: number } }).usuario.id;

      const { status, corpo } = await chamar(
        "GET",
        "/categorias",
        undefined,
        novo,
      );

      expect(status).toBe(200);
      const nomes = (corpo as CategoriaHttp[]).map((categoria) => [
        categoria.nome,
        categoria.cor,
        categoria.subcategorias.map((subcategoria) => subcategoria.nome),
      ]);
      expect(nomes).toEqual([
        ["Carreira", "azul", ["Concursos", "Faculdade", "Trabalho"]],
        ["FAR", "rosa", ["Aparência", "Habilidades sociais"]],
        [
          "Saúde",
          "verde",
          ["Alimentação", "Atividade física", "Sono", "Tratamento da dor"],
        ],
      ]);
    });
  });
});
