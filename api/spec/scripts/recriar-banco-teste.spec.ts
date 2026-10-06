import { createRequire } from "node:module";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../src/config/env.js";

type Variaveis = Record<string, string | undefined>;
type Opcoes = { arquivosEnvDevelopment?: string[]; raizApi?: string };
type Recriar = (variaveis: Variaveis, opcoes?: Opcoes) => Promise<void>;

const exigir = createRequire(import.meta.url);
const { recriarBancoTeste, envDevelopmentDaPrincipal } = exigir(
  "../../scripts/recriar-banco-teste.cjs",
) as {
  recriarBancoTeste: Recriar;
  envDevelopmentDaPrincipal: (diretorio: string) => string | undefined;
};

const env = carregarEnv();
const bancoDescartavel = `${env.dbName}_spec_recriar`;
// Valido, mas so funciona citado no SQL: comeca com digito.
const bancoSoCitado = `0_spec_recriar_${env.dbName}`;
const TEMPO_LIMITE_MS = 30_000;

function variaveisDe(dbName: string, extras: Variaveis = {}): Variaveis {
  return {
    ENVIRONMENT: "test",
    DB_NAME: dbName,
    DB_HOST: env.dbHost,
    DB_PORT: String(env.dbPort),
    DB_USER: env.dbUser,
    DB_PASSWORD: env.dbPassword,
    ...extras,
  };
}

describe("recriar-banco-teste.cjs", () => {
  let manutencao: Client;
  let diretorio = "";

  async function bancoExiste(nome: string): Promise<boolean> {
    const r = await manutencao.query(
      "select 1 from pg_database where datname = $1",
      [nome],
    );
    return r.rowCount === 1;
  }

  beforeAll(async () => {
    if (env.environment !== "test") {
      throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
    }
    diretorio = await fs.mkdtemp(path.join(os.tmpdir(), "recriar-"));
    manutencao = new Client({
      database: "postgres",
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    await manutencao.connect();
    await manutencao.query(
      `drop database if exists ${manutencao.escapeIdentifier(bancoDescartavel)}`,
    );
    await manutencao.query(
      `drop database if exists ${manutencao.escapeIdentifier(bancoSoCitado)}`,
    );
  });

  afterAll(async () => {
    await manutencao.query(
      `drop database if exists ${manutencao.escapeIdentifier(bancoDescartavel)}`,
    );
    await manutencao.query(
      `drop database if exists ${manutencao.escapeIdentifier(bancoSoCitado)}`,
    );
    await manutencao.end();
    await fs.rm(diretorio, { recursive: true, force: true });
  });

  it("recusa quando ENVIRONMENT nao e test", async () => {
    await expect(
      recriarBancoTeste(
        variaveisDe(bancoDescartavel, { ENVIRONMENT: "development" }),
      ),
    ).rejects.toThrow(/ENVIRONMENT/);
    expect(await bancoExiste(bancoDescartavel)).toBe(false);
  });

  it("recusa quando DB_NAME e o do .env.development", async () => {
    const arquivo = path.join(diretorio, ".env.development");
    await fs.writeFile(arquivo, `DB_NAME=${bancoDescartavel}\n`, "utf8");

    await expect(
      recriarBancoTeste(variaveisDe(bancoDescartavel), {
        arquivosEnvDevelopment: [arquivo],
      }),
    ).rejects.toThrow(/desenvolvimento/);
    expect(await bancoExiste(bancoDescartavel)).toBe(false);
  });

  it("recusa quando DB_NAME e o do segundo arquivo da lista (a principal)", async () => {
    const local = path.join(diretorio, "local.env");
    const principal = path.join(diretorio, "principal.env");
    await fs.writeFile(local, "DB_NAME=outro_banco\n", "utf8");
    await fs.writeFile(principal, `DB_NAME=${bancoDescartavel}\n`, "utf8");

    await expect(
      recriarBancoTeste(variaveisDe(bancoDescartavel), {
        arquivosEnvDevelopment: [local, principal],
      }),
    ).rejects.toThrow(/desenvolvimento/);
    expect(await bancoExiste(bancoDescartavel)).toBe(false);
  });

  function montarRepositorioComVaga(): { principal: string; vaga: string } {
    const git = (cwd: string, ...args: string[]): void => {
      execFileSync(
        "git",
        ["-c", "user.name=t", "-c", "user.email=t@t", ...args],
        { cwd, stdio: "ignore" },
      );
    };
    const base = mkdtempSync(path.join(diretorio, "repo-"));
    const principal = path.join(base, "principal");
    const vaga = path.join(base, "vaga");
    mkdirSync(path.join(principal, "api"), { recursive: true });
    git(principal, "init", "-q");
    writeFileSync(path.join(principal, "a.txt"), "x");
    git(principal, "add", "a.txt");
    git(principal, "commit", "-q", "-m", "x");
    git(principal, "worktree", "add", "-q", "--detach", vaga);
    mkdirSync(path.join(vaga, "api"), { recursive: true });
    return { principal, vaga };
  }

  it("o resolvedor devolve o .env.development da raiz da principal, de dentro de uma worktree", () => {
    const { principal, vaga } = montarRepositorioComVaga();

    const esperado = path.join(principal, "api", ".env.development");
    expect(envDevelopmentDaPrincipal(path.join(principal, "api"))).toBe(
      esperado,
    );
    expect(envDevelopmentDaPrincipal(path.join(vaga, "api"))).toBe(esperado);
  });

  it("o resolvedor devolve undefined fora de um repositorio git", () => {
    const anterior = process.env.GIT_CEILING_DIRECTORIES;
    process.env.GIT_CEILING_DIRECTORIES = path.dirname(diretorio);
    try {
      expect(envDevelopmentDaPrincipal(diretorio)).toBeUndefined();
    } finally {
      if (anterior === undefined) delete process.env.GIT_CEILING_DIRECTORIES;
      else process.env.GIT_CEILING_DIRECTORIES = anterior;
    }
  });

  it("por padrao, dentro de uma vaga, recusa o DB_NAME do .env.development da principal", async () => {
    const { principal, vaga } = montarRepositorioComVaga();
    writeFileSync(
      path.join(principal, "api", ".env.development"),
      `DB_NAME=${bancoDescartavel}
`,
    );

    await expect(
      // Host inalcancavel: se a guarda falhar, nada e apagado.
      recriarBancoTeste(
        variaveisDe(bancoDescartavel, { DB_HOST: "127.0.0.1", DB_PORT: "1" }),
        { raizApi: path.join(vaga, "api") },
      ),
    ).rejects.toThrow(/desenvolvimento/);
  });

  it("recusa nome fora de [a-z0-9_] e cita o identificador", async () => {
    const nome = 'x"; drop database postgres; --';

    await expect(
      recriarBancoTeste(variaveisDe(nome), {
        arquivosEnvDevelopment: [path.join(diretorio, "inexistente")],
      }),
    ).rejects.toThrow(/Recusado.*\[a-z0-9_\].*drop database postgres/);
  });

  it("recria de fato: o banco volta vazio", { timeout: TEMPO_LIMITE_MS }, async () => {
    const opcoes = {
      arquivosEnvDevelopment: [path.join(diretorio, "inexistente")],
    };
    await recriarBancoTeste(variaveisDe(bancoDescartavel), opcoes);
    expect(await bancoExiste(bancoDescartavel)).toBe(true);

    const dentro = new Client({
      database: bancoDescartavel,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    await dentro.connect();
    await dentro.query("create table sobra (x int)");
    await dentro.end();

    await recriarBancoTeste(variaveisDe(bancoDescartavel), opcoes);

    const depois = new Client({
      database: bancoDescartavel,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    await depois.connect();
    const r = await depois.query<{ t: string | null }>(
      "select to_regclass('sobra') as t",
    );
    await depois.end();
    expect(r.rows[0]?.t).toBeNull();
  });

  it("recria um nome valido que so funciona citado", { timeout: TEMPO_LIMITE_MS }, async () => {
    const opcoes = {
      arquivosEnvDevelopment: [path.join(diretorio, "inexistente")],
    };

    await recriarBancoTeste(variaveisDe(bancoSoCitado), opcoes);

    expect(await bancoExiste(bancoSoCitado)).toBe(true);
  });
});
