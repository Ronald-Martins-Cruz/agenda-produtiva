import { z } from "zod";

const AMBIENTES_VALIDOS = ["development", "test", "production"] as const;
const COOKIE_SAME_SITE_VALIDOS = ["strict", "lax", "none"] as const;
const UNIDADES_EXPIRACAO_JWT = [
  "years",
  "year",
  "yrs",
  "yr",
  "y",
  "weeks",
  "week",
  "w",
  "days",
  "day",
  "d",
  "hours",
  "hour",
  "hrs",
  "hr",
  "h",
  "minutes",
  "minute",
  "mins",
  "min",
  "m",
  "seconds",
  "second",
  "secs",
  "sec",
  "s",
  "milliseconds",
  "millisecond",
  "msecs",
  "msec",
  "ms",
] as const;

type VariaveisAmbiente = Record<string, string | undefined>;

function textoObrigatorio(nome: string) {
  return z
    .string({ error: `Variavel de ambiente obrigatoria ausente: ${nome}` })
    .refine((valor) => valor.trim() !== "", {
      error: `Variavel de ambiente obrigatoria ausente: ${nome}`,
    });
}

function numeroInteiroNoIntervalo(
  nome: string,
  minimo: number,
  maximo: number,
) {
  const mensagem =
    `Variavel de ambiente ${nome} deve ser um numero inteiro ` +
    `entre ${minimo} e ${maximo}`;

  return z.coerce
    .number({ error: mensagem })
    .int({ error: mensagem })
    .min(minimo, { error: mensagem })
    .max(maximo, { error: mensagem });
}

const booleanoSchema = (nome: string) =>
  z
    .enum(["true", "false"], {
      error: `Variavel de ambiente ${nome} deve ser "true" ou "false"`,
    })
    .transform((valor) => valor === "true");

const origensSchema = textoObrigatorio("ORIGIN")
  .transform((valor) =>
    valor
      .split(",")
      .map((origem) => origem.trim())
      .filter((origem) => origem !== ""),
  )
  .refine((origens) => origens.length > 0, {
    error: "Variavel de ambiente ORIGIN deve conter ao menos um valor",
  });

const unidadeExpiracaoJwtSchema = z.enum(UNIDADES_EXPIRACAO_JWT);
const expiracaoJwtSchema = textoObrigatorio("JWT_EXPIRACAO")
  .transform((valor) => valor.trim().toLowerCase())
  .pipe(
    z.union(
      [
        z.templateLiteral([z.number()]),
        z.templateLiteral([z.number(), unidadeExpiracaoJwtSchema]),
        z.templateLiteral([z.number(), " ", unidadeExpiracaoJwtSchema]),
      ],
      {
        error:
          "Variavel de ambiente JWT_EXPIRACAO deve ser uma duracao valida, como 15m, 2h ou 7d",
      },
    ),
  );

const variaveisEnvSchema = z
  .object({
    ENVIRONMENT: z.enum(AMBIENTES_VALIDOS, {
      error:
        "Variavel de ambiente ENVIRONMENT deve ser development, test ou production",
    }),
    PORT: numeroInteiroNoIntervalo("PORT", 1, 65_535),
    DB_HOST: textoObrigatorio("DB_HOST"),
    DB_PORT: numeroInteiroNoIntervalo("DB_PORT", 1, 65_535),
    DB_USER: textoObrigatorio("DB_USER"),
    DB_PASSWORD: textoObrigatorio("DB_PASSWORD"),
    DB_NAME: textoObrigatorio("DB_NAME"),
    ORIGIN: origensSchema,
    COOKIE_SECURE: booleanoSchema("COOKIE_SECURE"),
    SAME_SITE: z.enum(COOKIE_SAME_SITE_VALIDOS, {
      error:
        "Variavel de ambiente SAME_SITE deve ser strict, lax ou none",
    }),
    COOKIE_MAX_AGE_MS: numeroInteiroNoIntervalo(
      "COOKIE_MAX_AGE_MS",
      1,
      Number.MAX_SAFE_INTEGER,
    ),
    JWT_SECRET: textoObrigatorio("JWT_SECRET"),
    JWT_EXPIRACAO: expiracaoJwtSchema,
    JWT_ISSUER: textoObrigatorio("JWT_ISSUER"),
    JWT_AUDIENCE: textoObrigatorio("JWT_AUDIENCE"),
    PEPPER: textoObrigatorio("PEPPER"),
    BCRYPT_ROUNDS: numeroInteiroNoIntervalo("BCRYPT_ROUNDS", 4, 14),
  })
  .transform((variaveis) => ({
    environment: variaveis.ENVIRONMENT,
    port: variaveis.PORT,
    dbHost: variaveis.DB_HOST,
    dbPort: variaveis.DB_PORT,
    dbUser: variaveis.DB_USER,
    dbPassword: variaveis.DB_PASSWORD,
    dbName: variaveis.DB_NAME,
    origin: variaveis.ORIGIN,
    cookie: {
      secure: variaveis.COOKIE_SECURE,
      sameSite: variaveis.SAME_SITE,
      maxAge: variaveis.COOKIE_MAX_AGE_MS,
    },
    autenticacao: {
      jwtSecret: variaveis.JWT_SECRET,
      jwtExpiracao: variaveis.JWT_EXPIRACAO,
      issuer: variaveis.JWT_ISSUER,
      audience: variaveis.JWT_AUDIENCE,
      pepper: variaveis.PEPPER,
      bcryptRounds: variaveis.BCRYPT_ROUNDS,
    },
  }));

export type Env = z.infer<typeof variaveisEnvSchema>;

export function validarEnv(variaveis: VariaveisAmbiente): Env {
  const resultado = variaveisEnvSchema.safeParse(variaveis);
  if (!resultado.success) {
    const mensagens = resultado.error.issues.map((issue) => issue.message);
    throw new Error(
      `Configuracao de ambiente invalida: ${mensagens.join("; ")}`,
    );
  }

  return resultado.data;
}
