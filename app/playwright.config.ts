import { defineConfig, devices } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const diretorioApi = fileURLToPath(new URL("../api/", import.meta.url));

const PORTA_API_PADRAO = 4001;
const PORTA_APP_PADRAO = 4173;

// Lê só duas chaves do api/.env.test (as portas desta cópia do repositório);
// nenhum segredo sai do arquivo. Sem arquivo ou sem chave, valem os padrões.
function lerPortas(): { api: number; app: number } {
  const arquivo = fileURLToPath(new URL("../api/.env.test", import.meta.url));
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

const portas = lerPortas();
const urlApp = `http://localhost:${portas.app}`;

export default defineConfig({
  testDir: "./spec",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: urlApp,
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "preparar-banco",
      testDir: "./spec/setup",
      testMatch: "**/*.setup.ts",
    },
    {
      name: "chromium",
      dependencies: ["preparar-banco"],
      testDir: "./spec/e2e",
      testMatch: "**/*.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        // Os specs de arraste e o "+N mais" contam com esta janela; o
        // Desktop Chrome sozinho dá 1280 × 720.
        viewport: { width: 1440, height: 900 },
        timezoneId: "America/Sao_Paulo",
        locale: "pt-BR",
      },
    },
    {
      // Fora do `pnpm test:e2e` (que usa --project=chromium): gera PNG das
      // telas em app/prints/. Rode com `pnpm prints`.
      name: "prints",
      dependencies: ["preparar-banco"],
      testDir: "./spec/prints",
      testMatch: "**/*.prints.ts",
      use: {
        ...devices["Desktop Chrome"],
        timezoneId: "America/Sao_Paulo",
        locale: "pt-BR",
      },
    },
  ],
  webServer: [
    {
      command: "pnpm test:server",
      cwd: diretorioApi,
      name: "API de teste",
      port: portas.api,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `pnpm exec vite --host 127.0.0.1 --port ${portas.app} --strictPort`,
      env: {
        VITE_API_URL: `http://localhost:${portas.api}`,
      },
      name: "App de teste",
      url: urlApp,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
