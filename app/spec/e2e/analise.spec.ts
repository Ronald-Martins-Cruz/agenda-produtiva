import { expect, test, type Page } from "@playwright/test";

import { lerCor, lerTokenDaCategoria } from "./suporte/cor";
import type { Grafico } from "./suporte/Grafico";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { Produtividade } from "./suporte/Produtividade";
import { andarAte, fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa da Análise (api/sql/teste/050-analise.sql), num usuário só dela, e
// o agora = terça, 06/10/2026, 10:00. Nenhum cenário altera tarefas.
//
// O planejado soma tudo do período; o concluído e o que conta, só o que já
// terminou (design §4.1 e §4.4). Às 10:00 de terça, de terça só terminou a
// Caminhada (07:00 – 07:45, Atividade física, concluída): a Reunião de
// entrega (08:00 – 12:00, Trabalho), o Revisar português (14:00 – 16:00,
// Concursos, concluído) e a Aula de física (19:00 – 21:30, Faculdade) ainda
// não, nem o Exames (quarta, sem hora, concluído adiantado).
//
// Semana de 04 a 10/10 (o exemplo do escopo v2 §2), em pontos:
//   Carreira 100, 40 de 50 (80%): (geral) 20, 10 de 20, 50%; Concursos 30,
//     10 de 10, 100%; Faculdade 30, 10 de 10, 100%; Trabalho (arquivada)
//     20, 10 de 10, 100%
//   FAR (arquivada) 5, 0, "—": Aparência 5, 0, "—"
//   Saúde 9, 7 de 7, 100%: (geral) 2, 0, "—"; Atividade física 3, 3;
//     Sono 4, 4
//   Total 114, 47 de 57 (82%), o painel da mesma semana
// Em horas (2 sem duração fora, de dia inteiro: Atualizar o currículo e Exames):
//   Carreira 22 h 30, 9 h 30 de 9 h 30 (100%); (geral) 1 h, 1 h, 100%;
//   Faculdade 7 h 30, 2 h 30, 100%; FAR 1 h, 0 min, "—"; Saúde (geral)
//   0 min, 0 min, "—"; Atividade física 45 min; Total 25 h 45, 11 h 45 de
//   11 h 45 (100%)
// Outubro: 122 planejados (Carreira 108), 47 de 57. 2026: 128, 53 de 63
// (84%), Carreira 114, 46 de 56 (82%). De 01 a 06/10: Carreira 80, 40, 80%;
// Total 87, 47, 82%. De 11 a 17/10 e em 2025: nada.
const USUARIO_ANALISE = {
  email: "usuario.analise@example.com",
  senha: "senha-correta",
} as const;

const SEMANA_DE_HOJE = "/analise/semana/2026/10/6";
const TER_06 = "terça-feira, 6 de outubro de 2026";
/** Terça, 16:00: terminaram a Reunião de entrega (12:00) e o Revisar português. */
const TERCA_16H = new Date("2026-10-06T16:00:00-03:00");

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
    await analise.esperarValores("Carreira", ["100", "50", "40", "80%"]);
    await expect(analise.celula("Carreira", "Cumprimento")).toHaveAttribute(
      "title",
      "40 de 50 pontos",
    );
    await analise.esperarValores("Carreira (geral)", ["20", "20", "10", "50%"]);
    await analise.esperarValores("Concursos", ["30", "10", "10", "100%"]);
    await analise.esperarValores("Faculdade", ["30", "10", "10", "100%"]);
    await analise.esperarValores("Trabalho", ["20", "10", "10", "100%"]);
    await analise.esperarValores("FAR", ["5", "0", "0", "—"]);
    await analise.esperarValores("Aparência", ["5", "0", "0", "—"]);
    await analise.esperarValores("Saúde", ["9", "7", "7", "100%"]);
    // O Exames, concluído adiantado, só conta quando a quarta acaba.
    await analise.esperarValores("Saúde (geral)", ["2", "0", "0", "—"]);
    await analise.esperarValores("Atividade física", ["3", "3", "3", "100%"]);
    await analise.esperarValores("Sono", ["4", "4", "4", "100%"]);
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "47 de 57 pontos",
    );
    await expect(produtividade.indicador).toHaveText("82%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "47 de 57 pontos",
    );

    // A mesma semana na Agenda (sem agenda antes, "Agenda" vai à de hoje).
    await casca.gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(produtividade.pontosDoPainel).toHaveText("47 de 57 pontos");
    await expect(produtividade.percentualDoPainel).toHaveText("82%");
  });
  test("num período que já acabou (mês, semana ou personalizado no passado), a tabela mostra só Planejado, Concluído e Cumprimento, sem Até agora", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page, "/analise/mes/2026/3/10");

    await expect(casca.cabecalho.titulo).toHaveText("março de 2026");
    await expect(analise.coluna("Planejado")).toHaveText("Planejado · mar. 2026");
    await expect(analise.coluna("Até agora")).toHaveCount(0);
    await expect(analise.coluna("Concluído")).toHaveText("Concluído · mar. 2026");
    await expect(analise.coluna("Cumprimento")).toHaveText("Cumprimento · mar. 2026");
    await analise.esperarValores("Carreira", ["6", "6", "100%"]);
    await analise.esperarValores("Total", ["6", "6", "100%"]);

    // Semana passada com dados: 8 a 14/03/2026.
    await casca.abrir("/analise/semana/2026/3/10");
    await expect(analise.coluna("Até agora")).toHaveCount(0);
    await analise.esperarValores("Total", ["6", "6", "100%"]);

    // Personalizado encerrado (04 a 05/10, antes de hoje 06/10): tudo já terminou.
    await casca.abrir("/analise/personalizado/2026-10-04/2026-10-05");
    await expect(analise.coluna("Até agora")).toHaveCount(0);
    await analise.esperarValores("Carreira", ["50", "40", "80%"]);
    await analise.esperarValores("Saúde", ["4", "4", "100%"]);
    await analise.esperarValores("Total", ["54", "44", "81%"]);
  });
});

test.describe("a tabela: a cor, o recuo e o que cada coluna diz", () => {
  test("cada categoria tem a cor dela, e as subcategorias ficam recuadas embaixo, sem cor", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const categorias = new PaginaCategorias(page);
    await analise.esperarValores("Carreira", ["100", "50", "40", "80%"]);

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
    await expect(analise.coluna("Até agora")).toHaveText("Até agora · 4–10 out.");
    await expect(analise.coluna("Até agora")).toHaveAttribute(
      "title",
      "As tarefas da semana que já terminaram, em qualquer estado.",
    );
    await expect(analise.coluna("Concluído")).toHaveText("Concluído · 4–10 out.");
    await expect(analise.coluna("Concluído")).toHaveAttribute(
      "title",
      "As tarefas concluídas da semana que já terminaram.",
    );
    await expect(analise.coluna("Cumprimento")).toHaveText(
      "Cumprimento · 4–10 out.",
    );
    await expect(analise.coluna("Cumprimento")).toHaveAttribute(
      "title",
      "O concluído sobre o que conta: só as tarefas que já terminaram, em qualquer estado.",
    );

    await analise.escolherPeriodo("Ano");
    await expect(analise.coluna("Planejado")).toHaveText("Planejado · 2026");
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas do ano, inclusive as futuras.",
    );
    await expect(analise.coluna("Até agora")).toHaveText("Até agora · 2026");
    await expect(analise.coluna("Até agora")).toHaveAttribute(
      "title",
      "As tarefas do ano que já terminaram, em qualquer estado.",
    );
  });
});

test.describe("o que termina com a tela aberta", () => {
  test("a tabela, as barras e o indicador contam a tarefa quando ela termina, sem recarregar a página", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const produtividade = new Produtividade(page);
    await analise.esperarValores("Concursos", ["30", "10", "10", "100%"]);
    await analise.esperarValores("Trabalho", ["20", "10", "10", "100%"]);
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);
    await expect(produtividade.indicador).toHaveText("82%");
    await analise.barras.esperarMarcas("button", [
      "Carreira, dom 4: 20 pontos",
      "Carreira, seg 5: 20 pontos",
      "Saúde, dom 4: 4 pontos",
      "Saúde, ter 6: 3 pontos",
    ]);

    // Às 16:00, a Reunião de entrega (Trabalho, 08:00 – 12:00, pendente) e o
    // Revisar português (Concursos, 14:00 – 16:00, concluído) já terminaram:
    // Carreira 50 de 70, e o Total 57 de 77 (74,03%).
    await andarAte(page, TERCA_16H);

    await analise.esperarValores("Concursos", ["30", "20", "20", "100%"]);
    await analise.esperarValores("Trabalho", ["20", "20", "10", "50%"]);
    await analise.esperarValores("Carreira", ["100", "70", "50", "71%"]);
    await analise.esperarValores("Total", ["114", "77", "57", "74%"]);
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "57 de 77 pontos",
    );
    await expect(produtividade.indicador).toHaveText("74%");
    await analise.barras.esperarMarcas("button", [
      "Carreira, dom 4: 20 pontos",
      "Carreira, seg 5: 20 pontos",
      "Carreira, ter 6: 10 pontos",
      "Saúde, dom 4: 4 pontos",
      "Saúde, ter 6: 3 pontos",
    ]);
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
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);

    await page.route("**/analise?**", (rota) => rota.abort());
    await casca.cabecalho.proximo.click();

    await expect(analise.falha).toBeVisible();
    await expect(analise.tabela).toHaveCount(0);
  });
});

test.describe("Pontos e Horas", () => {
  test("em Horas, só as tarefas com duração entram, e o detalhe diz quantas sem duração ficaram fora", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);
    await expect(analise.unidade("Pontos")).toHaveAttribute("aria-checked", "true");
    await analise.esperarValores("Carreira", ["100", "50", "40", "80%"]);

    await analise.mostrar("Horas");

    // Das que já terminaram, as com duração estão todas concluídas: a única
    // pendente que conta, Atualizar o currículo, é de dia inteiro.
    await analise.esperarValores("Carreira", ["22 h 30", "9 h 30", "9 h 30", "100%"]);
    await expect(analise.celula("Carreira", "Cumprimento")).toHaveAttribute(
      "title",
      "9 h 30 de 9 h 30",
    );
    // A de dia inteiro (10 pontos) fica fora das horas.
    await analise.esperarValores("Carreira (geral)", ["1 h", "1 h", "1 h", "100%"]);
    await analise.esperarValores("Faculdade", ["7 h 30", "2 h 30", "2 h 30", "100%"]);
    await analise.esperarValores("FAR", ["1 h", "0 min", "0 min", "—"]);
    await analise.esperarValores("Saúde (geral)", ["0 min", "0 min", "0 min", "—"]);
    await analise.esperarValores("Atividade física", ["45 min", "45 min", "45 min", "100%"]);
    await analise.esperarValores("Total", ["25 h 45", "11 h 45", "11 h 45", "100%"]);
    await expect(analise.coluna("Planejado")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras. Só tarefas com duração (2 sem duração fora).",
    );
    await expect(analise.coluna("Até agora")).toHaveAttribute(
      "title",
      "As tarefas da semana que já terminaram, em qualquer estado. Só tarefas com duração (2 sem duração fora).",
    );
    await expect(analise.coluna("Cumprimento")).toHaveAttribute(
      "title",
      "O concluído sobre o que conta: só as tarefas que já terminaram, em qualquer estado. Só tarefas com duração (2 sem duração fora).",
    );
    // O alternador fica fora da URL, e trocar de período não o desfaz.
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await analise.escolherPeriodo("Mês");
    await analise.esperarValores("Total", ["28 h 45", "11 h 45", "11 h 45", "100%"]);
    await expect(analise.unidade("Horas")).toHaveAttribute("aria-checked", "true");

    await analise.mostrar("Pontos");
    await analise.esperarValores("Total", ["122", "57", "47", "82%"]);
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
    await analise.esperarValores("Carreira", ["108", "50", "40", "80%"]);
    await analise.esperarValores("Total", ["122", "57", "47", "82%"]);

    await analise.escolherPeriodo("Ano");
    await casca.esperarCaminho("/analise/ano/2026/10/6");
    await expect(cabecalho.titulo).toHaveText("2026");
    await analise.esperarValores("Carreira", ["114", "56", "46", "82%"]);
    await analise.esperarValores("Total", ["128", "63", "53", "84%"]);
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "53 de 63 pontos",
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
    await analise.esperarValores("Carreira", ["80", "50", "40", "80%"]);
    await analise.esperarValores("Total", ["87", "57", "47", "82%"]);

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
    await analise.esperarValores("Total", ["122", "57", "47", "82%"]);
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
    await expect(new Produtividade(page).indicador).toHaveText("84%");

    // Do Personalizado para a Semana: a semana do começo do período.
    await analise.escolherPeriodo("Semana");
    await casca.esperarCaminho("/analise/semana/2026/1/1");
    await expect(cabecalho.titulo).toHaveText("28 de dez. de 2025 – 3 de jan. de 2026");
  });
});

test.describe("a entrada pela gaveta", () => {
  test("do Dia e da Semana, a Análise abre na semana da agenda, e Agenda volta para onde estava", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page, "/dia/2026/10/6");
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Análise").click();
    await casca.esperarCaminho(SEMANA_DE_HOJE);
    await expect(cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
    await analise.esperarValores("Total", ["114", "57", "47", "82%"]);
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/dia/2026/10/6");

    await casca.abrir("/semana/2026/10/20");
    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/10/20");
    await expect(cabecalho.titulo).toHaveText("18 – 24 de out. de 2026");
    await analise.esperarValores("Total", ["8", "0", "0", "—"]);
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/20");
  });
});

// A calculadora de período saiu do painel e virou o Personalizado da Análise
// (fase 30). Estes cenários vieram do `produtividade.spec.ts` e afirmam o
// mesmo, sobre a massa do usuário 1 (api/sql/teste/010, 020 e 030), às 10:00
// de terça, contando só o que já terminou:
//   01/09 a 06/10 -> 12 de 32 (37%): a C (8, concluída, sem hora) e a D (2,
//     14:00 – 14:30), de terça, ainda não terminaram;
//   semana 04 a 10/10 -> 5 de 8 (62%).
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
    await expect(produtividade.indicador).toHaveText("37%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "12 de 32 pontos",
    );
    await expect(analise.celula("Total", "Cumprimento")).toHaveText("37%");
    await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
      "title",
      "12 de 32 pontos",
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
    await expect(new Produtividade(page).indicador).toHaveText("37%");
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
    // C (8, concluída, sem hora), D (2, 14:00 – 14:30), E (5, adiantada) e
    // F (10, futura): nenhuma terminou às 10:00 de terça, e nada conta.
    await analise.esperarValores("Total", ["25", "0", "0", "—"]);
    await expect(new Produtividade(page).indicador).toHaveText("—");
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
    // A (5, concluída) e B (3) já terminaram; C (8, concluída, sem hora) e
    // D (2, 14:00 – 14:30), de terça, ainda não: 5 de 8.
    await analise.esperarValores("Total", ["18", "8", "5", "62%"]);
    await expect(new Produtividade(page).indicador).toHaveText("62%");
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
      await expect(new Produtividade(page).indicador).toHaveText("62%");
    });
  }
});

// Os gráficos (fase 31), sobre a mesma massa. A parte de cada fatia é o
// valor dela sobre o total da pizza, arredondada ao inteiro mais próximo:
// Planejado 114 (Carreira 100 = 88%, FAR 5 = 4%, Saúde 9 = 8%); Concluído
// 47, só o que já terminou (Carreira 40 = 85%, Saúde 7 = 15%). Em horas,
// Planejado 25 h 45 (Carreira 22 h 30 = 87%, FAR 1 h = 4%, Saúde 2 h 15 =
// 9%) e Concluído 11 h 45 (Carreira 9 h 30 = 81%, Saúde 2 h 15 = 19%).
// O concluído por dia da semana, também só o que já terminou: dom 4
// Carreira 20 (3 h) e Saúde 4 (1 h 30); seg 5 Carreira 20 (6 h 30); ter 6
// Saúde 3 (45 min; o Revisar português, concluído, só termina às 16:00); de
// qua 7 a sáb 10, nada (o Exames, concluído adiantado, só quando a quarta
// acaba).
const PLANEJADO_DA_SEMANA = [
  "Carreira: 100 pontos, 88%",
  "FAR: 5 pontos, 4%",
  "Saúde: 9 pontos, 8%",
] as const;
const CONCLUIDO_DA_SEMANA = [
  "Carreira: 40 pontos, 85%",
  "Saúde: 7 pontos, 15%",
] as const;
const DIAS_DA_SEMANA = /^(dom|seg|ter|qua|qui|sex|sáb) \d+$/;

test.describe("as pizzas", () => {
  test("o planejado e o concluído, lado a lado, mostram cada categoria com o valor e a parte da pizza, na cor dela, e a legenda", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const planejado = analise.pizza("Planejado");
    const concluido = analise.pizza("Concluído");

    await planejado.esperarMarcas("button", PLANEJADO_DA_SEMANA);
    // FAR não concluiu nada: a fatia de zero não aparece.
    await concluido.esperarMarcas("button", CONCLUIDO_DA_SEMANA);
    await expect(planejado.texto("Planejado · 4–10 out.")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras.",
    );
    await expect(concluido.texto("Concluído · 4–10 out.")).toHaveAttribute(
      "title",
      "As tarefas concluídas da semana que já terminaram.",
    );
    await expect(planejado.itensDaLegenda()).toHaveText([
      "Carreira100",
      "FAR5",
      "Saúde9",
    ]);
    await expect(concluido.itensDaLegenda()).toHaveText(["Carreira40", "Saúde7"]);

    // Lado a lado: o concluído à direita do planejado, na mesma altura.
    const caixaDoPlanejado = await planejado.figura.boundingBox();
    const caixaDoConcluido = await concluido.figura.boundingBox();
    expect(caixaDoConcluido?.x).toBeGreaterThan(
      (caixaDoPlanejado?.x ?? 0) + (caixaDoPlanejado?.width ?? 0) - 1,
    );
    expect(caixaDoConcluido?.y).toBe(caixaDoPlanejado?.y);

    // A cor de cada fatia é a da categoria, e o vão entre elas é o fundo do painel.
    const fundoDoPainel = await lerCor(page, "var(--background)");
    for (const [nome, cor] of [
      ["Carreira: 100 pontos, 88%", "azul"],
      ["FAR: 5 pontos, 4%", "rosa"],
      ["Saúde: 9 pontos, 8%", "verde"],
    ] as const) {
      expect(await planejado.cores(planejado.marca(nome))).toEqual({
        preenchimento: (await lerTokenDaCategoria(page, cor)).fundo,
        contorno: fundoDoPainel,
      });
    }
  });

  test("em Horas, as pizzas mostram as durações, e a parte é a das horas", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);

    await analise.mostrar("Horas");

    await analise
      .pizza("Planejado")
      .esperarMarcas("button", [
        "Carreira: 22 h 30, 87%",
        "FAR: 1 h, 4%",
        "Saúde: 2 h 15, 9%",
      ]);
    await analise
      .pizza("Concluído")
      .esperarMarcas("button", ["Carreira: 9 h 30, 81%", "Saúde: 2 h 15, 19%"]);
    await expect(analise.pizza("Planejado").itensDaLegenda()).toHaveText([
      "Carreira22 h 30",
      "FAR1 h",
      "Saúde2 h 15",
    ]);
  });

});

test.describe("as pizzas: sem nada e o tooltip", () => {
  test("uma pizza sem nada concluído diz isso em texto, sem fatia, e as barras também", async ({
    page,
  }) => {
    // De 18 a 24/10, só a Prova (Concursos, 8, futura).
    const { analise } = await entrarNaAnalise(page, "/analise/semana/2026/10/20");

    await analise
      .pizza("Planejado")
      .esperarMarcas("button", ["Carreira: 8 pontos, 100%"]);
    const concluido = analise.pizza("Concluído");
    await expect(concluido.texto("Nada concluído neste período.")).toBeVisible();
    await expect(concluido.marcas).toHaveCount(0);
    await expect(analise.barras.texto("Nada concluído neste período.")).toBeVisible();
    await expect(analise.barras.marcas).toHaveCount(0);
  });

  test("um período sem tarefas não tem gráficos, só o aviso", async ({ page }) => {
    const { analise } = await entrarNaAnalise(page, "/analise/semana/2026/10/13");

    await expect(analise.vazio).toBeVisible();
    await expect(page.getByRole("main").getByRole("figure")).toHaveCount(0);
  });

  test("passar o mouse numa fatia mostra o tooltip com o mesmo texto do nome dela", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const concluido = analise.pizza("Concluído");
    await concluido.esperarMarcas("button", CONCLUIDO_DA_SEMANA);
    await expect(concluido.texto("Saúde: 7 pontos, 15%")).toHaveCount(0);

    await concluido.marca("Saúde: 7 pontos, 15%").hover();

    await expect(concluido.texto("Saúde: 7 pontos, 15%")).toBeVisible();
  });
});

test.describe("as barras: a Semana", () => {
  test("na Semana, uma coluna por dia, empilhada por categoria, com a cor dela; em Horas, as marcas do eixo caem em horas cheias", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    const { barras } = analise;

    await expect(barras.texto("Concluído por dia · 4–10 out.")).toBeVisible();
    await expect(barras.rotulosDasColunas(DIAS_DA_SEMANA)).toHaveText([
      "dom 4",
      "seg 5",
      "ter 6",
      "qua 7",
      "qui 8",
      "sex 9",
      "sáb 10",
    ]);
    await barras.esperarMarcas("button", [
      "Carreira, dom 4: 20 pontos",
      "Carreira, seg 5: 20 pontos",
      "Saúde, dom 4: 4 pontos",
      "Saúde, ter 6: 3 pontos",
    ]);
    await expect(barras.itensDaLegenda()).toHaveText(["Carreira", "Saúde"]);
    const fundoDoPainel = await lerCor(page, "var(--background)");
    expect(await barras.cores(barras.marca("Saúde, dom 4: 4 pontos"))).toEqual({
      preenchimento: (await lerTokenDaCategoria(page, "verde")).fundo,
      contorno: fundoDoPainel,
    });

    // Passar o mouse num segmento mostra o mesmo texto.
    await barras.marca("Carreira, seg 5: 20 pontos").hover();
    await expect(barras.texto("Carreira, seg 5: 20 pontos")).toBeVisible();

    await analise.mostrar("Horas");

    await barras.esperarMarcas("button", [
      "Carreira, dom 4: 3 h",
      "Carreira, seg 5: 6 h 30",
      "Saúde, dom 4: 1 h 30",
      "Saúde, ter 6: 45 min",
    ]);
    await expect(barras.rotulosDasColunas(/^\d+ h$/)).toHaveText([
      "0 h",
      "2 h",
      "4 h",
      "6 h",
      "8 h",
    ]);
  });

});

test.describe("as barras: o Mês e o Ano", () => {
  test("no Mês, uma coluna por semana, cortada nas bordas, e no Ano, uma por mês", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page, "/analise/mes/2026/10/6");
    const { barras } = analise;

    await expect(barras.texto("Concluído por semana · out. 2026")).toBeVisible();
    await expect(barras.rotulosDasColunas(/^\d+–\d+ out\.$/)).toHaveText([
      "1–3 out.",
      "4–10 out.",
      "11–17 out.",
      "18–24 out.",
      "25–31 out.",
    ]);
    await barras.esperarMarcas("button", [
      "Carreira, 4–10 out.: 40 pontos",
      "Saúde, 4–10 out.: 7 pontos",
    ]);

    await analise.escolherPeriodo("Ano");

    await expect(barras.texto("Concluído por mês · 2026")).toBeVisible();
    await expect(barras.rotulosDasColunas(/^[a-zç]{3}\.$/)).toHaveText([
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
    ]);
    await barras.esperarMarcas("button", [
      "Carreira, mar.: 6 pontos",
      "Carreira, out.: 40 pontos",
      "Saúde, out.: 7 pontos",
    ]);
  });

  test("num Personalizado que passa por mais de um ano, a coluna do mês leva o ano", async ({
    page,
  }) => {
    // De 01/10/2025 a 31/03/2026 (182 dias): por mês; só a Matrícula, em março.
    const { analise } = await entrarNaAnalise(
      page,
      "/analise/personalizado/2025-10-01/2026-03-31",
    );
    const { barras } = analise;

    await expect(barras.texto("Concluído por mês · 1 out. 2025–31 mar. 2026")).toBeVisible();
    await expect(barras.rotulosDasColunas(/^[a-zç]{3}\. \d{4}$/)).toHaveText([
      "out. 2025",
      "nov. 2025",
      "dez. 2025",
      "jan. 2026",
      "fev. 2026",
      "mar. 2026",
    ]);
    await barras.esperarMarcas("button", ["Carreira, mar. 2026: 6 pontos"]);
  });
});

// O detalhe de Carreira na semana: (geral) 20, Concursos 30, Faculdade 30 e
// Trabalho 20 planejados (de 100); 10 concluídos em cada um (de 40, só o que
// já terminou). O de Saúde: (geral) 2, Atividade física 3 e Sono 4
// planejados (de 9); concluídos, Atividade física 3 e Sono 4 (de 7: o
// Exames, da geral, ainda não terminou).
const PLANEJADO_DE_SAUDE = [
  "Saúde (geral): 2 pontos, 22%",
  "Atividade física: 3 pontos, 33%",
  "Sono: 4 pontos, 44%",
] as const;
const CONCLUIDO_DE_SAUDE = [
  "Atividade física: 3 pontos, 43%",
  "Sono: 4 pontos, 57%",
] as const;
const PLANEJADO_DE_CARREIRA = [
  "Carreira (geral): 20 pontos, 20%",
  "Concursos: 30 pontos, 30%",
  "Faculdade: 30 pontos, 30%",
  "Trabalho: 20 pontos, 20%",
] as const;

test.describe("o detalhe de uma categoria: pela fatia", () => {
  test("clicar numa fatia troca as pizzas e as barras para as subcategorias, a tabela marca a categoria, e Todas as categorias volta", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);
    await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
    await expect(analise.todasAsCategorias).toHaveCount(0);

    await analise.pizza("Planejado").marca("Saúde: 9 pontos, 8%").click();

    await analise.pizza("Planejado").esperarMarcas("img", PLANEJADO_DE_SAUDE);
    await analise.pizza("Concluído").esperarMarcas("img", CONCLUIDO_DE_SAUDE);
    await analise.barras.esperarMarcas("img", [
      "Atividade física, ter 6: 3 pontos",
      "Sono, dom 4: 4 pontos",
    ]);
    await expect(analise.barras.itensDaLegenda()).toHaveText([
      "Atividade física",
      "Sono",
    ]);
    await expect(analise.linha("Saúde")).toHaveAttribute("aria-current", "true");
    await expect(analise.linha("Carreira")).not.toHaveAttribute("aria-current");
    // A tabela continua com os dois níveis.
    await expect(analise.nomesDasLinhas()).toHaveCount(12);

    await analise.todasAsCategorias.click();

    await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
    await analise.pizza("Concluído").esperarMarcas("button", CONCLUIDO_DA_SEMANA);
    await expect(analise.linha("Saúde")).not.toHaveAttribute("aria-current");
    await expect(analise.todasAsCategorias).toHaveCount(0);
  });

});

test.describe("o detalhe de uma categoria: pelo segmento e pela tabela", () => {
  test("clicar num segmento das barras abre o detalhe da categoria dele", async ({
    page,
  }) => {
    const { analise } = await entrarNaAnalise(page);

    await analise.barras.marca("Carreira, seg 5: 20 pontos").click();

    await analise.pizza("Planejado").esperarMarcas("img", PLANEJADO_DE_CARREIRA);
    await analise
      .pizza("Concluído")
      .esperarMarcas("img", [
        "Carreira (geral): 10 pontos, 25%",
        "Concursos: 10 pontos, 25%",
        "Faculdade: 10 pontos, 25%",
        "Trabalho: 10 pontos, 25%",
      ]);
    await analise.barras.esperarMarcas("img", [
      "Carreira (geral), dom 4: 10 pontos",
      "Concursos, dom 4: 10 pontos",
      "Faculdade, seg 5: 10 pontos",
      "Trabalho, seg 5: 10 pontos",
    ]);
    await expect(analise.linha("Carreira")).toHaveAttribute("aria-current", "true");
  });

  test("clicar na linha da categoria abre o detalhe; trocar o período o mantém se a categoria está no período novo, e senão volta para todas", async ({
    page,
  }) => {
    const { casca, analise } = await entrarNaAnalise(page);

    await analise.linha("Carreira").click();
    await analise.pizza("Planejado").esperarMarcas("img", PLANEJADO_DE_CARREIRA);

    // Outubro tem Carreira: o detalhe fica, agora com a Prova em Concursos.
    await analise.escolherPeriodo("Mês");
    await analise
      .pizza("Planejado")
      .esperarMarcas("img", [
        "Carreira (geral): 20 pontos, 19%",
        "Concursos: 38 pontos, 35%",
        "Faculdade: 30 pontos, 28%",
        "Trabalho: 20 pontos, 19%",
      ]);
    // O alternador não fecha o detalhe.
    await analise.mostrar("Horas");
    await analise
      .pizza("Concluído")
      .esperarMarcas("img", [
        "Carreira (geral): 1 h, 11%",
        "Concursos: 2 h, 21%",
        "Faculdade: 2 h 30, 26%",
        "Trabalho: 4 h, 42%",
      ]);
    await analise.mostrar("Pontos");

    // Novembro não tem nada: volta para todas, e voltar a outubro não reabre.
    await casca.cabecalho.proximo.click();
    await expect(analise.vazio).toBeVisible();
    await casca.cabecalho.anterior.click();
    await analise
      .pizza("Planejado")
      .esperarMarcas("button", [
        "Carreira: 108 pontos, 89%",
        "FAR: 5 pontos, 4%",
        "Saúde: 9 pontos, 7%",
      ]);
    await expect(analise.todasAsCategorias).toHaveCount(0);
    await expect(analise.linha("Carreira")).not.toHaveAttribute("aria-current");
  });
});

/** Os preenchimentos computados das fatias de uma pizza, pelo nome. */
async function preenchimentos(
  pizza: Grafico,
  nomes: readonly string[],
): Promise<string[]> {
  return Promise.all(
    nomes.map(async (nome) => (await pizza.cores(pizza.marca(nome))).preenchimento),
  );
}

for (const tema of ["light", "dark"] as const) {
  test.describe(`os tons das subcategorias, com o sistema em ${tema}`, () => {
    test.use({ colorScheme: tema });

    test("a geral tem a cor da categoria e cada subcategoria um tom dela, diferente dos outros, que acompanha a subcategoria quando o período e a unidade mudam", async ({
      page,
    }) => {
      const { analise } = await entrarNaAnalise(page);
      await analise.linha("Carreira").click();
      const planejado = analise.pizza("Planejado");
      await planejado.esperarMarcas("img", PLANEJADO_DE_CARREIRA);

      const [geral, concursos, faculdade, trabalho] = await preenchimentos(
        planejado,
        PLANEJADO_DE_CARREIRA,
      );
      expect(geral).toBe((await lerTokenDaCategoria(page, "azul")).fundo);
      expect(new Set([geral, concursos, faculdade, trabalho]).size).toBe(4);
      // As barras usam os mesmos tons.
      const segmento = analise.barras.marca("Faculdade, seg 5: 10 pontos");
      expect((await analise.barras.cores(segmento)).preenchimento).toBe(faculdade);

      await analise.mostrar("Horas");
      expect(await preenchimentos(planejado, ["Faculdade: 7 h 30, 33%"])).toEqual([
        faculdade,
      ]);
      await analise.mostrar("Pontos");

      // De janeiro a março, Carreira só tem a Matrícula, em Faculdade: ela é a
      // única subcategoria na pizza, e o tom continua o dela.
      await analise.escolherPeriodo("Ano");
      await analise.escolherPeriodo("Personalizado");
      await analise.ate.fill("31/03/2026");
      await planejado.esperarMarcas("img", ["Faculdade: 6 pontos, 100%"]);
      expect(await preenchimentos(planejado, ["Faculdade: 6 pontos, 100%"])).toEqual([
        faculdade,
      ]);
    });
  });
}
