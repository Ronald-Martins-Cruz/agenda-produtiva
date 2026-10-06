import { expect, test } from "@playwright/test";

const BASE = new Date("2026-10-06T10:00:00-03:00");

test("V1: install(BASE) + pauseAt(BASE) antes do goto", async ({ page }) => {
  await page.clock.install({ time: BASE });
  const erro = await page.clock.pauseAt(BASE).then(() => null, (e: unknown) => String(e));
  console.log("V1 pauseAt(BASE) logo apos install(BASE):", erro);
  await page.goto("/__spike/relogio");
  await expect(page.getByText("Minutos: 600")).toBeVisible();
});

test("V2: install(BASE-1s) + pauseAt(BASE) antes do goto", async ({ page }) => {
  await page.clock.install({ time: new Date(BASE.getTime() - 1000) });
  await page.clock.pauseAt(BASE);
  await page.goto("/__spike/relogio");
  const agora = await page.evaluate(() => new Date().toISOString());
  console.log("V2 agora na pagina:", agora);
  await expect(page.getByText("Hoje: 2026-10-06")).toBeVisible();
  await expect(page.getByText("Minutos: 600")).toBeVisible();
  await page.getByRole("button", { name: "Excluir" }).click();
  const aviso = page.getByRole("status");
  await expect(aviso).toBeVisible();
  await page.waitForTimeout(1500);
  await page.clock.runFor(7999);
  await expect(aviso).toBeVisible();
  await page.clock.runFor(1);
  await expect(aviso).toBeHidden();
  await page.clock.runFor(60_000);
  await expect(page.getByText("Minutos: 601")).toBeVisible();
});
