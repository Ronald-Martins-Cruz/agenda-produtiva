import { expect, test } from "@playwright/test";

import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { Produtividade } from "./suporte/Produtividade";
import { andarAte, fixarRelogio, TERCA_14H30 } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010, 020 e 030) e o agora = terça, 06/10/2026,
// 10:00. Conta só o que já terminou, em qualquer estado (design §4.1): a com
// hora no término, a sem hora no fim do dia dela. Os números vêm da API
// (conferidos contra ela):
//   semana 04 a 10/10 -> 5 de 8 (62%): a A e a B; a C (ter 06, sem hora,
//     concluída) só conta quando a terça acaba, e a D (ter 06, 14:00 –
//     14:30), às 14:30 (5 de 10, 50%);
//   dias 04 = 100%, 05 = 0%; 06/10 às 14:30 -> 0 de 2 (só a D terminou);
//   outubro (1 a 31)  -> 12 de 27 (44%); 30/09 = 0%; 01/10 = 100%;
//   11 a 17/10       -> nada que conta (só pendentes futuras);
//   18 a 24/10        -> nada que conta (as concluídas adiantadas ainda não
//     terminaram), sem dia até hoje.
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test.describe("período exibido", () => {
  test("a semana de hoje mostra 62% no cabeçalho e 5 de 8 pontos no painel", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);

    await expect(produtividade.indicador).toHaveText("62%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "5 de 8 pontos",
    );
    await expect(produtividade.percentualDoPainel).toHaveText("62%");
    await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");
    await expect(produtividade.barra).toHaveAttribute("aria-valuenow", "62");
  });

  test("o indicador fica ao lado do título do período, não junto do seletor de visão", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("62%");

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
    // Às 14:30, a D (2, pendente, 14:00 – 14:30) já terminou e conta; a C
    // (8, concluída, sem hora) só conta quando o dia acaba.
    await page.clock.pauseAt(TERCA_14H30);
    const casca = await entrar(page, "/dia/2026/10/6");
    const produtividade = new Produtividade(page);

    await expect(produtividade.indicador).toHaveText("0%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "0 de 2 pontos",
    );
    await expect(produtividade.pontosDoPainel).toHaveText("0 de 2 pontos");
    // No cabeçalho da coluna, hoje mostra a carga, não o % (fase 36).
    const coluna = casca.areaPrincipal.coluna(TER_06);
    await expect(produtividade.planejadoDoDia(coluna)).toHaveAccessibleName(
      "Planejado do dia: 10 pts · 30 min",
    );
    await expect(produtividade.doDia(coluna)).toHaveCount(0);
  });

  test("o Mês da Análise mostra o percentual de outubro sem os dias dos meses vizinhos", async ({
    page,
  }) => {
    await entrar(page, "/analise/mes/2026/10/6");
    const produtividade = new Produtividade(page);
    const total = new PaginaAnalise(page).celula("Total", "Cumprimento");

    // De outubro, às 10:00 de 06/10, só terminou o que é de 01 a 05/10: a A,
    // a B, a conta de luz (01/10), a Reunião (02/10) e as três Caminhadas
    // (02 e 03/10), 12 de 27. 30/09 (0 de 5) não entra: não é 12 de 32.
    await expect(produtividade.indicador).toHaveText("44%");
    await expect(produtividade.indicador).toHaveAttribute(
      "title",
      "12 de 27 pontos",
    );
    await expect(total).toHaveText("44%");
    await expect(total).toHaveAttribute("title", "12 de 27 pontos");
  });

});

test.describe("conta só o que já terminou", () => {
  test("com a página aberta, a D entra na conta quando termina, às 14:30, sem recarregar", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    // Às 10:00, só a A (5, concluída) e a B (3, pendente) terminaram.
    await expect(produtividade.indicador).toHaveText("62%");
    await expect(produtividade.indicador).toHaveAttribute("title", "5 de 8 pontos");
    await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");

    // A tela fica aberta até as 14:30, quando a D (2, pendente, 14:00 –
    // 14:30) termina: o relógio da tela relê a hora a cada minuto.
    await andarAte(page, TERCA_14H30);

    await expect(produtividade.indicador).toHaveText("50%");
    await expect(produtividade.indicador).toHaveAttribute("title", "5 de 10 pontos");
    await expect(produtividade.percentualDoPainel).toHaveText("50%");
    await expect(produtividade.pontosDoPainel).toHaveText("5 de 10 pontos");
    await expect(produtividade.barra).toHaveAttribute("aria-valuenow", "50");
  });

  test.describe("concluir", () => {
    // O cenário grava: começa da massa e a devolve no fim.
    test.beforeEach(async () => {
      await restaurarMassa();
    });

    test.afterAll(async () => {
      await restaurarMassa();
    });

    test("concluir uma tarefa que ainda não terminou não muda o percentual; concluir uma que já terminou muda", async ({
      page,
    }) => {
      await entrar(page, "/semana/2026/10/6");
      const grade = new GradeHorarios(page);
      const produtividade = new Produtividade(page);
      const b = grade.tarefa(grade.diaInteiro(SEG_05), "B");
      const d = grade.tarefa(grade.coluna(TER_06), "D");
      await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");

      // A D (14:00 – 14:30) ainda não terminou: concluída, continua fora.
      await grade.alternador(d).click();
      await expect(d).toHaveAccessibleName("D, 14:00, concluída");
      await expect(produtividade.indicador).toHaveText("62%");
      await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");

      // A B (segunda, atrasada) já terminou: concluída, entra no concluído.
      // Se a D contasse, seriam 10 de 10.
      await grade.alternador(b).click();
      await expect(b).toHaveAccessibleName("B, concluída");
      await expect(produtividade.indicador).toHaveText("100%");
      await expect(produtividade.pontosDoPainel).toHaveText("8 de 8 pontos");
    });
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
    await expect(produtividade.indicador).toHaveText("62%");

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
    await expect(produtividade.indicador).toHaveText("62%");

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
  test("o painel recolhe e expande inteiro, com o planejado e a pizza, como Os meus calendários", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const pizza = casca.gaveta.planejado;
    await expect(pizza.figura).toBeVisible();

    await expect(produtividade.alternarPainel).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await produtividade.alternarPainel.click();
    await expect(produtividade.alternarPainel).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(produtividade.percentualDoPainel).toBeHidden();
    await expect(produtividade.barra).toBeHidden();
    await expect(produtividade.pontosDoPainel).toBeHidden();
    // O "Planejado", a pizza e a legenda recolhem junto (escopo v3.2 §4.3).
    await expect(pizza.figura).toBeHidden();
    // O cabeçalho continua mostrando o número.
    await expect(produtividade.indicador).toHaveText("62%");

    await produtividade.alternarPainel.click();
    await expect(produtividade.percentualDoPainel).toHaveText("62%");
    await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");
    await expect(pizza.figura).toBeVisible();
    await expect(pizza.itensDaLegenda().first()).toBeVisible();
  });

  test("o painel tem o percentual, a barra e os pontos, sem a calculadora, que virou o Personalizado da Análise", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const analise = new PaginaAnalise(page);

    await expect(produtividade.percentualDoPainel).toHaveText("62%");
    await expect(produtividade.barra).toHaveAttribute("aria-valuenow", "62");
    await expect(produtividade.pontosDoPainel).toHaveText("5 de 8 pontos");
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
