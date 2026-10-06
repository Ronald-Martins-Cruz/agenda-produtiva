import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Env, validarEnv } from "./validarEnv.js";

/**
 * Recorte de `Env` com o que a autenticacao precisa. Existe para que emissores,
 * verificadores e o `Instanciador` recebam apenas a configuracao que usam, em
 * vez do ambiente inteiro.
 */
export type ConfiguracaoAutenticacao = Env["autenticacao"];

const raizApi = fileURLToPath(new URL("../../", import.meta.url));

let envCache: Env | undefined;

function resolverArquivoEnv(): string {
  const arquivoEnv = process.env.ENV_FILE?.trim();
  if (!arquivoEnv) {
    throw new Error("Variavel de ambiente obrigatoria ausente: ENV_FILE");
  }

  return path.resolve(raizApi, arquivoEnv);
}

/**
 * Carrega, valida e memoiza as configuracoes do arquivo indicado por
 * `ENV_FILE`. Importar este modulo nao carrega o arquivo automaticamente.
 */
export function carregarEnv(): Env {
  if (!envCache) {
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
    envCache = validarEnv(resultado.parsed ?? {});
  }

  return envCache;
}
