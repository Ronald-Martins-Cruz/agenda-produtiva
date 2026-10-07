import { expect, test, type Page } from "@playwright/test";

import { GradeMensal } from "./suporte/GradeMensal";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010, 020 e 030) e "hoje" = terça, 06/10/2026, 10:00.
// Os números vêm da API (conferidos contra ela):
//   semana 04 a 10/10 -> 18 de 23 (78%); dias 04 = 100%, 05 = 0%, 06 = 80%;
//   outubro (1 a 31)  -> 34 de 51 (66%); 30/09 = 0%; 01/10 = 100%;
//   01/09 a 06/10     -> 20 de 42 (47%);
//   11 a 17/10        -> nada que conta (só pendentes futuras);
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

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** Registra as chamadas a `/produtividade` feitas daqui em diante. */
function espiarProdutividade(page: Page): string[] {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    if (requisicao.url().includes("/produtividade")) {
      chamadas.push(requisicao.url());
    }
  });
  return chamadas;
}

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

  test("o dia de hoje mostra o percentual do dia no cabeçalho, no painel e na coluna", async ({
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
    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(TER_06)),
    ).toHaveText("80%");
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
    await expect(produtividade.calculadora).toBeHidden();
    // O cabeçalho continua mostrando o número.
    await expect(produtividade.indicador).toHaveText("78%");

    await produtividade.alternarPainel.click();
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");
  });
});

test.describe("por dia", () => {
  test("na semana, só de domingo a terça mostram o percentual", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const coluna = (nome: string) => casca.areaPrincipal.coluna(nome);

    await expect(produtividade.doDia(coluna(DOM_04))).toHaveText("100%");
    await expect(produtividade.doDia(coluna(SEG_05))).toHaveText("0%");
    await expect(produtividade.doDia(coluna(TER_06))).toHaveText("80%");
    await expect(produtividade.doDia(coluna(TER_06))).toHaveAttribute(
      "title",
      "8 de 10 pontos",
    );
    for (const futuro of [QUA_07, QUI_08, SEX_09, SAB_10]) {
      await expect(produtividade.doDia(coluna(futuro))).toHaveCount(0);
    }
  });

  test("uma semana com tarefas futuras já concluídas não mostra percentual nos dias futuros", async ({
    page,
  }) => {
    const dias = page.waitForResponse((resposta) =>
      resposta.url().includes("/produtividade/dias?de=2026-10-18"),
    );
    const casca = await entrar(page, "/semana/2026/10/20");
    const produtividade = new Produtividade(page);
    await dias;

    // A semana conta (100%, 9 de 9: concluídas adiantadas), mas nenhum dia.
    await expect(produtividade.indicador).toHaveText("100%");
    await expect(produtividade.doDia(casca.areaPrincipal.main)).toHaveCount(0);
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
  test("avançar o relógio para quarta e recarregar faz a quarta contar", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(TER_06)),
    ).toHaveText("80%");
    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(QUA_07)),
    ).toHaveCount(0);

    await page.clock.pauseAt(new Date("2026-10-07T10:00:00-03:00"));
    await page.reload();
    await casca.esperar();

    await expect(
      produtividade.doDia(casca.areaPrincipal.coluna(QUA_07)),
    ).toHaveText("100%");
  });
});

test.describe("calculadora de período", () => {
  test("de 01/09 a 06/10 mostra o resultado da regra para o período", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    // Dia e mês com um dígito valem ("1/9/2026" é 01/09/2026).
    await produtividade.de.fill("1/9/2026");
    await produtividade.ate.fill("06/10/2026");

    await expect(produtividade.resultado).toHaveText("47%");
    await expect(produtividade.pontosDoResultado).toHaveText(
      "20 de 42 pontos",
    );
    await expect(produtividade.erro).toHaveCount(0);
    // O período exibido não muda.
    await expect(produtividade.indicador).toHaveText("78%");
  });

  test("escolher as datas pelo seletor do estilo do minicalendário", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    await produtividade.abrirSeletor("De");
    await produtividade
      .seletor()
      .getByRole("button", { name: "Mês anterior" })
      .click();
    await produtividade
      .seletor()
      .getByRole("button", { name: "terça-feira, 1 de setembro de 2026" })
      .click();
    await expect(produtividade.de).toHaveValue("01/09/2026");
    await expect(produtividade.seletor()).toHaveCount(0);

    await produtividade.abrirSeletor("Até");
    await produtividade
      .seletor()
      .getByRole("button", { name: TER_06, exact: true })
      .click();
    await expect(produtividade.ate).toHaveValue("06/10/2026");

    await expect(produtividade.resultado).toHaveText("47%");
  });

});

test.describe("calculadora de período: erros", () => {
  test("de depois de até mostra um erro e não chama a API", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");
    const chamadas = espiarProdutividade(page);

    await produtividade.de.fill("06/10/2026");
    await produtividade.ate.fill("01/09/2026");

    await expect(produtividade.erro).toHaveText(
      "A data inicial deve ser anterior ou igual à final.",
    );
    await expect(produtividade.resultado).toHaveCount(0);
    expect(chamadas).toEqual([]);
  });

  test("um período acima do máximo mostra um erro e não chama a API; no limite, chama", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");
    const chamadas = espiarProdutividade(page);

    // De 27/09/2016 a 06/10/2026 são 3661 dias de diferença: um a mais.
    await produtividade.de.fill("27/09/2016");
    await produtividade.ate.fill("06/10/2026");
    await expect(produtividade.erro).toHaveText(
      "O período pode ter no máximo 3660 dias.",
    );
    await expect(produtividade.resultado).toHaveCount(0);
    expect(chamadas).toEqual([]);

    // De 28/09/2016 são exatamente 3660: a API é chamada.
    await produtividade.de.fill("28/09/2016");
    await expect(produtividade.erro).toHaveCount(0);
    await expect(produtividade.resultado).toBeVisible();
    expect(chamadas).toHaveLength(1);
  });

  test("uma data inexistente mostra um erro", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    await produtividade.de.fill("31/02/2026");
    await produtividade.ate.fill("06/10/2026");

    await expect(produtividade.erro).toHaveText(
      "Use datas no formato dd/mm/aaaa.",
    );
    await expect(produtividade.resultado).toHaveCount(0);
  });
});

test.describe("calculadora de período: datas extremas e singular", () => {
  for (const extrema of ["15/01/0001", "15/12/9999"]) {
    test(`a data ${extrema} é fora do intervalo exibível: erro em texto e o seletor abre em hoje`, async ({
      page,
    }) => {
      await entrar(page, "/semana/2026/10/6");
      const produtividade = new Produtividade(page);

      await produtividade.de.fill(extrema);
      await produtividade.ate.fill("06/10/2026");
      await expect(produtividade.erro).toHaveText(
        "Use datas entre 01/02/0001 e 30/11/9999.",
      );
      await expect(produtividade.resultado).toHaveCount(0);

      await produtividade.abrirSeletor("De");
      await expect(
        produtividade.seletor().getByRole("heading", { name: "outubro de 2026" }),
      ).toBeVisible();
      await expect(produtividade.indicador).toHaveText("78%");
    });
  }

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
