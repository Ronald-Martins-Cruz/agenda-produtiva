const { execFileSync } = require("node:child_process");
const path = require("node:path");
const dotenv = require("dotenv");
const { Client } = require("pg");

const raizApi = path.resolve(__dirname, "..");
const NOME_VALIDO = /^[a-z0-9_]+$/;

function obrigatoria(variaveis, nome) {
  const valor = variaveis[nome];
  if (!valor) {
    throw new Error(`Variavel de ambiente obrigatoria ausente: ${nome}`);
  }
  return valor;
}

// So o DB_NAME interessa; o arquivo pode nao existir (nas vagas nao existe).
function nomeDoBancoDeDesenvolvimento(arquivo) {
  const resultado = dotenv.config({ path: arquivo, quiet: true, processEnv: {} });
  if (resultado.error) return undefined;
  return resultado.parsed?.DB_NAME;
}

/**
 * `api/.env.development` da worktree principal, achada pelo diretorio comum do
 * git (o pai dele e a raiz da principal). `undefined` se o git falhar. Nas
 * vagas o arquivo local nao existe, mas o servidor e o mesmo: sem isso, um
 * DB_NAME errado apagaria o banco de uso real.
 */
function envDevelopmentDaPrincipal(diretorio) {
  try {
    const comum = execFileSync(
      "git",
      ["rev-parse", "--path-format=absolute", "--git-common-dir"],
      { cwd: diretorio, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    if (!comum) return undefined;
    return path.join(path.dirname(comum), "api", ".env.development");
  } catch {
    return undefined;
  }
}

/**
 * Apaga e cria de novo o banco `variaveis.DB_NAME`, conectado ao banco de
 * manutencao `postgres`. Nao aplica migracoes: o `db:seed` ja faz isso.
 * `opcoes.arquivosEnvDevelopment` troca a lista de `.env.development` consultados
 * na salvaguarda contra o banco de desenvolvimento (existe para o spec); o
 * padrao e o local e o da worktree principal.
 * `opcoes.raizApi` troca a pasta `api/` usada no padrao (tambem para o spec).
 */
async function recriarBancoTeste(variaveis, opcoes = {}) {
  if (variaveis.ENVIRONMENT !== "test") {
    throw new Error(
      `Recusado: ENVIRONMENT deve ser test (recebido: ${variaveis.ENVIRONMENT ?? "ausente"})`,
    );
  }
  const banco = obrigatoria(variaveis, "DB_NAME");
  if (!NOME_VALIDO.test(banco)) {
    throw new Error(
      `Recusado: DB_NAME so aceita [a-z0-9_] (recebido: ${banco})`,
    );
  }
  const raiz = opcoes.raizApi ?? raizApi;
  const arquivosDev = opcoes.arquivosEnvDevelopment ?? [
    path.join(raiz, ".env.development"),
    envDevelopmentDaPrincipal(raiz),
  ];
  if (
    arquivosDev.some(
      (arquivo) =>
        arquivo !== undefined && nomeDoBancoDeDesenvolvimento(arquivo) === banco,
    )
  ) {
    throw new Error(
      `Recusado: ${banco} e o banco de desenvolvimento (uso real do usuario)`,
    );
  }

  const cliente = new Client({
    database: "postgres",
    host: obrigatoria(variaveis, "DB_HOST"),
    port: Number(variaveis.DB_PORT || 5432),
    user: obrigatoria(variaveis, "DB_USER"),
    password: obrigatoria(variaveis, "DB_PASSWORD"),
  });
  await cliente.connect();
  try {
    // Alem da guarda [a-z0-9_], o identificador vai citado no SQL.
    const identificador = cliente.escapeIdentifier(banco);
    await cliente.query(`drop database if exists ${identificador} with (force)`);
    await cliente.query(`create database ${identificador}`);
  } finally {
    await cliente.end();
  }
}

module.exports = { recriarBancoTeste, envDevelopmentDaPrincipal };

if (require.main === module) {
  const caminho = path.join(raizApi, ".env.test");
  const resultado = dotenv.config({ path: caminho, quiet: true, processEnv: {} });
  if (resultado.error) {
    console.error(`Nao foi possivel carregar ${caminho}`);
    process.exit(1);
  }
  const variaveis = resultado.parsed ?? {};
  recriarBancoTeste(variaveis)
    .then(() => console.log(`Banco ${variaveis.DB_NAME} recriado (vazio).`))
    .catch((erro) => {
      console.error(erro.message);
      process.exit(1);
    });
}
