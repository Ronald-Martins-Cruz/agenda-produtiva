/**
 * Cria um usuario diretamente no banco, sem passar pela API.
 *
 * Existe por um problema de ovo e galinha: `POST /usuarios` exige sessao
 * valida, e um banco recem-criado nao tem nenhum usuario com quem fazer login.
 * Este script quebra o ciclo — e so para isso. Depois do primeiro usuario, use
 * a API.
 *
 * Uso:
 *   pnpm usuario:criar -- "Nome Completo" "email@example.com" "senha-em-claro"
 *
 * O script `usuario:criar` fixa ENV_FILE=.env.development. Para outro ambiente,
 * chame o script diretamente com o arquivo desejado:
 *   pnpm exec cross-env ENV_FILE=.env.production node scripts/criar-usuario.cjs "Nome" "email@example.com" "senha"
 *
 * O ambiente escolhido decide DUAS coisas ao mesmo tempo: em qual banco o
 * usuario e inserido e com qual PEPPER a senha e cifrada. Trocar o PEPPER
 * depois invalida esta e todas as demais senhas ja gravadas.
 */

const { createHmac } = require("node:crypto");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const { Client } = require("pg");

const raizApi = path.resolve(__dirname, "..");

// Codigo de violacao de restricao unica no PostgreSQL (unique_violation).
const CODIGO_VIOLACAO_UNICIDADE = "23505";

function resolverArquivoEnv() {
  const arquivoDoProcesso = (process.env.ENV_FILE || "").trim();
  if (!arquivoDoProcesso) {
    throw new Error("Variavel de ambiente obrigatoria ausente: ENV_FILE");
  }

  return path.resolve(raizApi, arquivoDoProcesso);
}

function obrigatoria(nome) {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variavel de ambiente obrigatoria ausente: ${nome}`);
  }

  return valor;
}

function numeroOpcional(nome, valorPadrao) {
  const valor = process.env[nome];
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

function inteiroObrigatorioEmIntervalo(nome, minimo, maximo) {
  const numero = Number(obrigatoria(nome));
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new Error(
      `Variavel de ambiente ${nome} deve ser um numero inteiro entre ${minimo} e ${maximo}`,
    );
  }

  return numero;
}

/**
 * As mesmas regras do `ValidadorUsuario`, repetidas aqui de proposito: este
 * script e CommonJS e roda fora do build, entao nao alcanca o schema zod de
 * `src/`. Ao mudar os limites de um lado, ajuste o outro.
 */
function obterArgumentos() {
  const argumentos = process.argv.slice(2);
  if (argumentos[0] === "--") {
    argumentos.shift();
  }

  if (argumentos.length !== 3) {
    throw new Error(
      'Uso: pnpm usuario:criar -- "Nome Completo" "email@example.com" "senha-em-claro"',
    );
  }

  const nome = argumentos[0].trim();
  const email = argumentos[1].trim().toLowerCase();
  const senha = argumentos[2];

  if (nome.length === 0 || nome.length > 160) {
    throw new Error("O nome deve ter entre 1 e 160 caracteres");
  }

  if (email.length === 0 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("O email deve ser valido e ter no maximo 254 caracteres");
  }

  if (senha.length < 8 || senha.length > 1024) {
    throw new Error("A senha deve ter entre 8 e 1024 caracteres");
  }

  return { nome, email, senha };
}

async function gerarSenhaHash(senha) {
  const senhaComPimenta = createHmac("sha256", obrigatoria("PEPPER"))
    .update(senha)
    .digest("hex");
  const bcryptRounds = inteiroObrigatorioEmIntervalo("BCRYPT_ROUNDS", 4, 14);

  return bcrypt.hash(senhaComPimenta, bcryptRounds);
}

async function executar() {
  const arquivoEnv = resolverArquivoEnv();
  const resultado = dotenv.config({
    path: arquivoEnv,
    override: true,
    quiet: true,
  });
  if (resultado.error) {
    throw new Error(`Nao foi possivel carregar o arquivo ${arquivoEnv}`, {
      cause: resultado.error,
    });
  }
  process.env.ENV_FILE = arquivoEnv;

  const { nome, email, senha } = obterArgumentos();
  const senhaHash = await gerarSenhaHash(senha);

  const conexao = new Client({
    database: obrigatoria("DB_NAME"),
    host: obrigatoria("DB_HOST"),
    port: numeroOpcional("DB_PORT", 5432),
    user: obrigatoria("DB_USER"),
    password: obrigatoria("DB_PASSWORD"),
  });

  await conexao.connect();
  try {
    // O usuario nasce com a lista inicial de categorias (migracao 005), na
    // mesma transacao do insert, como no `POST /usuarios`.
    await conexao.query("begin");
    const { rows } = await conexao.query(
      `
        insert into usuario (nome, email, senha_hash)
        values ($1, $2, $3)
        returning id
      `,
      [nome, email, senhaHash],
    );
    await conexao.query("select criar_categorias_iniciais($1)", [rows[0].id]);
    await conexao.query("commit");

    process.stdout.write(
      `Usuario criado em ${process.env.DB_NAME}: id ${rows[0].id}, ${email}\n`,
    );
  } catch (error) {
    await conexao.query("rollback").catch(() => undefined);
    if (error && typeof error === "object" && error.code === CODIGO_VIOLACAO_UNICIDADE) {
      throw new Error(`Ja existe um usuario com o email ${email}`);
    }

    throw error;
  } finally {
    await conexao.end();
  }
}

executar().catch((erro) => {
  const mensagem = erro instanceof Error ? erro.message : "Erro inesperado";
  process.stderr.write(`Erro: ${mensagem}\n`);
  process.exitCode = 1;
});
