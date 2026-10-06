/**
 * Gera o hash de uma senha para gravar manualmente em usuario.senha_hash.
 *
 * Use quando precisar do hash isolado — corrigir a senha de alguem por SQL,
 * conferir um valor. Para criar um usuario completo, prefira
 * `pnpm usuario:criar`, que ja faz o insert.
 *
 * Uso:
 *   pnpm senha:gerar -- "senha-em-claro"
 *
 * O script `senha:gerar` fixa ENV_FILE=.env.development. Para outro ambiente,
 * chame o script diretamente com o arquivo desejado:
 *   pnpm exec cross-env ENV_FILE=.env.production node scripts/gerar-senha-hash.cjs "senha-em-claro"
 *
 * O hash depende do PEPPER do ambiente escolhido: um hash gerado com o
 * .env.development nao autentica no banco de producao.
 */

const { createHmac } = require("node:crypto");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

const raizApi = path.resolve(__dirname, "..");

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

function inteiroObrigatorioEmIntervalo(nome, minimo, maximo) {
  const numero = Number(obrigatoria(nome));
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new Error(
      `Variavel de ambiente ${nome} deve ser um numero inteiro entre ${minimo} e ${maximo}`,
    );
  }

  return numero;
}

function obterSenha() {
  const argumentos = process.argv.slice(2);
  if (argumentos[0] === "--") {
    argumentos.shift();
  }

  if (argumentos.length !== 1 || argumentos[0].length === 0) {
    throw new Error(
      'Informe uma unica senha. Uso: pnpm senha:gerar -- "senha-em-claro"',
    );
  }

  const [senha] = argumentos;
  if (senha.length > 1024) {
    throw new Error("A senha deve ter no maximo 1024 caracteres");
  }

  return senha;
}

async function executar() {
  const arquivoEnv = resolverArquivoEnv();
  dotenv.config({ path: arquivoEnv, override: true, quiet: true });
  process.env.ENV_FILE = arquivoEnv;

  const senha = obterSenha();
  const senhaComPimenta = createHmac("sha256", obrigatoria("PEPPER"))
    .update(senha)
    .digest("hex");
  const bcryptRounds = inteiroObrigatorioEmIntervalo("BCRYPT_ROUNDS", 4, 14);
  const senhaHash = await bcrypt.hash(senhaComPimenta, bcryptRounds);

  process.stdout.write(`${senhaHash}\n`);
}

executar().catch((erro) => {
  const mensagem = erro instanceof Error ? erro.message : "Erro inesperado";
  process.stderr.write(`Erro: ${mensagem}\n`);
  process.exitCode = 1;
});
