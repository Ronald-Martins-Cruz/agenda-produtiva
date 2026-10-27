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

test("o seletor de visão tem só Dia e Semana", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/20");
  const { cabecalho } = casca;

  await cabecalho.seletorVisao.click();

  await expect(cabecalho.opcoesVisao).toHaveText(["Dia", "Semana"]);
});

test("trocar de visão mantém a data", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/20");
  const { cabecalho } = casca;
  await expect(cabecalho.seletorVisao).toHaveText("Semana");

  await cabecalho.escolherVisao("Dia");
  await casca.esperarCaminho("/dia/2026/10/20");
  await expect(cabecalho.seletorVisao).toHaveText("Dia");
  await expect(cabecalho.titulo).toHaveText("20 de outubro de 2026");

  await cabecalho.escolherVisao("Semana");
  await casca.esperarCaminho("/semana/2026/10/20");
  await expect(cabecalho.seletorVisao).toHaveText("Semana");
});

test("voltar e avançar do navegador refazem a navegação", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  await casca.cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");
  await casca.cabecalho.escolherVisao("Dia");
  await casca.esperarCaminho("/dia/2026/10/13");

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

test("data inválida na URL leva a hoje na mesma visão", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/2/30");
  await casca.esperarCaminho("/semana/2026/10/6");

  await casca.abrir("/dia/abc/1/1");
  await casca.esperarCaminho("/dia/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("6 de outubro de 2026");
});

test("um primeiro segmento que não é tela nenhuma leva à raiz, e dela à semana de hoje", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/20");

  await casca.abrir("/foo/2026/10/20");

  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
});

test.describe("o endereço do Mês, que saiu da agenda", () => {
  test("/mes com uma data leva à semana dessa data, sem ficar no histórico", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/13");

    await casca.abrir("/mes/2026/10/6");
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(casca.cabecalho.seletorVisao).toHaveText("Semana");

    await casca.abrir("/mes/2026/11/20");
    await casca.esperarCaminho("/semana/2026/11/20");
    await expect(casca.cabecalho.titulo).toHaveText("novembro de 2026");

    await page.goBack();
    await casca.esperarCaminho("/semana/2026/10/6");
  });

  test("/mes com uma data que não vale, ou sem data, leva à raiz", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/11/20");

    await casca.abrir("/mes/2026/13/1");
    await casca.esperarCaminho("/semana/2026/10/6");

    await casca.abrir("/mes/2026/2/30");
    await casca.esperarCaminho("/semana/2026/10/6");

    await casca.abrir("/mes");
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  });
});

test("da Semana e do Dia, o link Análise da gaveta abre a semana da data exibida", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/11/20");
  const { cabecalho, gaveta } = casca;

  await gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/11/20");
  await expect(cabecalho.titulo).toHaveText("15 – 21 de nov. de 2026");

  await casca.abrir("/dia/2026/10/20");
  await gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/20");
  await expect(cabecalho.titulo).toHaveText("18 – 24 de out. de 2026");
});
