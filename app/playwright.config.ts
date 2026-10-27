import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";

import { lerPortas } from "./spec/e2e/suporte/portas";

const diretorioApi = fileURLToPath(new URL("../api/", import.meta.url));

// As portas desta cópia do repositório, do api/.env.test (PORT e
// PORTA_APP_TESTE); o acesso.spec.ts lê as mesmas.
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
        // O app chama a API no host da página, nesta porta.
        VITE_API_PORTA: String(portas.api),
        // O acesso.spec.ts confere que o Vite aceita um host da tailnet e
        // recusa os outros, como no app/.env.development do README.
        HOSTS_PERMITIDOS: ".ts.net",
      },
      name: "App de teste",
      url: urlApp,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
