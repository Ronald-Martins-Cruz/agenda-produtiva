import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar, type PontoDeArraste } from "./arrastar";

const BASE = new Date("2026-10-06T10:00:00-03:00");
const MODOS = ["ponteiro", "dndkit"] as const;
const RELOGIOS = ["real", "pausado"] as const;

type Relogio = (typeof RELOGIOS)[number];

async function abrir(page: Page, modo: string, visao: string, relogio: Relogio) {
  if (relogio === "pausado") {
    await page.clock.install({ time: BASE });
    await page.clock.pauseAt(BASE);
  }
  await page.goto(`/__spike/arraste?modo=${modo}&visao=${visao}`);
}

function bloco(page: Page, titulo: string): Locator {
  return page.getByRole("button", { name: new RegExp(`^${titulo},`) });
}

function rotulado(page: Page, nome: string): Locator {
  return page.getByLabel(nome, { exact: true });
}

/** Pega o bloco 4 px abaixo do topo, para o destino casar com o inicio do bloco. */
function topoDo(locator: Locator): PontoDeArraste {
  return { locator, posicao: { x: 20, y: 4 } };
}

async function naHora(page: Page, data: string, hora: string): Promise<PontoDeArraste> {
  const coluna = rotulado(page, `Coluna ${data}`);
  const caixa = await coluna.boundingBox();
  if (caixa === null) {
    throw new Error(`coluna ${data} invisivel`);
  }
  const [h, m] = hora.split(":").map(Number);
  const minutos = (h ?? 0) * 60 + (m ?? 0);
  return { locator: coluna, posicao: { x: 20, y: (minutos / 1440) * caixa.height + 4 } };
}

async function mexerPouco(page: Page, alvo: Locator, dx: number) {
  const caixa = await alvo.boundingBox();
  if (caixa === null) {
    throw new Error("alvo invisivel");
  }
  const x = caixa.x + 20;
  const y = caixa.y + caixa.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 3 });
  await page.mouse.up();
}

for (const modo of MODOS) {
  for (const relogio of RELOGIOS) {
    test.describe(`${modo}, relogio ${relogio}`, () => {
      test("grade -> grade muda dia e hora", async ({ page }) => {
        await abrir(page, modo, "semana", relogio);
        await arrastar(page, topoDo(bloco(page, "Tarefa A")), await naHora(page, "2026-10-08", "14:15"));
        await expect(bloco(page, "Tarefa A")).toHaveAccessibleName("Tarefa A, 2026-10-08 14:15");
      });

      test("encaixa em passos de 15 min", async ({ page }) => {
        await abrir(page, modo, "semana", relogio);
        await arrastar(page, topoDo(bloco(page, "Tarefa A")), await naHora(page, "2026-10-06", "14:22"));
        await expect(bloco(page, "Tarefa A")).toHaveAccessibleName("Tarefa A, 2026-10-06 14:15");
        await arrastar(page, topoDo(bloco(page, "Tarefa A")), await naHora(page, "2026-10-06", "14:23"));
        await expect(bloco(page, "Tarefa A")).toHaveAccessibleName("Tarefa A, 2026-10-06 14:30");
      });

      test("grade -> faixa tira a hora; faixa -> grade poe a hora", async ({ page }) => {
        await abrir(page, modo, "semana", relogio);
        await arrastar(page, bloco(page, "Tarefa B"), rotulado(page, "Dia inteiro 2026-10-09"));
        await expect(bloco(page, "Tarefa B")).toHaveAccessibleName("Tarefa B, 2026-10-09");
        await arrastar(page, bloco(page, "Tarefa C"), await naHora(page, "2026-10-10", "11:30"));
        await expect(bloco(page, "Tarefa C")).toHaveAccessibleName("Tarefa C, 2026-10-10 11:30");
      });

      test("mes: celula -> celula mantem a hora", async ({ page }) => {
        await abrir(page, modo, "mes", relogio);
        await arrastar(page, bloco(page, "Tarefa E"), rotulado(page, "Dia 2026-10-21"));
        await expect(bloco(page, "Tarefa E")).toHaveAccessibleName("Tarefa E, 2026-10-21 08:30");
        await arrastar(page, bloco(page, "Tarefa F"), rotulado(page, "Dia 2026-10-02"));
        await expect(bloco(page, "Tarefa F")).toHaveAccessibleName("Tarefa F, 2026-10-02");
      });

      test("clique abre detalhes; abaixo do limiar ainda e clique; arraste nao abre", async ({ page }) => {
        await abrir(page, modo, "semana", relogio);
        const a = bloco(page, "Tarefa A");
        const detalhes = page.getByRole("dialog", { name: "Detalhes" });

        await a.click();
        await expect(detalhes).toContainText("Tarefa A, 2026-10-06 10:00");
        await page.keyboard.press("Escape");
        await expect(detalhes).toBeHidden();

        await mexerPouco(page, a, 4);
        await expect(detalhes).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(detalhes).toBeHidden();

        // Sem waitForTimeout: o click e um evento discreto, o React o aplica
        // antes de o mouse.up do Playwright voltar.
        await mexerPouco(page, a, 6);
        await expect(detalhes).toHaveCount(0);

        await arrastar(page, topoDo(a), await naHora(page, "2026-10-07", "12:00"));
        await expect(a).toHaveAccessibleName("Tarefa A, 2026-10-07 12:00");
        await expect(detalhes).toHaveCount(0);
      });

      test("20 arrastes seguidos sem falha", async ({ page }) => {
        test.setTimeout(60_000);
        await abrir(page, modo, "semana", relogio);
        // Sem 07 e 08: B e D estao la, e bloco sobre bloco cobriria a origem.
        const dias = ["2026-10-04", "2026-10-05", "2026-10-06", "2026-10-09", "2026-10-10"];
        for (let i = 0; i < 20; i += 1) {
          const data = dias[(i * 3) % 5] ?? "2026-10-06";
          const minutos = 480 + ((i * 105) % 600);
          const hora = `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
          await arrastar(page, topoDo(bloco(page, "Tarefa A")), await naHora(page, data, hora));
          await expect(bloco(page, "Tarefa A")).toHaveAccessibleName(`Tarefa A, ${data} ${hora}`);
        }
      });
    });
  }
}
