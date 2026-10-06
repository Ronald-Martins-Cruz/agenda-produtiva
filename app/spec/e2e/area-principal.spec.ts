import { expect, test } from "@playwright/test";

import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("a Semana tem um contêiner com as 7 colunas, de domingo a sábado, e hoje destacado", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const area = casca.areaPrincipal;

  await expect(area.visao("Semana")).toBeVisible();
  await expect(area.colunas).toHaveCount(7);
  await expect(area.colunas.first()).toHaveAccessibleName(
    "domingo, 4 de outubro de 2026",
  );
  await expect(area.colunas.first()).toContainText("dom.");
  await expect(area.colunas.first()).toContainText("4");
  await expect(area.colunas.last()).toHaveAccessibleName(
    "sábado, 10 de outubro de 2026",
  );
  await expect(area.colunaDeHoje).toHaveCount(1);
  await expect(area.colunaDeHoje).toHaveAccessibleName(
    "terça-feira, 6 de outubro de 2026",
  );

  await casca.cabecalho.proximo.click();
  await expect(area.colunas.first()).toHaveAccessibleName(
    "domingo, 11 de outubro de 2026",
  );
  await expect(area.colunaDeHoje).toHaveCount(0);
});

test("o Dia tem um contêiner com a coluna do dia", async ({ page }) => {
  const casca = await entrar(page, "/dia/2026/10/6");
  const area = casca.areaPrincipal;

  await expect(area.visao("Dia")).toBeVisible();
  await expect(area.colunas).toHaveCount(1);
  await expect(area.colunaDeHoje).toHaveAccessibleName(
    "terça-feira, 6 de outubro de 2026",
  );
  await expect(area.colunaDeHoje).toContainText("ter.");
});

test("o Mês tem um contêiner com os dias da semana nas colunas", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/2026/10/6");
  const area = casca.areaPrincipal;

  await expect(area.visao("Mês")).toBeVisible();
  await expect(area.visao("Semana")).toHaveCount(0);
  await expect(area.colunas).toHaveCount(7);
  await expect(area.colunas.first()).toHaveAccessibleName("domingo");
  await expect(area.colunas.last()).toHaveAccessibleName("sábado");
});
