import { expect, test, type Page } from "@playwright/test";

import {
  CELULAR,
  caixaDe,
  cortadoComReticencias,
  semRolagemHorizontal,
} from "./suporte/celular";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A Análise no celular (escopo v3 §5), no Pixel 7: as pizzas uma abaixo da
// outra, as barras e a tabela na largura da tela, as colunas só com o nome
// (o período fica no título do cabeçalho) e os campos do Personalizado numa
// linha própria. A massa é a da Análise (api/sql/teste/050-analise.sql), a
// mesma do analise.spec.ts, com os mesmos números, e o agora = terça,
// 06/10/2026, 10:00: o concluído e o cumprimento contam só o que já
// terminou (design §4.4). Nenhum cenário altera tarefas.
//
// Semana de 04 a 10/10, em pontos: Carreira 100, 40, 80% (40 de 50); Saúde
// 9, 7, 100%; Total 114, 47, 82%. Em horas: Carreira 22 h 30, 9 h 30, 100%;
// Total 25 h 45, 11 h 45, 100%. De 01 a 06/10: Total 87, 47, 82%.
test.use(CELULAR);

const USUARIO_ANALISE = {
  email: "usuario.analise@example.com",
  senha: "senha-correta",
} as const;

const SEMANA_DE_HOJE = "/analise/semana/2026/10/6";
/** A margem lateral do conteúdo no compacto (a de Categorias também). */
const MARGEM_DO_COMPACTO = 16;

const PLANEJADO_DA_SEMANA = [
  "Carreira: 100 pontos, 88%",
  "FAR: 5 pontos, 4%",
  "Saúde: 9 pontos, 8%",
] as const;
const CONCLUIDO_DA_SEMANA = [
  "Carreira: 40 pontos, 85%",
  "Saúde: 7 pontos, 15%",
] as const;
const PLANEJADO_DE_SAUDE = [
  "Saúde (geral): 2 pontos, 22%",
  "Atividade física: 3 pontos, 33%",
  "Sono: 4 pontos, 44%",
] as const;
/** O Exames (a geral), concluído adiantado, ainda não terminou: só 7 pontos. */
const CONCLUIDO_DE_SAUDE = [
  "Atividade física: 3 pontos, 43%",
  "Sono: 4 pontos, 57%",
] as const;
const MESES = [
  "jan.",
  "fev.",
  "mar.",
  "abr.",
  "mai.",
  "jun.",
  "jul.",
  "ago.",
  "set.",
  "out.",
  "nov.",
  "dez.",
] as const;

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** Entra como o usuário da Análise em `caminho`. */
async function entrarNaAnalise(page: Page, caminho = SEMANA_DE_HOJE) {
  const casca = await entrar(page, caminho, USUARIO_ANALISE);
  return { casca, analise: new PaginaAnalise(page) };
}

/** Nem a página nem o painel rolam na horizontal. */
async function semRolagem(page: Page): Promise<void> {
  await semRolagemHorizontal(page);
  await semRolagemHorizontalNoPainel(page);
}

/** A caixa de `de baixo` começa depois do fim da de `de cima`: uma abaixo da outra. */
async function esperarUmaAbaixoDaOutra(
  deCima: Parameters<typeof caixaDe>[0],
  deBaixo: Parameters<typeof caixaDe>[0],
): Promise<void> {
  await expect
    .poll(async () => {
      const cima = await caixaDe(deCima);
      const baixo = await caixaDe(deBaixo);
      return baixo.y - (cima.y + cima.height);
    })
    .toBeGreaterThanOrEqual(0);
}

test.describe("as pizzas no celular", () => {
  test("a pizza do concluído fica abaixo da do planejado, cada uma com a legenda, também num tablet de 768 px", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const planejado = analise.pizza("Planejado");
    const concluido = analise.pizza("Concluído");

    await planejado.esperarMarcas("button", PLANEJADO_DA_SEMANA);
    await concluido.esperarMarcas("button", CONCLUIDO_DA_SEMANA);
    await expect(planejado.itensDaLegenda()).toHaveText([
      "Carreira100",
      "FAR5",
      "Saúde9",
    ]);
    await expect(concluido.itensDaLegenda()).toHaveText(["Carreira40", "Saúde7"]);
    await esperarUmaAbaixoDaOutra(planejado.figura, concluido.figura);
    await semRolagem(page);

    // Ainda no compacto, numa tela em que as duas caberiam lado a lado.
    await page.setViewportSize({ width: 768, height: CELULAR.viewport.height });
    await esperarUmaAbaixoDaOutra(planejado.figura, concluido.figura);
    await semRolagem(page);
  });
});

test.describe("a tabela no celular", () => {
  test("as colunas mostram Planejado, Concluído e Cumprimento, com o período no título do cabeçalho e o detalhe no hover, e os números são os de sempre", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);

    await expect(casca.cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await expect(analise.coluna("Planejado")).toHaveText("Planejado");
    await expect(analise.coluna("Até agora")).toHaveText("Até agora");
    await expect(analise.coluna("Concluído")).toHaveText("Concluído");
    await expect(analise.coluna("Cumprimento")).toHaveText("Cumprimento");
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras.",
    );
    await expect(analise.coluna("Até agora")).toHaveAttribute(
      "title",
      "As tarefas da semana que já terminaram, em qualquer estado.",
    );
    await expect(analise.coluna("Cumprimento")).toHaveAttribute(
      "title",
      "O concluído sobre o que conta: só as tarefas que já terminaram, em qualquer estado.",
    );
    await analise.esperarValores("Carreira", ["100", "50", "40", "80%"]);
    await expect(analise.celula("Carreira", "Cumprimento")).toHaveAttribute(
      "title",
      "40 de 50 pontos",
    );
    await analise.esperarValores("Atividade física", ["3", "3", "3", "100%"]);
    await analise.esperarValores("Saúde", ["9", "7", "7", "100%"]);
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);
    await expect(new Produtividade(page).indicador).toHaveText("82%");
    const tabela = await caixaDe(analise.tabela);
    expect(tabela.x).toBe(MARGEM_DO_COMPACTO);
    expect(tabela.x + tabela.width).toBe(CELULAR.viewport.width - MARGEM_DO_COMPACTO);
    // Os nomes da massa cabem numa linha: a subcategoria mais longa tem a
    // altura de uma curta (a menos do arredondamento da tabela).
    const alturaDaLonga = (await caixaDe(analise.linha("Atividade física"))).height;
    const alturaDaCurta = (await caixaDe(analise.linha("Sono"))).height;
    expect(Math.abs(alturaDaLonga - alturaDaCurta)).toBeLessThan(1);
    await semRolagem(page);
  });

  test("em Horas, a tabela mostra as durações e continua cabendo na tela", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    await analise.esperarValores("Carreira", ["100", "50", "40", "80%"]);

    await analise.unidade("Horas").tap();

    await expect(analise.unidade("Horas")).toHaveAttribute("aria-checked", "true");
    await analise.esperarValores("Carreira", ["22 h 30", "9 h 30", "9 h 30", "100%"]);
    await analise.esperarValores("Total", ["25 h 45", "11 h 45", "11 h 45", "100%"]);
    await expect(analise.coluna("Planejado")).toHaveText("Planejado");
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras. Só tarefas com duração (2 sem duração fora).",
    );
    await semRolagem(page);
  });
});

test.describe("o detalhe no celular", () => {
  test("tocar numa fatia abre o detalhe da categoria, e Todas as categorias volta", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);

    await analise.pizza("Planejado").marca("Saúde: 9 pontos, 8%").tap();

    await analise.pizza("Planejado").esperarMarcas("img", PLANEJADO_DE_SAUDE);
    await analise.pizza("Concluído").esperarMarcas("img", CONCLUIDO_DE_SAUDE);
    await expect(analise.linha("Saúde")).toHaveAttribute("aria-current", "true");
    await semRolagem(page);

    await analise.todasAsCategorias.tap();

    await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
    await expect(analise.todasAsCategorias).toHaveCount(0);
  });
});

test.describe("o Personalizado no celular", () => {
  test("os campos De e Até ficam numa linha própria logo abaixo do cabeçalho, inteiros na tela; um período válido vai para a URL dele, e um inválido mostra o erro", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    await analise.seletorPeriodo.tap();
    await page.getByRole("menuitemradio", { name: "Personalizado" }).tap();
    await casca.esperarCaminho("/analise/personalizado/2026-10-04/2026-10-10");
    await expect(analise.de).toHaveValue("04/10/2026");

    // Os dois campos, com o botão do seletor de data de cada um, numa linha
    // só, abaixo do cabeçalho e antes do alternador, dentro da tela.
    const cabecalho = await caixaDe(casca.cabecalho.banner);
    const de = await caixaDe(analise.de);
    const ate = await caixaDe(analise.ate);
    const botaoDoAte = analise.personalizado.getByRole("button", {
      name: "Escolher a data: Até",
    });
    const seletorDoAte = await caixaDe(botaoDoAte);
    expect(de.y).toBeGreaterThanOrEqual(cabecalho.y + cabecalho.height);
    expect(ate.y).toBeCloseTo(de.y, 0);
    expect(seletorDoAte.x + seletorDoAte.width).toBeLessThanOrEqual(
      CELULAR.viewport.width,
    );
    expect((await caixaDe(analise.alternador)).y).toBeGreaterThanOrEqual(
      de.y + de.height,
    );
    await semRolagem(page);

    await analise.de.fill("01/10/2026");
    await analise.ate.fill("06/10/2026");
    await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-10-06");
    await analise.esperarValores("Total", ["87", "57", "47", "82%"]);
    await expect(new Produtividade(page).indicador).toHaveText("82%");

    await analise.ate.fill("01/09/2026");
    await expect(analise.erro).toHaveText(
      "A data inicial deve ser anterior ou igual à final.",
    );
    await expect(analise.erro).toBeInViewport();
    await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-10-06");
    await semRolagem(page);

    // Num celular de 360 px, os dois campos dividem a largura e continuam
    // numa linha só, inteiros na tela.
    await page.setViewportSize({ width: 360, height: CELULAR.viewport.height });
    await expect
      .poll(async () => {
        const caixa = await caixaDe(botaoDoAte);
        return caixa.x + caixa.width;
      })
      .toBeLessThanOrEqual(360);
    expect((await caixaDe(analise.ate)).y).toBeCloseTo(
      (await caixaDe(analise.de)).y,
      0,
    );
    await semRolagem(page);
  });
});

test.describe("sem rolagem horizontal na Análise do celular", () => {
  test("na Semana, no Mês, no Ano, com os doze meses nas barras, e no Personalizado", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);
    await expect(analise.barras.figura).toBeVisible();
    await semRolagem(page);

    await casca.abrir("/analise/mes/2026/10/6");
    await analise.esperarValores("Total", ["122", "57", "47", "82%"]);
    await expect(analise.barras.texto("Concluído por semana · out. 2026")).toBeVisible();
    await semRolagem(page);

    await casca.abrir("/analise/ano/2026/10/6");
    await expect(analise.barras.texto("Concluído por mês · 2026")).toBeVisible();
    await expect(analise.barras.rotulosDasColunas(/^[a-zç]{3}\.$/)).toHaveText([
      ...MESES,
    ]);
    await semRolagem(page);

    await casca.abrir("/analise/personalizado/2025-10-01/2026-03-31");
    await expect(
      analise.barras.texto("Concluído por mês · 1 out. 2025–31 mar. 2026"),
    ).toBeVisible();
    await expect(analise.coluna("Até agora")).toHaveCount(0);
    await expect(analise.de).toHaveValue("01/10/2025");
    await semRolagem(page);
  });
});

test.describe("no largo, a 1024 px", () => {
  test("na semana que vira o ano, o título do período cede, e o seletor de período não fica sobre o avatar; a 1280 px, o título cabe inteiro", async ({
    page,
  }) => {
    const altura = CELULAR.viewport.height;
    await page.setViewportSize({ width: 1024, height: altura });
    const { casca, analise } = await entrarNaAnalise(
      page,
      "/analise/semana/2026/12/29",
    );
    const { cabecalho } = casca;
    await expect(cabecalho.titulo).toHaveText(
      "27 de dez. de 2026 – 2 de jan. de 2027",
    );

    const seletor = await caixaDe(analise.seletorPeriodo);
    const avatar = await caixaDe(cabecalho.avatar);
    const indicador = await caixaDe(new Produtividade(page).indicador);
    expect(seletor.x + seletor.width).toBeLessThanOrEqual(avatar.x);
    expect(indicador.x + indicador.width).toBeLessThanOrEqual(seletor.x);
    expect(await cortadoComReticencias(cabecalho.titulo)).toBe(true);

    await page.setViewportSize({ width: 1280, height: altura });
    await expect.poll(() => cortadoComReticencias(cabecalho.titulo)).toBe(false);
  });
});
