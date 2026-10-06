const fs = require("node:fs/promises");
const { createHmac } = require("node:crypto");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const { Client } = require("pg");
const { migrar } = require("./migrar.cjs");

const raizApi = path.resolve(__dirname, "..");

function carregarVariaveisAmbiente() {
  const caminhoArquivoEnv = path.join(raizApi, ".env.test");
  const resultado = dotenv.config({
    path: caminhoArquivoEnv,
    quiet: true,
  });

  if (resultado.error) {
    throw new Error(`Nao foi possivel carregar ${caminhoArquivoEnv}`, {
      cause: resultado.error,
    });
  }

  return resultado.parsed ?? {};
}

function obrigatoria(variaveis, nome) {
  const valor = variaveis[nome];
  if (!valor) {
    throw new Error(`Variavel de ambiente obrigatoria ausente: ${nome}`);
  }
  return valor;
}

function numeroOpcional(variaveis, nome, valorPadrao) {
  const valor = variaveis[nome];
  if (valor === undefined || valor === "") {
    return valorPadrao;
  }

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) {
    throw new Error(
      `Variavel de ambiente ${nome} deve ser um numero inteiro positivo`,
    );
  }

  return numero;
}

function inteiroObrigatorioEmIntervalo(variaveis, nome, minimo, maximo) {
  const numero = Number(obrigatoria(variaveis, nome));
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new Error(
      `Variavel de ambiente ${nome} deve ser um numero inteiro entre ${minimo} e ${maximo}`,
    );
  }

  return numero;
}

function validarAmbienteSeguro(variaveis) {
  const ambiente = (variaveis.ENVIRONMENT || "").trim().toLowerCase();
  if (ambiente !== "test") {
    throw new Error("O seed so pode ser executado com ENVIRONMENT=test");
  }
}

/**
 * Reproduz o que a API faz ao gravar uma senha: HMAC-SHA256 com o PEPPER e
 * depois bcrypt. O hash e calculado a cada execucao, com a configuracao do
 * ambiente corrente, porque um hash fixo no `.sql` deixaria de validar assim
 * que o PEPPER mudasse.
 */
async function gerarSenhaHash(variaveis, senha) {
  const senhaComPimenta = createHmac("sha256", obrigatoria(variaveis, "PEPPER"))
    .update(senha)
    .digest("hex");
  const bcryptRounds = inteiroObrigatorioEmIntervalo(
    variaveis,
    "BCRYPT_ROUNDS",
    4,
    14,
  );

  return bcrypt.hash(senhaComPimenta, bcryptRounds);
}

async function carregarArquivosSql() {
  const diretorioSqlTeste = path.join(raizApi, "sql", "teste");
  const entradas = await fs.readdir(diretorioSqlTeste, {
    withFileTypes: true,
  });
  const arquivos = entradas
    .filter((entrada) => entrada.isFile() && entrada.name.endsWith(".sql"))
    .map((entrada) => entrada.name)
    .sort((a, b) => a.localeCompare(b));

  if (arquivos.length === 0) {
    throw new Error(`Nenhum arquivo .sql encontrado em ${diretorioSqlTeste}`);
  }

  return Promise.all(
    arquivos.map(async (arquivo) => {
      const caminhoArquivo = path.join(diretorioSqlTeste, arquivo);
      const conteudo = (await fs.readFile(caminhoArquivo, "utf8")).replace(
        /^\uFEFF/,
        "",
      );
      return { arquivo, conteudo };
    }),
  );
}

async function main() {
  const variaveis = carregarVariaveisAmbiente();
  validarAmbienteSeguro(variaveis);
  const arquivosSql = await carregarArquivosSql();
  await migrar(".env.test");
  const senhaHashUsuarioTeste = await gerarSenhaHash(
    variaveis,
    "senha-correta",
  );

  const conexao = new Client({
    database: obrigatoria(variaveis, "DB_NAME"),
    host: obrigatoria(variaveis, "DB_HOST"),
    port: numeroOpcional(variaveis, "DB_PORT", 5432),
    user: obrigatoria(variaveis, "DB_USER"),
    password: obrigatoria(variaveis, "DB_PASSWORD"),
  });
  let conectado = false;
  let transacaoAberta = false;

  try {
    await conexao.connect();
    conectado = true;

    await conexao.query("BEGIN");
    transacaoAberta = true;
    await conexao.query("SET LOCAL TIME ZONE 'UTC'");
    await conexao.query(
      "SELECT set_config('app.agora_seed', CURRENT_TIMESTAMP::text, true)",
    );
    // O terceiro argumento `true` limita o parametro a esta transacao: os
    // hashes ficam visiveis para o SQL da massa e desaparecem no COMMIT.
    await conexao.query(
      "SELECT set_config('app.senha_hash_usuario_teste', $1, true)",
      [senhaHashUsuarioTeste],
    );

    for (const { arquivo, conteudo } of arquivosSql) {
      try {
        await conexao.query(conteudo);
      } catch (error) {
        if (error && typeof error === "object" && "message" in error) {
          error.message = `Erro ao executar ${arquivo}: ${error.message}`;
        }
        throw error;
      }
    }

    await conexao.query("COMMIT");
    transacaoAberta = false;
    console.log("Dados de teste populados com sucesso.");
  } catch (error) {
    if (transacaoAberta) {
      try {
        await conexao.query("ROLLBACK");
      } catch {
        // Mantem o erro original, que e mais util para corrigir o seed.
      }
    }
    throw error;
  } finally {
    if (conectado) {
      await conexao.end();
    }
  }
}

main().catch((error) => {
  console.error("Erro ao popular dados de teste.");
  if (error && typeof error === "object" && "code" in error) {
    console.error(`${error.code ?? "ERRO_SQL"}: ${error.message}`);
    if (error.detail) {
      console.error(`Detalhe: ${error.detail}`);
    }
    if (error.hint) {
      console.error(`Dica: ${error.hint}`);
    }
    if (error.position) {
      console.error(`Posicao: ${error.position}`);
    }
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});
