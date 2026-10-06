import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

const SEMENTE = 7;

function resumo(png: Buffer): string {
  return `${(png.length / 1024).toFixed(1)} KiB sha ${createHash("sha256").update(png).digest("hex").slice(0, 12)}`;
}

for (const tema of ["dark", "light"] as const) {
  test.describe(`tema ${tema}`, () => {
    test.use({ colorScheme: tema });

    test(`cartao de teste (${tema})`, async ({ page }) => {
      await page.goto(`/__spike/visual?semente=${SEMENTE}`);
      const escuro = await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
      expect(escuro).toBe(tema === "dark");
      const fundo = await page.locator("main").evaluate((el) => getComputedStyle(el).backgroundColor);
      console.log(`[${tema}] fundo do main: ${fundo}`);

      const janela = await page.screenshot({ path: `prints/spike-visual-${tema}.png` });
      console.log(`[${tema}] janela 1440x900: ${resumo(janela)}`);
      const inteira = await page.screenshot({ path: `prints/spike-visual-inteira-${tema}.png`, fullPage: true });
      console.log(`[${tema}] pagina inteira: ${resumo(inteira)}`);

      const verdade = await page.locator("main").getAttribute("data-verdade");
      writeFileSync("prints/spike-visual-verdade.json", verdade ?? "");
    });

    test(`pagina inicial 1440x900 (${tema})`, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("heading", { level: 1 }).waitFor();
      const escuro = await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
      expect(escuro).toBe(tema === "dark");
      const png = await page.screenshot({ path: `prints/spike-inicio-${tema}.png` });
      console.log(`[${tema}] inicio 1440x900: ${resumo(png)}`);
    });
  });
}

test.describe("zoom 2x", () => {
  test.use({ deviceScaleFactor: 2, colorScheme: "light" });

  test("recorte de uma secao em 2x", async ({ page }) => {
    await page.goto(`/__spike/visual?semente=${SEMENTE}`);
    const png = await page.locator("section").nth(2).screenshot({ path: "prints/spike-visual-vaos-2x.png" });
    console.log(`[2x] recorte dos vaos: ${resumo(png)}`);
    const janela = await page.screenshot({ path: "prints/spike-visual-2x.png" });
    console.log(`[2x] janela inteira 2x: ${resumo(janela)}`);
  });
});
