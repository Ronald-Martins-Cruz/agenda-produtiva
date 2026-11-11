import { expect, test } from "@playwright/test";

import type { Casca } from "./suporte/Casca";
import {
  CELULAR,
  caixaDe,
  cortadoComReticencias,
  semRolagemHorizontal,
} from "./suporte/celular";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A casca no celular (escopo v3 §2), no Pixel 7: abaixo de 1024 px, o
// cabeçalho tem duas linhas, a gaveta é uma folha pela esquerda, fechada por
// padrão, e nenhuma tela rola na horizontal. "Hoje" = terça, 06/10/2026: a
// semana de hoje vai de 4 a 10/10. Nenhum cenário altera tarefas.
test.use(CELULAR);

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** O meio vertical de uma caixa. */
function meio(caixa: { y: number; height: number }): number {
  return caixa.y + caixa.height / 2;
}

/**
 * Com um título que cabe na primeira linha do cabeçalho, ele não cede nada:
 * não é cortado, e o indicador vem logo depois dele, com o espaço que sobra
 * entre o indicador e o avatar. Devolve a altura do cabeçalho, que tem as
 * duas linhas.
 */
async function alturaComTituloQueCabe(
  casca: Casca,
  tituloInteiro: string,
): Promise<number> {
  const { cabecalho } = casca;
  await expect(cabecalho.titulo).toHaveText(tituloInteiro);
  expect(await cortadoComReticencias(cabecalho.titulo)).toBe(false);

  const titulo = await caixaDe(cabecalho.titulo);
  const indicador = await caixaDe(new Produtividade(casca.page).indicador);
  const avatar = await caixaDe(cabecalho.avatar);
  const depoisDoTitulo = indicador.x - (titulo.x + titulo.width);
  const antesDoAvatar = avatar.x - (indicador.x + indicador.width);
  expect(antesDoAvatar).toBeGreaterThan(depoisDoTitulo);
  return (await caixaDe(cabecalho.banner)).height;
}

/**
 * Abre `caminho`, cujo título não cabe na primeira linha do cabeçalho, e
 * confere que ela não quebrou: o indicador e o avatar continuam na faixa do
 * ≡, acima da caixa de "Hoje"; o cabeçalho tem a altura de duas linhas
 * (`alturaDeDuasLinhas`, medida antes num título que cabe); e quem cede é o
 * título, cortado com reticências, com o texto inteiro no DOM.
 */
async function conferirTituloCortadoNaPrimeiraLinha(
  casca: Casca,
  caminho: string,
  tituloInteiro: string,
  alturaDeDuasLinhas: number,
): Promise<void> {
  const { cabecalho } = casca;
  await casca.abrir(caminho);
  await casca.esperarCaminho(caminho);
  await expect(cabecalho.titulo).toHaveText(tituloInteiro);

  const menu = await caixaDe(cabecalho.menuPrincipal);
  const hoje = await caixaDe(cabecalho.hoje);
  for (const naPrimeira of [
    new Produtividade(casca.page).indicador,
    cabecalho.avatar,
  ]) {
    const caixa = await caixaDe(naPrimeira);
    expect(meio(caixa)).toBeGreaterThan(menu.y);
    expect(meio(caixa)).toBeLessThan(menu.y + menu.height);
    expect(caixa.y + caixa.height).toBeLessThanOrEqual(hoje.y);
  }
  expect((await caixaDe(cabecalho.banner)).height).toBeCloseTo(alturaDeDuasLinhas, 0);
  expect(await cortadoComReticencias(cabecalho.titulo)).toBe(true);
}

test.describe("o cabeçalho no celular", () => {
  test("entrar pelo login leva à semana de hoje, com o título curto e o indicador na primeira linha e Hoje, ‹ › e o seletor na segunda", async ({
    page,
  }) => {
    const casca = await entrar(page);
    const { cabecalho } = casca;
    const indicador = new Produtividade(page).indicador;

    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("out. de 2026");
    await expect(indicador).toHaveText("62%");
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeHidden();

    // A primeira linha: ≡, o título, o indicador e o avatar, lado a lado.
    const titulo = await caixaDe(cabecalho.titulo);
    for (const naPrimeira of [cabecalho.menuPrincipal, indicador, cabecalho.avatar]) {
      const caixa = await caixaDe(naPrimeira);
      expect(meio(caixa)).toBeGreaterThan(titulo.y);
      expect(meio(caixa)).toBeLessThan(titulo.y + titulo.height);
    }
    expect((await caixaDe(cabecalho.menuPrincipal)).x).toBeLessThan(titulo.x);
    expect((await caixaDe(cabecalho.avatar)).x).toBeGreaterThan(titulo.x);

    // A segunda linha: Hoje, ‹ › e o seletor, abaixo do título.
    for (const naSegunda of [
      cabecalho.hoje,
      cabecalho.anterior,
      cabecalho.proximo,
      cabecalho.seletorVisao,
    ]) {
      expect((await caixaDe(naSegunda)).y).toBeGreaterThanOrEqual(
        titulo.y + titulo.height,
      );
    }
  });

  test("no Dia e na Semana, o título é o curto", async ({ page }) => {
    const casca = await entrar(page, "/dia/2026/10/6");
    const { cabecalho } = casca;
    await expect(cabecalho.titulo).toHaveText("6 de out. de 2026");

    for (const [caminho, titulo] of [
      ["/semana/2026/10/6", "out. de 2026"],
      ["/semana/2026/9/29", "set. – out. de 2026"],
      ["/semana/2026/12/29", "dez. de 2026 – jan. de 2027"],
    ] as const) {
      await casca.abrir(caminho);
      await casca.esperarCaminho(caminho);
      await expect(cabecalho.titulo).toHaveText(titulo);
    }
  });

  test("em Categorias, o cabeçalho tem só a primeira linha, com o título da tela", async ({
    page,
  }) => {
    const casca = await entrar(page, "/categorias");
    const { cabecalho } = casca;

    await expect(cabecalho.titulo).toHaveText("Categorias");
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeHidden();
    await expect(cabecalho.hoje).toHaveCount(0);
    await expect(cabecalho.seletorVisao).toHaveCount(0);
    const menu = await caixaDe(cabecalho.menuPrincipal);
    for (const naPrimeira of [cabecalho.titulo, cabecalho.avatar]) {
      const caixa = await caixaDe(naPrimeira);
      expect(meio(caixa)).toBeGreaterThan(menu.y);
      expect(meio(caixa)).toBeLessThan(menu.y + menu.height);
    }
    // Uma linha só: o cabeçalho não chega à altura de dois ≡.
    expect((await caixaDe(cabecalho.banner)).height).toBeLessThan(2 * menu.height);
  });

  test("na Análise, um título que não cabe na primeira linha é cortado com reticências, e o indicador e o avatar continuam nela", async ({
    page,
  }) => {
    const casca = await entrar(page, "/analise/semana/2026/10/6");
    const duasLinhas = await alturaComTituloQueCabe(casca, "4 – 10 de out. de 2026");

    await conferirTituloCortadoNaPrimeiraLinha(
      casca,
      "/analise/semana/2026/12/29",
      "27 de dez. de 2026 – 2 de jan. de 2027",
      duasLinhas,
    );
  });
});

test.describe("o cabeçalho num celular de 360 px de largura", () => {
  // O Android comum, mais estreito que o Pixel 7; o resto do aparelho é o
  // mesmo (o toque, `isMobile`).
  test.use({ viewport: { width: 360, height: CELULAR.viewport.height } });

  test("na Agenda, o título da semana que vira o ano é cortado com reticências, e o indicador e o avatar continuam na primeira linha", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const duasLinhas = await alturaComTituloQueCabe(casca, "out. de 2026");

    await conferirTituloCortadoNaPrimeiraLinha(
      casca,
      "/semana/2026/12/29",
      "dez. de 2026 – jan. de 2027",
      duasLinhas,
    );
  });
});

test.describe("a gaveta no celular", () => {
  test("começa fechada; o ≡ a abre sobre o conteúdo, com o painel Produtividade e a pizza, e a fecha", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;
    const produtividade = new Produtividade(page);
    await expect(new GradeHorarios(page).colunas.first()).toBeVisible();

    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
    await expect(cabecalho.menuPrincipal).toHaveAttribute(
      "aria-controls",
      "gaveta-navegacao",
    );
    const painelAntes = await casca.caixaDoPainel();

    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.folha).toBeVisible();
    await expect(gaveta.regiao).toBeVisible();
    await expect(gaveta.regiao).toHaveAttribute("id", "gaveta-navegacao");
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
    await expect(gaveta.link("Agenda")).toHaveAttribute("aria-current", "page");
    await expect(gaveta.link("Análise")).toBeVisible();
    await expect(gaveta.link("Categorias")).toBeVisible();
    await expect(produtividade.painel).toBeVisible();
    await expect(produtividade.percentualDoPainel).toHaveText("62%");
    await expect(gaveta.planejado.figura).toBeVisible();

    // Sobre o conteúdo: o painel principal não saiu do lugar, e a folha o cobre.
    expect(await casca.caixaDoPainel()).toEqual(painelAntes);
    const folha = await caixaDe(gaveta.folha);
    expect(folha.x).toBeLessThan(painelAntes.x + painelAntes.width);
    expect(folha.x + folha.width).toBeGreaterThan(painelAntes.x);
    expect(folha.x + folha.width).toBeLessThan(painelAntes.x + painelAntes.width);

    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.folha).toHaveCount(0);
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
  });

  test("tocar num link navega e fecha a gaveta", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await cabecalho.menuPrincipal.tap();
    await gaveta.link("Análise").tap();
    await casca.esperarCaminho("/analise/semana/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await expect(gaveta.folha).toHaveCount(0);
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
  });

  test("tocar no fundo fecha a gaveta", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.regiao).toBeVisible();
    await page.clock.runFor(1);
    await gaveta.tocarNoFundo();
    await expect(gaveta.folha).toHaveCount(0);
    await expect(gaveta.regiao).toBeHidden();
    await casca.esperarCaminho("/semana/2026/10/6");
  });

  test("Esc fecha a gaveta", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.regiao).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gaveta.folha).toHaveCount(0);
    await expect(gaveta.regiao).toBeHidden();
  });
});

test.describe("sem rolagem horizontal no celular", () => {
  test("no Dia e na Semana", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    await expect(grade.colunas).toHaveCount(7);
    await semRolagemHorizontal(page);

    await casca.abrir("/dia/2026/10/6");
    await expect(grade.colunas).toHaveCount(1);
    await semRolagemHorizontal(page);
  });

  test("na Análise, na Semana e no Personalizado", async ({ page }) => {
    const casca = await entrar(page, "/analise/semana/2026/10/6");
    const analise = new PaginaAnalise(page);
    await expect(analise.tabela).toBeVisible();
    await semRolagemHorizontal(page);

    await casca.abrir("/analise/personalizado/2026-10-01/2026-10-06");
    await expect(analise.personalizado).toBeVisible();
    await expect(analise.tabela).toBeVisible();
    await semRolagemHorizontal(page);
  });

  test("em Categorias", async ({ page }) => {
    await entrar(page, "/categorias");
    await expect(new PaginaCategorias(page).ativas).toBeVisible();
    await semRolagemHorizontal(page);
  });

  test("no login", async ({ page }) => {
    const login = new PaginaLogin(page);
    await login.abrir();
    await expect(login.botaoEntrar).toBeVisible();
    await semRolagemHorizontal(page);
  });
});

test.describe("a fronteira entre o compacto e o largo", () => {
  const LARGO = 1024;
  const COMPACTO = LARGO - 1;

  test("a 1023 px a gaveta é a folha, fechada; a 1024 px, a de hoje, aberta; e cruzar a largura não leva o estado de uma para a outra", async ({
    page,
  }) => {
    const altura = CELULAR.viewport.height;
    await page.setViewportSize({ width: COMPACTO, height: altura });
    const casca = await entrar(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;

    /**
     * Muda a largura e espera o app desenhar o layout novo (o título curto é
     * o do compacto), para as conferências seguintes não passarem antes dele.
     */
    async function mudarLargura(largura: number): Promise<void> {
      await page.setViewportSize({ width: largura, height: altura });
      await expect(cabecalho.tituloComFolha).toHaveText(
        largura < LARGO ? "out. de 2026" : "outubro de 2026",
      );
    }

    // A 1023 px, a folha, fechada.
    await expect(cabecalho.titulo).toHaveText("out. de 2026");
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.folha).toBeVisible();
    await expect(gaveta.regiao).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gaveta.folha).toHaveCount(0);

    // A 1024 px, a de hoje, aberta, empurrando o conteúdo, com o nome no cabeçalho.
    await mudarLargura(LARGO);
    await expect(gaveta.regiao).toBeVisible();
    await expect(gaveta.folha).toHaveCount(0);
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeVisible();

    // A de hoje aberta não abre a folha.
    await mudarLargura(COMPACTO);
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");

    // Recolhida a de hoje, a folha aberta não a abre; de volta ao compacto, a
    // folha começa fechada.
    await mudarLargura(LARGO);
    await expect(gaveta.regiao).toBeVisible();
    await cabecalho.menuPrincipal.click();
    await expect(gaveta.regiao).toBeHidden();
    await mudarLargura(COMPACTO);
    await cabecalho.menuPrincipal.tap();
    await expect(gaveta.folha).toBeVisible();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
    await mudarLargura(LARGO);
    await expect(gaveta.folha).toHaveCount(0);
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
    await mudarLargura(COMPACTO);
    await expect(gaveta.regiao).toBeHidden();
    await expect(cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
  });
});
