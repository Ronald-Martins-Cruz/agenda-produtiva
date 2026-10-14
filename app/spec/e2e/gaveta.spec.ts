import { expect, test } from "@playwright/test";

import type { Casca } from "./suporte/Casca";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// "Hoje" = terça, 06/10/2026: a semana de hoje vai de 4 a 10/10. Nenhum
// cenário altera tarefas.
const SEMANA_DE_HOJE_NA_ANALISE = "/analise/semana/2026/10/6";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** O ≡ recolhe a gaveta, depois a mostra de novo, conferindo o `aria-expanded`. */
async function recolherEMostrar(casca: Casca): Promise<void> {
  const { cabecalho, gaveta } = casca;
  await expect(gaveta.regiao).toBeVisible();
  await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");

  await cabecalho.menuPrincipal.click();
  await expect(gaveta.regiao).toBeHidden();
  await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");

  await cabecalho.menuPrincipal.click();
  await expect(gaveta.regiao).toBeVisible();
  await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
}

test.describe("o ≡ e a gaveta", () => {
  test("o ≡ recolhe e mostra a gaveta nas três telas", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { gaveta } = casca;

    await recolherEMostrar(casca);

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/6");
    await recolherEMostrar(casca);

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await recolherEMostrar(casca);
  });

  test("a gaveta recolhida continua recolhida ao trocar de tela, de visão e de data, e recarregar a página a mostra de novo", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await cabecalho.menuPrincipal.click();
    await expect(gaveta.regiao).toBeHidden();

    await page.goBack();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("outubro de 2026");
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");

    await cabecalho.proximo.click();
    await casca.esperarCaminho("/semana/2026/10/13");
    await cabecalho.escolherVisao("Mês");
    await casca.esperarCaminho("/mes/2026/10/13");
    await expect(gaveta.regiao).toBeHidden();

    await cabecalho.menuPrincipal.click();
    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/mes/2026/10/13");
    await cabecalho.menuPrincipal.click();
    await expect(gaveta.regiao).toBeHidden();
    await page.goBack();
    await casca.esperarCaminho("/mes/2026/10/13");
    await expect(gaveta.regiao).toBeHidden();

    await page.reload();
    await casca.esperar();
    await expect(gaveta.regiao).toBeVisible();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
  });
});

test.describe("os links da gaveta, da Agenda para a Análise e de volta", () => {
  test("da Semana, a Análise abre a semana daquele dia, e Agenda volta à mesma semana", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/8");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/8");
    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");

    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/8");
    await expect(cabecalho.seletorVisao).toHaveText("Semana");
    await expect(cabecalho.titulo).toHaveText("outubro de 2026");
  });

  test("do Dia, a Análise abre a semana daquele dia, e Agenda volta ao mesmo dia", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/10/20");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/20");
    await expect(cabecalho.titulo).toHaveText("18 – 24 de out. de 2026");

    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/dia/2026/10/20");
    await expect(cabecalho.titulo).toHaveText("20 de outubro de 2026");
  });

  test("do Mês, a Análise abre o mês, e Agenda volta ao mesmo mês", async ({
    page,
  }) => {
    const casca = await entrar(page, "/mes/2026/11/20");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/mes/2026/11/20");
    await expect(cabecalho.titulo).toHaveText("novembro de 2026");

    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/mes/2026/11/20");
    await expect(cabecalho.seletorVisao).toHaveText("Mês");
    await expect(cabecalho.titulo).toHaveText("novembro de 2026");
  });
});

test.describe("os links da gaveta, de Categorias e da tela atual", () => {
  test("Categorias abre a tela dela, e de lá Análise e Agenda seguem a última agenda aberta", async ({
    page,
  }) => {
    const casca = await entrar(page, "/mes/2026/11/20");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await expect(cabecalho.titulo).toHaveText("Categorias");

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/mes/2026/11/20");

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/mes/2026/11/20");
    await expect(cabecalho.titulo).toHaveText("novembro de 2026");
  });

  test("sem uma agenda aberta antes na aba, Análise abre a semana de hoje e Agenda vai para a raiz", async ({
    page,
  }) => {
    const casca = await entrar(page, "/categorias");
    const { gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho(SEMANA_DE_HOJE_NA_ANALISE);

    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  });

  test("o link da tela atual fica marcado, e só ele", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { gaveta } = casca;

    await expect(gaveta.linkAtual).toHaveCount(1);
    await expect(gaveta.link("Agenda")).toHaveAttribute("aria-current", "page");

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/6");
    await expect(gaveta.linkAtual).toHaveCount(1);
    await expect(gaveta.link("Análise")).toHaveAttribute("aria-current", "page");

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await expect(gaveta.linkAtual).toHaveCount(1);
    await expect(gaveta.link("Categorias")).toHaveAttribute("aria-current", "page");
  });
});

test.describe("o que cada tela põe na casca", () => {
  test("na Agenda, a gaveta tem as telas e, abaixo delas, o painel Produtividade, sem o Criar nem o minicalendário", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { gaveta } = casca;
    const produtividade = new Produtividade(page);

    await expect(produtividade.painel).toBeVisible();
    await expect(produtividade.percentualDoPainel).toHaveText("78%");
    const ultimoLink = await gaveta.link("Categorias").boundingBox();
    const painel = await produtividade.painel.boundingBox();
    expect(painel?.y).toBeGreaterThan(ultimoLink?.y ?? Infinity);
    await expect(page.getByRole("button", { name: "Criar", exact: true })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Minicalendário" })).toHaveCount(0);

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/6");
    await expect(produtividade.painel).toHaveCount(0);

    await gaveta.link("Categorias").click();
    await casca.esperarCaminho("/categorias");
    await expect(produtividade.painel).toHaveCount(0);
  });

  test("em Categorias, o cabeçalho tem só o título, além do ≡, do nome e do menu do usuário", async ({
    page,
  }) => {
    const casca = await entrar(page, "/categorias");
    const { cabecalho } = casca;

    await expect(cabecalho.titulo).toHaveText("Categorias");
    await expect(cabecalho.menuPrincipal).toBeVisible();
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeVisible();
    await expect(cabecalho.avatar).toBeVisible();
    await expect(cabecalho.hoje).toHaveCount(0);
    await expect(cabecalho.anterior).toHaveCount(0);
    await expect(cabecalho.proximo).toHaveCount(0);
    await expect(cabecalho.seletorVisao).toHaveCount(0);
    await expect(new Produtividade(page).indicador).toHaveCount(0);
  });

  test("na Análise, o cabeçalho tem Hoje, ‹ ›, o título do período, o indicador e o seletor de período, além do ≡, do nome e do menu do usuário", async ({
    page,
  }) => {
    const casca = await entrar(page, "/analise/semana/2026/10/6");
    const { cabecalho } = casca;

    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await expect(cabecalho.menuPrincipal).toBeVisible();
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeVisible();
    await expect(cabecalho.avatar).toBeVisible();
    await expect(cabecalho.hoje).toBeVisible();
    await expect(cabecalho.anterior).toBeVisible();
    await expect(cabecalho.proximo).toBeVisible();
    await expect(new Produtividade(page).indicador).toHaveText("78%");
    await expect(new PaginaAnalise(page).seletorPeriodo).toHaveText("Semana");
    await expect(cabecalho.seletorVisao).toHaveCount(0);
  });
});

test.describe("a URL da Análise", () => {
  test("sem período, ou com um período que não vale, a Análise vai para a semana de hoje", async ({
    page,
  }) => {
    const casca = await entrar(page, "/analise");
    await casca.esperarCaminho(SEMANA_DE_HOJE_NA_ANALISE);
    await expect(casca.cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");

    for (const invalida of [
      "/analise/dia/2026/10/8",
      "/analise/semana/2026/2/30",
      "/analise/mes/abc/1/1",
      "/analise/ano/1/1/1",
      "/analise/semana/2026/10/8/9",
      "/analise/personalizado/2026-10-01",
      "/analise/personalizado/2026-10-10/2026-10-01",
      "/analise/personalizado/2026-02-30/2026-03-01",
      "/analise/personalizado/2016-01-01/2026-10-06",
    ]) {
      await casca.abrir(invalida);
      await casca.esperarCaminho(SEMANA_DE_HOJE_NA_ANALISE);
    }
  });

  test("os quatro formatos de período ficam na URL, na forma sem zeros à esquerda", async ({
    page,
  }) => {
    const casca = await entrar(page, "/analise/semana/2026/10/8");
    await casca.esperarCaminho("/analise/semana/2026/10/8");

    for (const [valida, titulo] of [
      ["/analise/mes/2026/11/20", "novembro de 2026"],
      ["/analise/ano/2027/3/1", "2027"],
      ["/analise/personalizado/2026-10-01/2026-10-06", "1 – 6 de out. de 2026"],
      ["/analise/personalizado/2026-10-06/2026-10-06", "6 de out. de 2026"],
    ] as const) {
      await casca.abrir(valida);
      await casca.esperarCaminho(valida);
      await expect(casca.cabecalho.titulo).toHaveText(titulo);
    }

    await casca.abrir("/analise/semana/2026/10/08");
    await casca.esperarCaminho("/analise/semana/2026/10/8");
  });
});
