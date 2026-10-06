import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";

// Spike da fase 01: so o Vite (sem API nem banco), viewport 1440 x 900.
// Rode: pnpm exec playwright test -c spec/spikes/playwright.spikes.config.ts
const diretorioApp = fileURLToPath(new URL("../../", import.meta.url));
const urlApp = "http://localhost:4175";

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spike.ts",
  outputDir: "../../test-results/spikes",
  workers: 1,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: urlApp,
    viewport: { width: 1440, height: 900 },
    timezoneId: "America/Sao_Paulo",
    locale: "pt-BR",
  },
  webServer: {
    command: "pnpm exec vite --host 127.0.0.1 --port 4175 --strictPort",
    cwd: diretorioApp,
    url: urlApp,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
