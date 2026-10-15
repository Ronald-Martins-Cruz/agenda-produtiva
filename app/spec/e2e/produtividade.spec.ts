import { expect, test } from "@playwright/test";

import { GradeMensal } from "./suporte/GradeMensal";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010, 020 e 030) e "hoje" = terça, 06/10/2026, 10:00.
// Os números vêm da API (conferidos contra ela):
//   semana 04 a 10/10 -> 18 de 23 (78%); dias 04 = 100%, 05 = 0%, 06 = 80%;
//   outubro (1 a 31)  -> 34 de 51 (66%); 30/09 = 0%; 01/10 = 100%;
//   11 a 17/10       -> nada que conta (só pendentes futuras);
//   18 a 24/10        -> 9 de 9 (concluídas adiantadas), sem dia até hoje.
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const DOM_27_SET = "domingo, 27 de setembro de 2026";
const QUA_30_SET = "quarta-feira, 30 de setembro de 2026";
const QUI_01 = "quinta-feira, 1 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const DOM_18 = "domingo, 18 de outubro de 2026";
const SEG_19 = "segunda-feira, 19 de outubro de 2026";
const TER_20 = "terça-feira, 20 de outubro de 2026";
const QUA_21 = "quarta-feira, 21 de outubro de 2026";
const QUI_22 = "quinta-feira, 22 de outubro de 2026";
const SEX_23 = "sexta-feira, 23 de outubro de 2026";
const SAB_24 = "sábado, 24 de outubro de 2026";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test.describe("período exibido", () => {
  test("a semana de hoje mostra 78% no cabeçalho e 18 de 23 pontos no painel", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    await expect(produtividade.indicador).toHaveText("78%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "18 de 23 pontos",
    );
    await expect(produtividade.percentualDoPainel).toHaveText("78%");
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");
    await expect(produtividade.barra).toHaveAttribute("aria-valuenow", "78");
  });

  test("o indicador fica ao lado do título do período, não junto do seletor de visão", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");

    const titulo = await casca.cabecalho.titulo.boundingBox();
    const indicador = await produtividade.indicador.boundingBox();
    const seletor = await casca.cabecalho.seletorVisao.boundingBox();
    if (titulo === null || indicador === null || seletor === null) {
      throw new Error("elemento do cabeçalho sem caixa");
    }
    const folgaDoTitulo = indicador.x - (titulo.x + titulo.width);
    const folgaDoSeletor = seletor.x - (indicador.x + indicador.width);
    expect(folgaDoTitulo).toBeGreaterThanOrEqual(0);
    expect(folgaDoTitulo).toBeLessThan(folgaDoSeletor);
  });

  test("o dia de hoje mostra o percentual do dia no cabeçalho e no painel, e a coluna, a carga planejada", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/10/6");
    const produtividade = new Produtividade(page);

    await expect(produtividade.indicador).toHaveText("80%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "8 de 10 pontos",
    );
    await expect(produtividade.pontosDoPainel).toHaveText("8 de 10 pontos");
    // No cabeçalho da coluna, hoje mostra a carga, não o % (fase 36).
    const coluna = casca.areaPrincipal.coluna(TER_06);
    await expect(produtividade.planejadoDoDia(coluna)).toHaveAccessibleName(
      "Planejado do dia: 10 pts · 30 min",
    );
    await expect(produtividade.doDia(coluna)).toHaveCount(0);
  });

  test("outubro mostra o percentual do mês sem os dias dos meses vizinhos", async ({
    page,
  }) => {
    await entrar(page, "/mes/2026/10/6");
    const produtividade = new Produtividade(page);

    // 30/09 (0 de 5) não entra: a conta do mês é 34 de 51, não 34 de 56.
    await expect(produtividade.indicador).toHaveText("66%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "34 de 51 pontos",
    );
    await expect(produtividade.pontosDoPainel).toHaveText("34 de 51 pontos");
  });

});

test.describe("período sem número", () => {
  test("uma semana futura sem nada que conte mostra o traço", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/13");
    const produtividade = new Produtividade(page);

    await expect(produtividade.indicador).toHaveText("—");
    await expect(produtividade.percentualDoPainel).toHaveText("—");
    await expect(produtividade.pontosDoPainel).toHaveCount(0);
    // Sem número, a barra não anuncia valor nenhum (indeterminada).
    await expect(produtividade.barra).not.toHaveAttribute(
      "aria-valuenow",
      /.*/,
    );
  });

  test("ao navegar, o número de outro período não fica na tela quando a carga falha", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");

    await page.route("**/produtividade?**", (rota) => rota.abort());
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Próxima semana" })
      .click();

    await expect(produtividade.indicador).toHaveText("—");
    await expect(produtividade.percentualDoPainel).toHaveText("—");
  });

  test("enquanto a produtividade do período novo não chega, nada do período anterior aparece", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");

    // A resposta da semana seguinte nunca chega.
    await page.route("**/produtividade?**", () => new Promise<void>(() => undefined));
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Próxima semana" })
      .click();

    await expect(produtividade.indicador).toHaveText("");
    await expect(produtividade.percentualDoPainel).toHaveText("");
    await expect(produtividade.pontosDoPainel).toHaveCount(0);
  });
});

test.describe("painel", () => {
  test("o painel recolhe e expande como Os meus calendários", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    await expect(produtividade.alternarPainel).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await produtividade.alternarPainel.click();
    await expect(produtividade.alternarPainel).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(produtividade.pontosDoPainel).toBeHidden();
    // O cabeçalho continua mostrando o número.
    await expect(produtividade.indicador).toHaveText("78%");

    await produtividade.alternarPainel.click();
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");
  });

  test("o painel tem o percentual, a barra e os pontos, sem a calculadora, que virou o Personalizado da Análise", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const analise = new PaginaAnalise(page);

    await expect(produtividade.percentualDoPainel).toHaveText("78%");
    await expect(produtividade.barra).toHaveAttribute("aria-valuenow", "78");
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");
    await expect(analise.personalizado).toHaveCount(0);
    await expect(produtividade.painel.getByRole("textbox")).toHaveCount(0);
  });
});

test.describe("por dia", () => {
  test("na semana, só domingo e segunda mostram o percentual: de hoje em diante, a coluna mostra a carga", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const coluna = (nome: string) => casca.areaPrincipal.coluna(nome);

    await expect(produtividade.doDia(coluna(DOM_04))).toHaveText("100%");
    await expect(produtividade.doDia(coluna(SEG_05))).toHaveText("0%");
    await expect(produtividade.doDia(coluna(SEG_05))).toHaveAttribute(
      "title",
      "0 de 3 pontos",
    );
    for (const deHojeEmDiante of [TER_06, QUA_07, QUI_08, SEX_09, SAB_10]) {
      await expect(produtividade.doDia(coluna(deHojeEmDiante))).toHaveCount(0);
    }
  });

  test("no Mês, os dias futuros não mostram nada, nem o que tem tarefa já concluída", async ({
    page,
  }) => {
    // No Dia e na Semana, o dia futuro mostra a carga, e nunca o % (fase
    // 36): só o Mês ainda vê se a API deixa os dias futuros fora dos % por dia.
    const dias = page.waitForResponse((resposta) =>
      resposta.url().includes("/produtividade/dias?de=2026-09-27"),
    );
    await entrar(page, "/mes/2026/10/20");
    const produtividade = new Produtividade(page);
    const grade = new GradeMensal(page);
    await dias;

    // O mês conta a concluída adiantada de 20/10 (os 9 pontos do relatório
    // estão nos 34 de 51), mas a célula dela não mostra o %.
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "34 de 51 pontos",
    );
    await expect(
      grade.tarefa(grade.celula(TER_20), "Entregar o relatorio"),
    ).toHaveAccessibleName(/, concluída$/);
    // Os % da mesma resposta já estão na tela, inclusive o de hoje.
    await expect(produtividade.doDia(grade.celula(TER_06))).toHaveText("80%");
    for (const futuro of [DOM_18, SEG_19, TER_20, QUA_21, QUI_22, SEX_23, SAB_24]) {
      const celula = grade.celula(futuro);
      await expect(produtividade.doDia(celula)).toHaveCount(0);
      await expect(produtividade.planejadoDoDia(celula)).toHaveCount(0);
    }
  });

  test("no Mês, as células até hoje mostram o percentual, inclusive as dos meses vizinhos, esmaecidas", async ({
    page,
  }) => {
    await entrar(page, "/mes/2026/10/6");
    const produtividade = new Produtividade(page);
    const grade = new GradeMensal(page);

    await expect(produtividade.doDia(grade.celula(QUI_01))).toHaveText("100%");
    await expect(produtividade.doDia(grade.celula(SEG_12))).toHaveCount(0);
    await expect(produtividade.doDia(grade.celula(DOM_27_SET))).toHaveCount(0);

    const vizinho = produtividade.doDia(grade.celula(QUA_30_SET));
    await expect(vizinho).toHaveText("0%");
    expect(await produtividade.opacidade(vizinho)).toBeLessThan(1);
    expect(
      await produtividade.opacidade(produtividade.doDia(grade.celula(QUI_01))),
    ).toBe(1);
  });

  test("o percentual da célula não muda a altura da lista de tarefas", async ({
    page,
  }) => {
    await entrar(page, "/mes/2026/10/6");
    const grade = new GradeMensal(page);
    const produtividade = new Produtividade(page);

    // 05/10 tem percentual; 12/10 não. A lista tem a mesma altura nas duas.
    await expect(produtividade.doDia(grade.celula(SEG_05))).toHaveText("0%");
    const comPercentual = await grade.caixa(
      grade.listaDoDia(grade.celula(SEG_05)),
    );
    const semPercentual = await grade.caixa(
      grade.listaDoDia(grade.celula(SEG_12)),
    );
    expect(comPercentual.height).toBe(semPercentual.height);
  });

});

test.describe("virada do dia", () => {
  test("avançar o relógio para quinta e recarregar faz a quarta mostrar o percentual", async ({
    page,
  }) => {
    // O % fica nos dias antes de hoje (fase 36): a quarta o mostra quando
    // hoje passa a ser a quinta.
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(SEG_05)),
    ).toHaveText("0%");
    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(QUA_07)),
    ).toHaveCount(0);

    await page.clock.pauseAt(new Date("2026-10-08T10:00:00-03:00"));
    await page.reload();
    await casca.esperar();

    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(QUA_07)),
    ).toHaveText("100%");
  });
});

test.describe("singular", () => {

  for (const [concluidos, texto] of [
    [0, "0 de 1 ponto"],
    [1, "1 de 1 ponto"],
  ] as const) {
    test(`um total de 1 ponto fica no singular: ${texto}`, async ({ page }) => {
      await page.route("**/produtividade?**", (rota) =>
        rota.fulfill({
          json: {
            pontosConcluidos: concluidos,
            pontosTotais: 1,
            percentual: concluidos * 100,
          },
        }),
      );
      await entrar(page, "/semana/2026/10/6");
      const produtividade = new Produtividade(page);

      await expect(produtividade.pontosDoPainel).toHaveText(texto);
      await expect(produtividade.indicador).toHaveAttribute("title", texto);
    });
  }
});
