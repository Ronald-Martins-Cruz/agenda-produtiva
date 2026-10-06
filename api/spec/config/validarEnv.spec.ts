import { describe, expect, it } from "vitest";
import { validarEnv } from "../../src/config/validarEnv.js";

/**
 * As 17 variaveis sao todas obrigatorias, e `carregarEnv` valida apenas o
 * conteudo do arquivo de ambiente — nao `process.env`. Ou seja: uma linha
 * comentada no `.env` equivale a variavel ausente e a API nao sobe. O bloco
 * `it.each` abaixo trava exatamente essa garantia, uma variavel por vez.
 */
function criarVariaveisValidas(): Record<string, string | undefined> {
  return {
    ENVIRONMENT: "test",
    PORT: "4000",
    DB_HOST: "127.0.0.1",
    DB_PORT: "5432",
    DB_USER: "usuario",
    DB_PASSWORD: "senha",
    DB_NAME: "banco",
    ORIGIN: "http://localhost:5173, http://localhost:4173",
    COOKIE_SECURE: "false",
    SAME_SITE: "lax",
    COOKIE_MAX_AGE_MS: "86400000",
    JWT_SECRET: "segredo",
    JWT_EXPIRACAO: "15m",
    JWT_ISSUER: "api",
    JWT_AUDIENCE: "app",
    PEPPER: "pimenta",
    BCRYPT_ROUNDS: "12",
  };
}

describe("validarEnv", () => {
  it("devolve as variaveis convertidas e tipadas", () => {
    expect(validarEnv(criarVariaveisValidas())).toEqual({
      environment: "test",
      port: 4000,
      dbHost: "127.0.0.1",
      dbPort: 5432,
      dbUser: "usuario",
      dbPassword: "senha",
      dbName: "banco",
      origin: ["http://localhost:5173", "http://localhost:4173"],
      cookie: {
        secure: false,
        sameSite: "lax",
        maxAge: 86_400_000,
      },
      autenticacao: {
        jwtSecret: "segredo",
        jwtExpiracao: "15m",
        issuer: "api",
        audience: "app",
        pepper: "pimenta",
        bcryptRounds: 12,
      },
    });
  });

  it.each(Object.keys(criarVariaveisValidas()))(
    "rejeita a ausencia de %s",
    (nome) => {
      const variaveis = criarVariaveisValidas();
      delete variaveis[nome];

      expect(() => validarEnv(variaveis)).toThrow(
        "Configuracao de ambiente invalida",
      );
    },
  );

  it.each([
    ["ENVIRONMENT", "homologation"],
    ["PORT", "0"],
    ["DB_PORT", "65536"],
    ["ORIGIN", ","],
    ["COOKIE_SECURE", "sim"],
    ["SAME_SITE", "invalid"],
    ["COOKIE_MAX_AGE_MS", "0"],
    ["JWT_EXPIRACAO", "para sempre"],
    ["BCRYPT_ROUNDS", "15"],
  ])("rejeita valor invalido de %s", (nome, valor) => {
    const variaveis = criarVariaveisValidas();
    variaveis[nome] = valor;

    expect(() => validarEnv(variaveis)).toThrow(
      "Configuracao de ambiente invalida",
    );
  });
});
