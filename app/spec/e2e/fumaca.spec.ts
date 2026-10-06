import { expect, test } from "@playwright/test";

test("abre a pagina inicial", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Front-end inicializado" }),
  ).toBeVisible();
});
