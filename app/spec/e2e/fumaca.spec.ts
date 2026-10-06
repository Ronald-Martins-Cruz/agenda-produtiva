import { expect, test } from "@playwright/test";

import { fixarRelogio } from "./suporte/relogio";

// A página "Front-end inicializado" do template saiu na fase 08: a raiz
// agora exige sessão e, sem ela, abre o login. A fumaça confere que o app
// sobe e responde na raiz.
test("abre a pagina inicial", async ({ page }) => {
  await fixarRelogio(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});
