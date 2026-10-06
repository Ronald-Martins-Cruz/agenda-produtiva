import { expect, test } from "@playwright/test";
import { arrastar } from "./arrastar";

test("delta do dnd-kit x ponteiro real (faixa -> grade)", async ({ page }) => {
  await page.goto("/__spike/arraste?modo=dndkit&visao=semana");
  const coluna = page.getByLabel("Coluna 2026-10-10", { exact: true });
  const caixa = await coluna.boundingBox();
  await arrastar(page, page.getByRole("button", { name: /^Tarefa C,/ }), { locator: coluna, posicao: { x: 20, y: (690 / 1440) * (caixa?.height ?? 0) + 4 } });
  console.log("diagnostico:", await page.evaluate(() => document.body.dataset.diagnostico));
  await expect(page.getByRole("button", { name: /^Tarefa C,/ })).toHaveAccessibleName("Tarefa C, 2026-10-10 11:30");
});
