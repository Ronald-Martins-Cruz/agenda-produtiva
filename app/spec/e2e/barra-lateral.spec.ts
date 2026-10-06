import { expect, test } from "@playwright/test";

import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("o ≡ recolhe e mostra a barra lateral", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const { cabecalho, barraLateral } = casca;
  await expect(barraLateral.regiao).toBeVisible();
  await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");

  await cabecalho.menuPrincipal.click();
  await expect(barraLateral.regiao).toBeHidden();
  await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");

  await cabecalho.menuPrincipal.click();
  await expect(barraLateral.regiao).toBeVisible();
  await expect(barraLateral.criar).toBeVisible();
});

test("o botão Criar aparece na barra lateral", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");

  await expect(casca.barraLateral.criar).toBeVisible();
  await expect(casca.barraLateral.criar).toBeEnabled();
});

test("o minicalendário navega de mês pelas próprias setas, sem mudar a visão", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const mini = casca.barraLateral.miniCalendario;
  await expect(mini.grade).toHaveAccessibleName("outubro de 2026");

  await mini.proximoMes.click();
  await mini.proximoMes.click();
  await expect(mini.grade).toHaveAccessibleName("dezembro de 2026");
  await mini.mesAnterior.click();
  await expect(mini.grade).toHaveAccessibleName("novembro de 2026");

  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
});

test("clicar num dia do minicalendário vai a ele na visão atual", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/2026/10/6");
  const mini = casca.barraLateral.miniCalendario;

  await mini.proximoMes.click();
  await mini.dia("sexta-feira, 20 de novembro de 2026").click();

  await casca.esperarCaminho("/mes/2026/11/20");
  await expect(casca.cabecalho.titulo).toHaveText("novembro de 2026");
  await expect(mini.grade).toHaveAccessibleName("novembro de 2026");

  await casca.cabecalho.escolherVisao("Dia");
  await mini.dia("domingo, 29 de novembro de 2026").click();
  await casca.esperarCaminho("/dia/2026/11/29");
});

test("o minicalendário destaca hoje e o período exibido", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/20");
  const mini = casca.barraLateral.miniCalendario;

  await expect(mini.hoje).toHaveCount(1);
  await expect(mini.hoje).toHaveAccessibleName(
    "terça-feira, 6 de outubro de 2026",
  );
  await expect(mini.diasDoPeriodo).toHaveCount(7);
  await expect(mini.diasDoPeriodo.first()).toHaveText("18");
  await expect(mini.diasDoPeriodo.last()).toHaveText("24");

  await casca.cabecalho.escolherVisao("Dia");
  await expect(mini.diasDoPeriodo).toHaveCount(1);
  await expect(mini.diasDoPeriodo).toHaveText("20");

  await casca.cabecalho.escolherVisao("Mês");
  await expect(mini.diasDoPeriodo).toHaveCount(31);
  await expect(mini.diasDoPeriodo.first()).toHaveText("1");
  await expect(mini.diasDoPeriodo.last()).toHaveText("31");
});
