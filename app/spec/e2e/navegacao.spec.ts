import { expect, test } from "@playwright/test";

import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("na Semana, ‹ › andam uma semana e Hoje volta, com o título do período", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const { cabecalho } = casca;
  await expect(cabecalho.anterior).toHaveAccessibleName("Semana anterior");
  await expect(cabecalho.proximo).toHaveAccessibleName("Próxima semana");
  await expect(cabecalho.titulo).toHaveText("outubro de 2026");

  await cabecalho.anterior.click();
  await casca.esperarCaminho("/semana/2026/9/29");
  await expect(cabecalho.titulo).toHaveText("set. – out. de 2026");

  await cabecalho.proximo.click();
  await cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");
  await expect(cabecalho.titulo).toHaveText("outubro de 2026");

  await cabecalho.hoje.click();
  await casca.esperarCaminho("/semana/2026/10/6");
});

test("a semana entre dois anos mostra os dois anos no título", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/12/30");

  await expect(casca.cabecalho.titulo).toHaveText("dez. de 2026 – jan. de 2027");
});

test("no Dia, ‹ › andam um dia e Hoje volta", async ({ page }) => {
  const casca = await entrar(page, "/dia/2026/10/6");
  const { cabecalho } = casca;
  await expect(cabecalho.anterior).toHaveAccessibleName("Dia anterior");
  await expect(cabecalho.proximo).toHaveAccessibleName("Próximo dia");
  await expect(cabecalho.titulo).toHaveText("6 de outubro de 2026");

  await cabecalho.proximo.click();
  await casca.esperarCaminho("/dia/2026/10/7");
  await expect(cabecalho.titulo).toHaveText("7 de outubro de 2026");

  await cabecalho.anterior.click();
  await cabecalho.anterior.click();
  await casca.esperarCaminho("/dia/2026/10/5");
  await expect(cabecalho.titulo).toHaveText("5 de outubro de 2026");

  await cabecalho.hoje.click();
  await casca.esperarCaminho("/dia/2026/10/6");
});

test("no Mês, ‹ › andam um mês e Hoje volta", async ({ page }) => {
  const casca = await entrar(page, "/mes/2026/10/6");
  const { cabecalho } = casca;
  await expect(cabecalho.anterior).toHaveAccessibleName("Mês anterior");
  await expect(cabecalho.proximo).toHaveAccessibleName("Próximo mês");
  await expect(cabecalho.titulo).toHaveText("outubro de 2026");

  await cabecalho.proximo.click();
  await casca.esperarCaminho("/mes/2026/11/6");
  await expect(cabecalho.titulo).toHaveText("novembro de 2026");

  await cabecalho.anterior.click();
  await cabecalho.anterior.click();
  await casca.esperarCaminho("/mes/2026/9/6");
  await expect(cabecalho.titulo).toHaveText("setembro de 2026");

  await cabecalho.hoje.click();
  await casca.esperarCaminho("/mes/2026/10/6");
});

test("no Mês, › a partir do dia 31 cai no último dia do mês seguinte", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/2026/1/31");

  await casca.cabecalho.proximo.click();

  await casca.esperarCaminho("/mes/2026/2/28");
  await expect(casca.cabecalho.titulo).toHaveText("fevereiro de 2026");
});

test("trocar de visão mantém a data", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/20");
  const { cabecalho } = casca;
  await expect(cabecalho.seletorVisao).toHaveText("Semana");

  await cabecalho.escolherVisao("Mês");
  await casca.esperarCaminho("/mes/2026/10/20");
  await expect(cabecalho.seletorVisao).toHaveText("Mês");

  await cabecalho.escolherVisao("Dia");
  await casca.esperarCaminho("/dia/2026/10/20");
  await expect(cabecalho.titulo).toHaveText("20 de outubro de 2026");

  await cabecalho.escolherVisao("Semana");
  await casca.esperarCaminho("/semana/2026/10/20");
});

test("voltar e avançar do navegador refazem a navegação", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  await casca.cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");
  await casca.cabecalho.escolherVisao("Mês");
  await casca.esperarCaminho("/mes/2026/10/13");

  await page.goBack();
  await casca.esperarCaminho("/semana/2026/10/13");
  await expect(casca.cabecalho.seletorVisao).toHaveText("Semana");

  await page.goBack();
  await casca.esperarCaminho("/semana/2026/10/6");

  await page.goForward();
  await casca.esperarCaminho("/semana/2026/10/13");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
});

test("data nas pontas do intervalo, cuja tela sairia dele, leva a hoje na mesma visão", async ({
  page,
}) => {
  const casca = await entrar(page, "/dia/1/1/1");
  await casca.esperarCaminho("/dia/2026/10/6");

  await casca.abrir("/semana/9999/12/31");
  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
});

test("perto das pontas do intervalo, o minicalendário não passa do último mês que cabe", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/1/2/1");
  const mini = casca.barraLateral.miniCalendario;
  await casca.esperarCaminho("/mes/1/2/1");
  await expect(mini.mesAnterior).toBeDisabled();
  await expect(mini.proximoMes).toBeEnabled();

  await casca.abrir("/mes/9999/11/30");
  await casca.esperarCaminho("/mes/9999/11/30");
  await expect(mini.proximoMes).toBeDisabled();
  await expect(mini.mesAnterior).toBeEnabled();
});

test("data inválida na URL leva a hoje na mesma visão", async ({ page }) => {
  const casca = await entrar(page, "/mes/2026/2/30");
  await casca.esperarCaminho("/mes/2026/10/6");

  await casca.abrir("/dia/abc/1/1");
  await casca.esperarCaminho("/dia/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("6 de outubro de 2026");
});
