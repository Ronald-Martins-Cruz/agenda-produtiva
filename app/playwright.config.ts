import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";

const diretorioApi = fileURLToPath(new URL("../api/", import.meta.url));
const urlApp = "http://localhost:4173";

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
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "pnpm test:server",
      cwd: diretorioApi,
      name: "API de teste",
      port: 4000,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command:
        "pnpm exec vite --host 127.0.0.1 --port 4173 --strictPort",
      env: {
        VITE_API_URL: "http://localhost:4000",
      },
      name: "App de teste",
      url: urlApp,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
