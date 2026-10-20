const fs = require("node:fs/promises");
const { createHash } = require("node:crypto");
const path = require("node:path");
const dotenv = require("dotenv");
const { Client } = require("pg");

const raizApi = path.resolve(__dirname, "..");
const diretorioMigracoes = path.join(raizApi, "sql", "migracoes");

function obrigatoria(variaveis, nome) {
  const valor = variaveis[nome];
  if (!valor) {
    throw new Error(`Variavel de ambiente obrigatoria ausente: ${nome}`);
  }
  return valor;
}

function carregarVariaveis(arquivoEnv) {
  const caminho = path.resolve(raizApi, arquivoEnv);
  const resultado = dotenv.config({ path: caminho, quiet: true, processEnv: {} });
  if (resultado.error) {
    throw new Error(`Nao foi possivel carregar ${caminho}`, {
      cause: resultado.error,
    });
  }
  return resultado.parsed ?? {};
}

/**
 * Quem conecta para migrar. A API usa um papel so de DML (DB_USER); a
 * migracao e DDL, entao o par DB_MIGRACAO_USER / DB_MIGRACAO_PASSWORD, quando
 * existe, traz quem pode criar tabela. Sem ele, vale o DB_USER.
 */
function credenciaisDeMigracao(variaveis) {
  if (variaveis.DB_MIGRACAO_USER) {
    return {
      user: variaveis.DB_MIGRACAO_USER,
      password: obrigatoria(variaveis, "DB_MIGRACAO_PASSWORD"),
    };
  }
  return {
    user: obrigatoria(variaveis, "DB_USER"),
    password: obrigatoria(variaveis, "DB_PASSWORD"),
  };
}

function hashDe(conteudo) {
  return createHash("sha256").update(conteudo).digest("hex");
}

async function lerMigracoes(diretorio) {
  const nomes = (await fs.readdir(diretorio))
    .filter((nome) => /^\d{3}-.+\.sql$/.test(nome))
    .sort((a, b) => a.localeCompare(b));
  return Promise.all(
    nomes.map(async (nome) => {
      const conteudo = (
        await fs.readFile(path.join(diretorio, nome), "utf8")
      )
        .replace(/^\uFEFF/, "")
        // O git pode reescrever fim de linha no checkout (autocrlf): hash e SQL
        // usam sempre LF.
        .replace(/\r\n/g, "\n");
      return { nome, conteudo, hash: hashDe(conteudo) };
    }),
  );
}

async function existeTabela(cliente, tabela) {
  const r = await cliente.query("select to_regclass($1) as t", [
    tabela,
  ]);
  return r.rows[0].t !== null;
}

/**
 * Aplica, em ordem, as migracoes ainda nao aplicadas do banco descrito por
 * `arquivoEnv`. `opcoes.diretorio` troca a pasta de migracoes e `opcoes.schema`
 * isola tudo (inclusive `migracao`) num schema proprio; ambos existem para os
 * testes do migrador. Devolve os nomes aplicados e os adotados.
 */
async function migrar(arquivoEnv, opcoes = {}) {
  const variaveis = carregarVariaveis(arquivoEnv);
  const migracoes = await lerMigracoes(opcoes.diretorio ?? diretorioMigracoes);
  const cliente = new Client({
    database: obrigatoria(variaveis, "DB_NAME"),
    host: obrigatoria(variaveis, "DB_HOST"),
    port: Number(variaveis.DB_PORT || 5432),
    ...credenciaisDeMigracao(variaveis),
  });
  const aplicadas = [];
  const adotadas = [];

  await cliente.connect();
  try {
    if (opcoes.schema) {
      const schema = opcoes.schema;
      if (!/^[a-z_][a-z0-9_]*$/.test(schema)) {
        throw new Error(`Schema invalido: ${schema}`);
      }
      await cliente.query(`create schema if not exists ${schema}`);
      await cliente.query(`set search_path to ${schema}`);
    }
    const temRegistro = await existeTabela(cliente, "migracao");
    if (!temRegistro) {
      const jaTinhaUsuario = await existeTabela(cliente, "usuario");
      await cliente.query("begin");
      try {
        await cliente.query(`create table migracao (
          nome text primary key,
          hash text not null,
          aplicada_em timestamp with time zone not null default now()
        )`);
        // Adocao: o schema veio do antigo `criar-tabelas.sql`; a 001 ja esta
        // la, entao so a registramos.
        const primeira = migracoes.find((m) => m.nome.startsWith("001-"));
        if (jaTinhaUsuario && primeira) {
          await cliente.query(
            "insert into migracao (nome, hash) values ($1, $2)",
            [primeira.nome, primeira.hash],
          );
          adotadas.push(primeira.nome);
        }
        await cliente.query("commit");
      } catch (erro) {
        await cliente.query("rollback");
        throw erro;
      }
    }

    const registradas = new Map(
      (await cliente.query("select nome, hash from migracao")).rows.map((l) => [
        l.nome,
        l.hash,
      ]),
    );

    // Primeiro confere todas as ja aplicadas, depois aplica as pendentes.
    for (const m of migracoes) {
      const hash = registradas.get(m.nome);
      if (hash !== undefined && hash !== m.hash) {
        throw new Error(
          `A migracao ${m.nome} ja foi aplicada e o arquivo mudou. Migracao commitada nao muda: crie uma migracao nova.`,
        );
      }
    }

    for (const m of migracoes) {
      if (registradas.has(m.nome)) continue;
      await cliente.query("begin");
      try {
        await cliente.query(m.conteudo);
        await cliente.query(
          "insert into migracao (nome, hash) values ($1, $2)",
          [m.nome, m.hash],
        );
        await cliente.query("commit");
      } catch (erro) {
        await cliente.query("rollback");
        if (erro && typeof erro === "object" && "message" in erro) {
          erro.message = `Erro ao aplicar ${m.nome}: ${erro.message}`;
        }
        throw erro;
      }
      aplicadas.push(m.nome);
    }
  } finally {
    await cliente.end();
  }
  return { aplicadas, adotadas };
}

module.exports = { migrar };

if (require.main === module) {
  const arquivoEnv = process.env.ENV_FILE;
  if (!arquivoEnv) {
    console.error("Defina ENV_FILE (.env.development ou .env.test).");
    process.exit(1);
  }
  migrar(arquivoEnv)
    .then(({ aplicadas, adotadas }) => {
      for (const nome of adotadas) console.log(`Adotada (ja aplicada): ${nome}`);
      for (const nome of aplicadas) console.log(`Aplicada: ${nome}`);
      if (aplicadas.length === 0 && adotadas.length === 0) {
        console.log("Nada a aplicar.");
      }
    })
    .catch((erro) => {
      console.error(erro.message);
      process.exit(1);
    });
}
