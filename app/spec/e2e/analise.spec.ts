import { expect, test, type Page } from "@playwright/test";

import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa da Análise (api/sql/teste/050-analise.sql), num usuário só dela, e
// "hoje" = terça, 06/10/2026. Nenhum cenário altera tarefas.
//
// Semana de 04 a 10/10 (o exemplo do escopo v2 §2), em pontos:
//   Carreira 100, 50 de 80 (62%): (geral) 20, 10, 50%; Concursos 30, 20,
//     100%; Faculdade 30, 10, 50%; Trabalho (arquivada) 20, 10, 50%
//   FAR (arquivada) 5, 0, "—": Aparência 5, 0, "—"
//   Saúde 9, 9, 100%: (geral) 2; Atividade física 3; Sono 4
//   Total 114, 59 de 89 (66%), o painel da mesma semana
// Em horas (2 de dia inteiro fora: Atualizar o currículo e Exames):
//   Carreira 22 h 30, 11 h 30 de 18 h (63%); (geral) 1 h, 1 h, 100%;
//   Faculdade 7 h 30, 2 h 30, 50%; FAR 1 h, 0 min, "—"; Saúde (geral)
//   0 min, 0 min, "—"; Atividade física 45 min; Total 25 h 45, 13 h 45 de
//   20 h 15 (67%)
// Outubro: 122 planejados (Carreira 108). 2026: 128, 65 de 95 (68%),
// Carreira 114, 56 de 86 (65%). De 01 a 06/10: Carreira 80, 50, 62%; Total
// 87, 57, 65%. De 11 a 17/10 e em 2025: nada.
const USUARIO_ANALISE = {
  email: "usuario.analise@example.com",
  senha: "senha-correta",
} as const;

const SEMANA_DE_HOJE = "/analise/semana/2026/10/6";
const TER_06 = "terça-feira, 6 de outubro de 2026";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** Entra como o usuário da Análise em `caminho`. */
async function entrarNaAnalise(page: Page, caminho = SEMANA_DE_HOJE) {
  const casca = await entrar(page, caminho, USUARIO_ANALISE);
  return { casca, analise: new PaginaAnalise(page) };
}

/** Registra as chamadas à Análise e à produtividade feitas daqui em diante. */
function espiarConsultas(page: Page): string[] {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    const url = requisicao.url();
    if (url.includes("/analise?") || url.includes("/produtividade")) {
      chamadas.push(url);
    }
  });
  return chamadas;
}

test.describe("a tabela", () => {
  test("a semana mostra, por categoria e subcategoria, o planejado, o concluído e o cumprimento, e o Total é o painel da mesma semana", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    const produtividade = new Produtividade(page);

    await expect(casca.cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await expect(analise.nomesDasLinhas()).toHaveText([
      "Carreira",
      "Carreira (geral)",
      "Concursos",
      "Faculdade",
      "Trabalho",
      "FAR",
      "Aparência",
      "Saúde",
      "Saúde (geral)",
      "Atividade física",
      "Sono",
      "Total",
    ]);
    await analise.esperarValores("Carreira", ["100", "50", "62%"]);
    await expect(analise.celula("Carreira", "Cumprimento")).toHaveAttribute(
      "title",
      "50 de 80 pontos",
    );
    await analise.esperarValores("Carreira (geral)", ["20", "10", "50%"]);
    await analise.esperarValores("Concursos", ["30", "20", "100%"]);
    await analise.esperarValores("Faculdade", ["30", "10", "50%"]);
    await analise.esperarValores("Trabalho", ["20", "10", "50%"]);
    await analise.esperarValores("FAR", ["5", "0", "—"]);
    await analise.esperarValores("Aparência", ["5", "0", "—"]);
    await analise.esperarValores("Saúde", ["9", "9", "100%"]);
    await analise.esperarValores("Saúde (geral)", ["2", "2", "100%"]);
    await analise.esperarValores("Atividade física", ["3", "3", "100%"]);
    await analise.esperarValores("Sono", ["4", "4", "100%"]);
    await analise.esperarValores("Total", ["114", "59", "66%"]);
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "59 de 89 pontos",
    );
    await expect(produtividade.indicador).toHaveText("66%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "59 de 89 pontos",
    );

    // A mesma semana na Agenda (sem agenda antes, "Agenda" vai à de hoje).
    await casca.gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(produtividade.pontosDoPainel).toHaveText("59 de 89 pontos");
    await expect(produtividade.percentualDoPainel).toHaveText("66%");
  });
});

test.describe("a tabela: a cor, o recuo e o que cada coluna diz", () => {
  test("cada categoria tem a cor dela, e as subcategorias ficam recuadas embaixo, sem cor", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const categorias = new PaginaCategorias(page);
    await analise.esperarValores("Carreira", ["100", "50", "62%"]);

    expect(await analise.corDaLinha("Carreira")).toBe(
      (await categorias.lerToken("azul")).fundo,
    );
    expect(await analise.corDaLinha("FAR")).toBe(
      (await categorias.lerToken("rosa")).fundo,
    );
    expect(await analise.corDaLinha("Saúde")).toBe(
      (await categorias.lerToken("verde")).fundo,
    );
    await expect(
      analise.cabecalhoDaLinha("Concursos").getByTestId("amostra-cor"),
    ).toHaveCount(0);
    expect(await analise.xDoNome("Concursos")).toBeGreaterThan(
      await analise.xDoNome("Carreira"),
    );
    expect(await analise.xDoNome("Carreira (geral)")).toBeGreaterThan(
      await analise.xDoNome("Carreira"),
    );
  });

  test("cada coluna diz o que calcula e de que período", async ({ page }) => {
    const { analise } = await entrarNaAnalise(page);

    await expect(analise.coluna("Planejado")).toHaveText("Planejado · 4–10 out.");
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras.",
    );
    await expect(analise.coluna("Concluído")).toHaveText("Concluído · 4–10 out.");
    await expect(analise.coluna("Concluído")).toHaveAttribute(
      "title",
      "As tarefas concluídas da semana, inclusive as adiantadas.",
    );
    await expect(analise.coluna("Cumprimento")).toHaveText(
      "Cumprimento · 4–10 out.",
    );
    await expect(analise.coluna("Cumprimento")).toHaveAttribute(
      "title",
      "O concluído sobre o que conta: só as que já venceram e as futuras já concluídas.",
    );

    await analise.escolherPeriodo("Ano");
    await expect(analise.coluna("Planejado")).toHaveText("Planejado · 2026");
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas do ano, inclusive as futuras.",
    );
  });
});

test.describe("a tabela sem números", () => {
  test("um período sem tarefas diz que não há nenhuma, sem tabela", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page, "/analise/semana/2026/10/13");

    await expect(analise.vazio).toBeVisible();
    await expect(analise.tabela).toHaveCount(0);
    await expect(new Produtividade(page).indicador).toHaveText("—");
  });

  test("se a Análise não carrega, a tela diz isso, sem os números do período anterior", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    await analise.esperarValores("Total", ["114", "59", "66%"]);

    await page.route("**/analise?**", (rota) => rota.abort());
    await casca.cabecalho.proximo.click();

    await expect(analise.falha).toBeVisible();
    await expect(analise.tabela).toHaveCount(0);
  });
});

test.describe("Pontos e Horas", () => {
  test("em Horas, só as tarefas com horário entram, e o detalhe diz quantas de dia inteiro ficaram fora", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    await expect(analise.unidade("Pontos")).toHaveAttribute("aria-checked", "true");
    await analise.esperarValores("Carreira", ["100", "50", "62%"]);

    await analise.mostrar("Horas");

    await analise.esperarValores("Carreira", ["22 h 30", "11 h 30", "63%"]);
    await expect(analise.celula("Carreira", "Cumprimento")).toHaveAttribute(
      "title",
      "11 h 30 de 18 h",
    );
    // A de dia inteiro (10 pontos) fica fora das horas.
    await analise.esperarValores("Carreira (geral)", ["1 h", "1 h", "100%"]);
    await analise.esperarValores("Faculdade", ["7 h 30", "2 h 30", "50%"]);
    await analise.esperarValores("FAR", ["1 h", "0 min", "—"]);
    await analise.esperarValores("Saúde (geral)", ["0 min", "0 min", "—"]);
    await analise.esperarValores("Atividade física", ["45 min", "45 min", "100%"]);
    await analise.esperarValores("Total", ["25 h 45", "13 h 45", "67%"]);
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras. Só tarefas com horário (2 de dia inteiro fora).",
    );
    await expect(analise.coluna("Cumprimento")).toHaveAttribute(
      "title",
      "O concluído sobre o que conta: só as que já venceram e as futuras já concluídas. Só tarefas com horário (2 de dia inteiro fora).",
    );
    // O alternador fica fora da URL, e trocar de período não o desfaz.
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await analise.escolherPeriodo("Mês");
    await analise.esperarValores("Total", ["28 h 45", "13 h 45", "67%"]);
    await expect(analise.unidade("Horas")).toHaveAttribute("aria-checked", "true");

    await analise.mostrar("Pontos");
    await analise.esperarValores("Total", ["122", "59", "66%"]);
  });
});

test.describe("o período: Mês, Ano e Personalizado", () => {
  test("Mês, Ano e Personalizado mostram os números do período, cada um na URL dele, e o voltar e o avançar do navegador refazem o caminho", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    const { cabecalho } = casca;

    await analise.escolherPeriodo("Mês");
    await casca.esperarCaminho("/analise/mes/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("outubro de 2026");
    await expect(analise.seletorPeriodo).toHaveText("Mês");
    await analise.esperarValores("Carreira", ["108", "50", "62%"]);
    await analise.esperarValores("Total", ["122", "59", "66%"]);

    await analise.escolherPeriodo("Ano");
    await casca.esperarCaminho("/analise/ano/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("2026");
    await analise.esperarValores("Carreira", ["114", "56", "65%"]);
    await analise.esperarValores("Total", ["128", "65", "68%"]);
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "65 de 95 pontos",
    );

    // O Personalizado começa no período que estava na tela.
    await analise.escolherPeriodo("Personalizado");
    await casca.esperarCaminho("/analise/personalizado/2026-01-01/2026-12-31");
    await expect(cabecalho.titulo).toHaveText("1 de jan. – 31 de dez. de 2026");
    await expect(analise.de).toHaveValue("01/01/2026");
    await expect(analise.ate).toHaveValue("31/12/2026");

    await analise.de.fill("1/10/2026");
    await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-12-31");
    await analise.ate.fill("06/10/2026");
    await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-10-06");
    await expect(cabecalho.titulo).toHaveText("1 – 6 de out. de 2026");
    await analise.esperarValores("Carreira", ["80", "50", "62%"]);
    await analise.esperarValores("Total", ["87", "57", "65%"]);

    await page.goBack();
    await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-12-31");
    await expect(analise.de).toHaveValue("01/10/2026");
    await expect(analise.ate).toHaveValue("31/12/2026");
    await page.goBack();
    await page.goBack();
    await casca.esperarCaminho("/analise/ano/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("2026");
    await page.goBack();
    await casca.esperarCaminho("/analise/mes/2026/10/6");
    await page.goBack();
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await page.goForward();
    await casca.esperarCaminho("/analise/mes/2026/10/6");
    await analise.esperarValores("Total", ["122", "59", "66%"]);
  });
});

test.describe("o período: Hoje e ‹ ›", () => {
  test("Hoje e ‹ › andam pela semana, pelo mês e pelo ano, e o Personalizado não os tem", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    const { cabecalho } = casca;

    await expect(cabecalho.proximo).toHaveAccessibleName("Próxima semana");
    await cabecalho.proximo.click();
    await casca.esperarCaminho("/analise/semana/2026/10/13");
    await expect(cabecalho.titulo).toHaveText("11 – 17 de out. de 2026");
    await expect(analise.vazio).toBeVisible();
    await cabecalho.hoje.click();
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await cabecalho.anterior.click();
    await casca.esperarCaminho("/analise/semana/2026/9/29");
    await expect(cabecalho.titulo).toHaveText("27 de set. – 3 de out. de 2026");

    await casca.abrir("/analise/mes/2026/10/6");
    await expect(cabecalho.anterior).toHaveAccessibleName("Mês anterior");
    await cabecalho.anterior.click();
    await casca.esperarCaminho("/analise/mes/2026/9/6");
    await expect(cabecalho.titulo).toHaveText("setembro de 2026");
    await cabecalho.hoje.click();
    await casca.esperarCaminho("/analise/mes/2026/10/6");

    await casca.abrir("/analise/ano/2026/10/6");
    await expect(cabecalho.anterior).toHaveAccessibleName("Ano anterior");
    await cabecalho.anterior.click();
    await casca.esperarCaminho("/analise/ano/2025/10/6");
    await expect(cabecalho.titulo).toHaveText("2025");
    await expect(analise.vazio).toBeVisible();
    await expect(cabecalho.proximo).toHaveAccessibleName("Próximo ano");
    await cabecalho.proximo.click();
    await cabecalho.proximo.click();
    await casca.esperarCaminho("/analise/ano/2027/10/6");
    await cabecalho.hoje.click();
    await casca.esperarCaminho("/analise/ano/2026/10/6");

    await analise.escolherPeriodo("Personalizado");
    await expect(cabecalho.titulo).toHaveText("1 de jan. – 31 de dez. de 2026");
    await expect(cabecalho.hoje).toHaveCount(0);
    await expect(cabecalho.anterior).toHaveCount(0);
    await expect(cabecalho.proximo).toHaveCount(0);
    await expect(new Produtividade(page).indicador).toHaveText("68%");

    // Do Personalizado para a Semana: a semana do começo do período.
    await analise.escolherPeriodo("Semana");
    await casca.esperarCaminho("/analise/semana/2026/1/1");
    await expect(cabecalho.titulo).toHaveText("28 de dez. de 2025 – 3 de jan. de 2026");
  });
});

test.describe("a entrada pela gaveta", () => {
  test("do Dia, da Semana e do Mês, a Análise abre no período da agenda, e Agenda volta para onde estava", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page, "/dia/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await analise.esperarValores("Total", ["114", "59", "66%"]);
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/dia/2026/10/6");

    await casca.abrir("/semana/2026/10/20");
    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/20");
    await expect(cabecalho.titulo).toHaveText("18 – 24 de out. de 2026");
    await analise.esperarValores("Total", ["8", "0", "—"]);
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/20");

    await casca.abrir("/mes/2026/10/6");
    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/mes/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("outubro de 2026");
    await analise.esperarValores("Total", ["122", "59", "66%"]);
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/mes/2026/10/6");
  });
});

// A calculadora de período saiu do painel e virou o Personalizado da Análise
// (fase 30). Estes cenários vieram do `produtividade.spec.ts` e afirmam o
// mesmo, sobre a massa do usuário 1 (api/sql/teste/010, 020 e 030):
//   01/09 a 06/10 -> 20 de 42 (47%); semana 04 a 10/10 -> 18 de 23 (78%).
test.describe("o Personalizado, a calculadora que saiu do painel", () => {
  test("de 01/09 a 06/10 mostra os números do período", async ({ page }) => {
    const casca = await entrar(page, SEMANA_DE_HOJE);
    const analise = new PaginaAnalise(page);
    const produtividade = new Produtividade(page);
    await analise.escolherPeriodo("Personalizado");

    // Dia e mês com um dígito valem ("1/9/2026" é 01/09/2026).
    await analise.de.fill("1/9/2026");
    await analise.ate.fill("06/10/2026");

    await casca.esperarCaminho("/analise/personalizado/2026-09-01/2026-10-06");
    await expect(produtividade.indicador).toHaveText("47%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "20 de 42 pontos",
    );
    await expect(analise.celula("Total", "Cumprimento")).toHaveText("47%");
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "20 de 42 pontos",
    );
    await expect(analise.erro).toHaveCount(0);
  });

  test("escolher as datas pelo seletor de data", async ({ page }) => {
    const casca = await entrar(page, SEMANA_DE_HOJE);
    const analise = new PaginaAnalise(page);
    await analise.escolherPeriodo("Personalizado");

    await analise.abrirSeletor("De");
    await analise.seletor().getByRole("button", { name: "Mês anterior" }).click();
    await analise
      .seletor()
      .getByRole("button", { name: "terça-feira, 1 de setembro de 2026" })
      .click();
    await expect(analise.de).toHaveValue("01/09/2026");
    await expect(analise.seletor()).toHaveCount(0);

    await analise.abrirSeletor("Até");
    await analise
      .seletor()
      .getByRole("button", { name: TER_06, exact: true })
      .click();
    await expect(analise.ate).toHaveValue("06/10/2026");

    await casca.esperarCaminho("/analise/personalizado/2026-09-01/2026-10-06");
    await expect(new Produtividade(page).indicador).toHaveText("47%");
  });
});

test.describe("o Personalizado: o período que não vale não é consultado", () => {
  test("de depois de até mostra um erro e não consulta a API", async ({
    page,
  }) => {
    const casca = await entrar(page, SEMANA_DE_HOJE);
    const analise = new PaginaAnalise(page);
    await analise.escolherPeriodo("Personalizado");
    await analise.de.fill("06/10/2026");
    await casca.esperarCaminho("/analise/personalizado/2026-10-06/2026-10-10");
    // C (8, concluída), D (2), E (5, adiantada) e F (10, futura): 13 de 15.
    await analise.esperarValores("Total", ["25", "13", "86%"]);
    await expect(new Produtividade(page).indicador).toHaveText("86%");
    const chamadas = espiarConsultas(page);

    await analise.ate.fill("01/09/2026");

    await expect(analise.erro).toHaveText(
      "A data inicial deve ser anterior ou igual à final.",
    );
    await casca.esperarCaminho("/analise/personalizado/2026-10-06/2026-10-10");
    expect(chamadas).toEqual([]);
  });

  test("um período acima do máximo mostra um erro e não consulta a API; no limite, consulta", async ({
    page,
  }) => {
    const casca = await entrar(page, "/analise/personalizado/2026-10-04/2026-10-06");
    const analise = new PaginaAnalise(page);
    await expect(analise.de).toHaveValue("04/10/2026");
    // A (5, concluída), B (3), C (8, concluída) e D (2): 13 de 18.
    await analise.esperarValores("Total", ["18", "13", "72%"]);
    await expect(new Produtividade(page).indicador).toHaveText("72%");
    const chamadas = espiarConsultas(page);

    // De 27/09/2016 a 06/10/2026 são 3661 dias de diferença: um a mais.
    await analise.de.fill("27/09/2016");
    await expect(analise.erro).toHaveText(
      "O período pode ter no máximo 3660 dias.",
    );
    await casca.esperarCaminho("/analise/personalizado/2026-10-04/2026-10-06");
    expect(chamadas).toEqual([]);

    // De 28/09/2016 são exatamente 3660: a Análise é consultada.
    await analise.de.fill("28/09/2016");
    await expect(analise.erro).toHaveCount(0);
    await casca.esperarCaminho("/analise/personalizado/2016-09-28/2026-10-06");
    await expect(analise.tabela).toBeVisible();
    expect(
      chamadas.filter((url) => url.includes("/analise?de=2016-09-28")),
    ).toHaveLength(1);
  });
});

test.describe("o Personalizado: datas que não existem ou que a tela não exibe", () => {
  test("uma data inexistente mostra um erro", async ({ page }) => {
    const casca = await entrar(page, SEMANA_DE_HOJE);
    const analise = new PaginaAnalise(page);
    await analise.escolherPeriodo("Personalizado");

    await analise.de.fill("31/02/2026");

    await expect(analise.erro).toHaveText("Use datas no formato dd/mm/aaaa.");
    await casca.esperarCaminho("/analise/personalizado/2026-10-04/2026-10-10");
  });

  for (const extrema of ["15/01/0001", "15/12/9999"]) {
    test(`a data ${extrema} é fora do intervalo exibível: erro em texto e o seletor abre em hoje`, async ({
      page,
    }) => {
      const casca = await entrar(page, SEMANA_DE_HOJE);
      const analise = new PaginaAnalise(page);
      await analise.escolherPeriodo("Personalizado");

      await analise.de.fill(extrema);
      await expect(analise.erro).toHaveText(
        "Use datas entre 01/02/0001 e 30/11/9999.",
      );
      await casca.esperarCaminho("/analise/personalizado/2026-10-04/2026-10-10");

      await analise.abrirSeletor("De");
      await expect(
        analise.seletor().getByRole("heading", { name: "outubro de 2026" }),
      ).toBeVisible();
      await expect(new Produtividade(page).indicador).toHaveText("78%");
    });
  }
});
