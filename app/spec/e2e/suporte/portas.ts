import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const PORTA_API_PADRAO = 4001;
const PORTA_APP_PADRAO = 4173;

/** As portas de teste desta cópia do repositório: a da API e a do app. */
export type PortasDeTeste = { api: number; app: number };

/**
 * Lê só duas chaves do `api/.env.test` (`PORT` e `PORTA_APP_TESTE`); nenhum
 * segredo sai do arquivo. Sem arquivo ou sem chave, valem os padrões. O
 * `playwright.config.ts` sobe os servidores nelas, e o `acesso.spec.ts`
 * confere a porta da API pedida pelo app.
 */
export function lerPortas(): PortasDeTeste {
  const arquivo = fileURLToPath(
    new URL("../../../../api/.env.test", import.meta.url),
  );
  const variaveis = existsSync(arquivo)
    ? parseEnv(readFileSync(arquivo, "utf8"))
    : {};
  const porta = (valor: string | undefined, padrao: number): number => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0 ? numero : padrao;
  };
  return {
    api: porta(variaveis.PORT, PORTA_API_PADRAO),
    app: porta(variaveis.PORTA_APP_TESTE, PORTA_APP_PADRAO),
  };
}
