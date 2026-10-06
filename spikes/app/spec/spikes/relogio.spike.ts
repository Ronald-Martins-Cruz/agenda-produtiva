import { expect, test, type Page } from "@playwright/test";

// Base da massa: terca, 06/10/2026, 10:00 em Sao Paulo (UTC-3, sem horario de verao).
const BASE = new Date("2026-10-06T10:00:00-03:00");
const VINTE_TRES_E_TRINTA = new Date("2026-10-07T02:30:00Z");
const OUTRO_DIA_23H30 = new Date("2027-01-15T02:30:00Z");

async function lerMinutos(page: Page): Promise<number> {
  const valor = await page.getByLabel("Hora atual").getAttribute("data-minutos");
  return Number(valor);
}

test.describe("data civil local", () => {
  test("setFixedTime antes do goto fixa hoje e hora", async ({ page }) => {
    await page.clock.setFixedTime(BASE);
    await page.goto("/__spike/relogio");
    await expect(page.getByText("Hoje: 2026-10-06")).toBeVisible();
    await expect(page.getByText("Minutos: 600")).toBeVisible();
    await expect(page.getByText("Fuso: America/Sao_Paulo")).toBeVisible();
  });

  test("23:30 locais (02:30 UTC do dia seguinte) ainda e o dia local", async ({ page }) => {
    await page.clock.setFixedTime(VINTE_TRES_E_TRINTA);
    await page.goto("/__spike/relogio");
    await expect(page.getByText("Hoje: 2026-10-06")).toBeVisible();
    await expect(page.getByText("Minutos: 1410")).toBeVisible();
  });

  test("23:30 com install (outro dia, prova que nao e o relogio real)", async ({ page }) => {
    await page.clock.install({ time: OUTRO_DIA_23H30 });
    await page.goto("/__spike/relogio");
    await expect(page.getByText("Hoje: 2027-01-14")).toBeVisible();
    await expect(page.getByText("Minutos: 1410")).toBeVisible();
  });

  test("install depois do goto nao alcanca o que ja foi calculado", async ({ page }) => {
    await page.goto("/__spike/relogio");
    await page.clock.install({ time: OUTRO_DIA_23H30 });
    await expect(page.getByText("Hoje: 2027-01-14")).toBeHidden();
  });
});

test.describe("linha da hora atual", () => {
  test("anda com runFor sob install + pauseAt", async ({ page }) => {
    await page.clock.install({ time: new Date(BASE.getTime() - 60_000) });
    await page.goto("/__spike/relogio");
    await page.clock.pauseAt(BASE);
    await page.clock.runFor(1);
    expect(await lerMinutos(page)).toBe(599);
    await page.clock.runFor(60_000);
    await expect(page.getByText("Minutos: 600")).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(page.getByText("Minutos: 601")).toBeVisible();
  });

  test("setFixedTime nao deixa a linha andar", async ({ page }) => {
    await page.clock.setFixedTime(BASE);
    await page.goto("/__spike/relogio");
    const erro = await page.clock.runFor(60_000).then(
      () => null,
      (e: unknown) => String(e),
    );
    console.log("runFor apos setFixedTime:", erro);
    await expect(page.getByText("Minutos: 600")).toBeVisible();
  });
});

test.describe("temporizador de 8 s", () => {
  test("dispara com runFor(8000) e nao antes (install + pauseAt)", async ({ page }) => {
    await page.clock.install({ time: new Date(BASE.getTime() - 60_000) });
    await page.goto("/__spike/relogio");
    await page.clock.pauseAt(BASE);
    await page.getByRole("button", { name: "Excluir" }).click();
    const aviso = page.getByRole("status");
    await expect(aviso).toHaveText("Tarefa excluída · Desfazer");
    await page.clock.runFor(7999);
    await expect(aviso).toBeVisible();
    await page.clock.runFor(1);
    await expect(aviso).toBeHidden();
  });

  test("sob install sem pausa, o tempo real tambem corre", async ({ page }) => {
    await page.clock.install({ time: BASE });
    await page.goto("/__spike/relogio");
    await page.getByRole("button", { name: "Excluir" }).click();
    const aviso = page.getByRole("status");
    await expect(aviso).toBeVisible();
    await page.clock.runFor(7000);
    await expect(aviso).toBeVisible();
    await page.clock.runFor(1000);
    await expect(aviso).toBeHidden();
  });
});

test.describe("padrao recomendado: install + pauseAt antes do goto", () => {
  test("hora exata, timers parados, e o relogio sobrevive ao reload", async ({ page }) => {
    await page.clock.install({ time: BASE });
    await page.clock.pauseAt(BASE);
    await page.goto("/__spike/relogio");
    expect(await page.evaluate(() => new Date().toISOString())).toBe("2026-10-06T13:00:00.000Z");
    await expect(page.getByText("Minutos: 600")).toBeVisible();

    await page.clock.pauseAt(new Date("2026-10-07T08:00:00-03:00"));
    await page.reload();
    await expect(page.getByText("Hoje: 2026-10-07")).toBeVisible();
    await expect(page.getByText("Minutos: 480")).toBeVisible();
    expect(await page.evaluate(() => new Date().toISOString())).toBe("2026-10-07T11:00:00.000Z");
  });
});
