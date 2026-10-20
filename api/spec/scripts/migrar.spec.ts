import { createRequire } from "node:module";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Client } from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarEnv } from "../../src/config/env.js";

type Resultado = { aplicadas: string[]; adotadas: string[] };
type Migrar = (
  arquivoEnv: string,
  opcoes?: { diretorio?: string; schema?: string },
) => Promise<Resultado>;

const exigir = createRequire(import.meta.url);
const { migrar } = exigir("../../scripts/migrar.cjs") as { migrar: Migrar };

const env = carregarEnv();
const schema = "spec_migrar";
const ARQUIVO_ENV = ".env.test";

describe("migrar.cjs", () => {
  let diretorio = "";
  let cliente: Client;

  const rodar = (): Promise<Resultado> =>
    migrar(ARQUIVO_ENV, { diretorio, schema });
  const escrever = (nome: string, conteudo: string): Promise<void> =>
    fs.writeFile(path.join(diretorio, nome), conteudo, "utf8");

  async function existe(tabela: string): Promise<boolean> {
    const r = await cliente.query<{ t: string | null }>(
      "select to_regclass($1) as t",
      [`${schema}.${tabela}`],
    );
    return r.rows[0]?.t !== null;
  }

  beforeEach(async () => {
    if (env.environment !== "test") {
      throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
    }
    diretorio = await fs.mkdtemp(path.join(os.tmpdir(), "migracoes-"));
    cliente = new Client({
      database: env.dbName,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    await cliente.connect();
    await cliente.query(`drop schema if exists ${schema} cascade`);
  });

  afterEach(async () => {
    await cliente.query(`drop schema if exists ${schema} cascade`);
    await cliente.end();
    await fs.rm(diretorio, { recursive: true, force: true });
  });

  it("aplica as pendentes em ordem e nao repete", async () => {
    await escrever("002-b.sql", "create table b (x int references a (x));");
    await escrever("001-a.sql", "create table a (x int primary key);");

    expect((await rodar()).aplicadas).toEqual(["001-a.sql", "002-b.sql"]);
    expect(await existe("b")).toBe(true);

    const segunda = await rodar();
    expect(segunda.aplicadas).toEqual([]);
    expect(segunda.adotadas).toEqual([]);

    await escrever("003-c.sql", "create table c (x int);");
    expect((await rodar()).aplicadas).toEqual(["003-c.sql"]);
  });

  it("reprova citando o arquivo ja aplicado que mudou", async () => {
    await escrever("001-a.sql", "create table a (x int);");
    await rodar();
    await escrever("001-a.sql", "create table a (x int, y int);");

    await expect(rodar()).rejects.toThrow(/001-a\.sql/);
  });

  it("uma migracao que falha nao e registrada nem deixa rastro", async () => {
    await escrever("001-a.sql", "create table a (x int); select 1/0;");

    await expect(rodar()).rejects.toThrow(/001-a\.sql/);
    expect(await existe("a")).toBe(false);
    const r = await cliente.query(`select 1 from ${schema}.migracao`);
    expect(r.rowCount).toBe(0);
  });

  it("adota a 001 quando ha usuario e nao ha migracao", async () => {
    await cliente.query(`create schema ${schema}`);
    await cliente.query(`create table ${schema}.usuario (id int)`);
    // Se a 001 rodasse, falharia: a tabela ja existe.
    await escrever("001-usuario.sql", "create table usuario (id int);");

    const r = await rodar();

    expect(r.adotadas).toEqual(["001-usuario.sql"]);
    expect(r.aplicadas).toEqual([]);
    expect((await rodar()).adotadas).toEqual([]);
  });

  it("a mesma migracao em CRLF e em LF nao reprova", async () => {
    await escrever("001-a.sql", "create table a (\n  x int\n);\n");
    await rodar();
    await escrever("001-a.sql", "create table a (\r\n  x int\r\n);\r\n");

    expect((await rodar()).aplicadas).toEqual([]);
  });

  // A API conecta com um papel so de DML; a migracao, que e DDL, usa o par
  // DB_MIGRACAO_USER / DB_MIGRACAO_PASSWORD quando ele existe no .env.
  describe("credenciais de migracao", () => {
    async function escreverEnv(linhas: string[]): Promise<string> {
      const arquivo = path.join(diretorio, ".env.migracao");
      await fs.writeFile(
        arquivo,
        [
          "ENVIRONMENT=test",
          `DB_NAME=${env.dbName}`,
          `DB_HOST=${env.dbHost}`,
          `DB_PORT=${String(env.dbPort)}`,
          // Um DB_USER que nao existe: se o migrador o usasse, a conexao cairia.
          "DB_USER=papel_que_nao_existe",
          "DB_PASSWORD=nada",
          ...linhas,
          "",
        ].join("\n"),
        "utf8",
      );
      return arquivo;
    }

    it("com DB_MIGRACAO_USER e DB_MIGRACAO_PASSWORD, migra com esse par e nao com o DB_USER", async () => {
      const arquivoEnv = await escreverEnv([
        `DB_MIGRACAO_USER=${env.dbUser}`,
        `DB_MIGRACAO_PASSWORD="${env.dbPassword}"`,
      ]);
      await escrever("001-a.sql", "create table a (x int);");

      const r = await migrar(arquivoEnv, { diretorio, schema });

      expect(r.aplicadas).toEqual(["001-a.sql"]);
      expect(await existe("a")).toBe(true);
    });

    it("DB_MIGRACAO_USER sem DB_MIGRACAO_PASSWORD e recusado com a variavel no erro", async () => {
      const arquivoEnv = await escreverEnv([`DB_MIGRACAO_USER=${env.dbUser}`]);
      await escrever("001-a.sql", "create table a (x int);");

      await expect(migrar(arquivoEnv, { diretorio, schema })).rejects.toThrow(
        /DB_MIGRACAO_PASSWORD/,
      );
    });
  });
});
