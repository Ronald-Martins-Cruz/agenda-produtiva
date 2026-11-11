import { expect, test, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio, QUARTA_10H, TERCA_14H30 } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010 e 020) e "hoje" = terça, 06/10/2026, 10:00:
// - D (id 4): avulsa, ter 06/10 às 14:00, peso 2, pendente; C (id 3): ter
//   06/10 sem hora, peso 8, concluída. Conta só o que já terminou (design
//   §4.1): para a produtividade mudar com elas, os cenários da D andam o
//   relógio até as 14:30 de terça (a semana tem 5 de 10 pontos, 50%; sem a
//   D, 5 de 8, 62%; com ela concluída, 7 de 10, 70%), e o da C, até a quarta
//   (13 de 18, 72%; com ela desmarcada, 5 de 18, 27%);
// - Caminhada (id 20): série diária de 30/09 a 03/10, 07:00, peso 3; a de
//   02/10 está concluída e a de 30/09 foi movida para 02/10.
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const EXCLUIR_RECORRENTE = "Excluir tarefa recorrente";
const OITO_SEGUNDOS = 8000;

/** Minuto do dia de uma hora: `minutos(16, 30)` = 990. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/** Entra na semana de 04 a 10/10 com o relógio em `quando`. */
async function entrarNaSemanaEm(page: Page, quando: Date): Promise<void> {
  await page.clock.pauseAt(quando);
  await entrar(page, "/semana/2026/10/6");
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("as quatro ações", () => {
  test("excluir: o aviso diz \"Tarefa excluída\" e Desfazer devolve a tarefa e a produtividade", async ({
    page,
  }) => {
    await entrarNaSemanaEm(page, TERCA_14H30);
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const avisos = new AvisoDesfazer(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await d.click();
    await new PopoverDetalhes(page).excluir.click();

    await expect(avisos.aviso).toContainText("Tarefa excluída");
    await expect(d).toHaveCount(0);
    await expect(produtividade.indicador).toHaveText("62%");

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(produtividade.indicador).toHaveText("50%");
  });

  test("concluir: o aviso diz \"Tarefa concluída\" e Desfazer a deixa pendente", async ({
    page,
  }) => {
    await entrarNaSemanaEm(page, TERCA_14H30);
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const avisos = new AvisoDesfazer(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await d.click();
    await new PopoverDetalhes(page).concluir.click();

    await expect(avisos.aviso).toContainText("Tarefa concluída");
    await expect(d).toHaveAccessibleName("D, 14:00, concluída");
    await expect(produtividade.indicador).toHaveText("70%");

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(produtividade.indicador).toHaveText("50%");
  });

  test("desmarcar: o aviso diz \"Tarefa marcada como não concluída\" e Desfazer a conclui de novo", async ({
    page,
  }) => {
    await entrarNaSemanaEm(page, QUARTA_10H);
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const avisos = new AvisoDesfazer(page);
    const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
    await expect(c).toHaveAccessibleName("C, concluída");

    await c.click();
    await new PopoverDetalhes(page).desmarcar.click();

    await expect(avisos.aviso).toContainText("Tarefa marcada como não concluída");
    await expect(c).toHaveAccessibleName("C");
    await expect(produtividade.indicador).toHaveText("27%");

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(c).toHaveAccessibleName("C, concluída");
    await expect(produtividade.indicador).toHaveText("72%");
  });

  test("mover: o aviso diz \"Tarefa movida\" e Desfazer devolve a tarefa ao dia e à hora", async ({
    page,
  }) => {
    await entrarNaSemanaEm(page, TERCA_14H30);
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const avisos = new AvisoDesfazer(page);

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(TER_06), "D")),
      await grade.noHorario(QUI_08, minutos(16, 30)),
    );

    await expect(avisos.aviso).toContainText("Tarefa movida");
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveAccessibleName("D, 16:30");
    // Na quinta, ainda não terminou: D sai da conta, 5 de 8 pontos.
    await expect(produtividade.indicador).toHaveText("62%");

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 14:00");
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveCount(0);
    await expect(produtividade.indicador).toHaveText("50%");
  });
});

test.describe("séries", () => {
  test("excluir uma série em \"Todas as tarefas\" e desfazer traz a série com as conclusões", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/9/30");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const concluida = grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00, concluída");
    const movida = grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00");

    await concluida.click();
    await new PopoverDetalhes(page).excluir.click();
    await new DialogoEscopo(page, EXCLUIR_RECORRENTE).escolher("Todas as tarefas");

    await expect(avisos.aviso).toContainText("Tarefa excluída");
    await expect(grade.tarefa(grade.main, "Caminhada")).toHaveCount(0);

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(concluida).toHaveCount(1);
    await expect(movida).toHaveCount(1);
    await expect(grade.tarefa(grade.main, "Caminhada")).toHaveCount(3);
  });
});

test.describe("o aviso", () => {
  test("fica 8 segundos na tela, e não menos", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(avisos.aviso).toBeVisible();

    await avisos.passar(OITO_SEGUNDOS - 1);
    await expect(avisos.aviso).toBeVisible();

    await avisos.passar(1);
    await expect(avisos.aviso).toHaveCount(0);
  });

  test("o × fecha o aviso sem desfazer", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await avisos.fechar.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveCount(0);
  });

  test("duas ações seguidas: o aviso é o da segunda, e Desfazer desfaz só ela", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const detalhes = new PopoverDetalhes(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await d.click();
    await detalhes.concluir.click();
    await expect(avisos.aviso).toContainText("Tarefa concluída");
    // O aviso novo também recomeça os 8 segundos.
    await avisos.passar(OITO_SEGUNDOS - 1);

    await d.click();
    await detalhes.excluir.click();
    await expect(avisos.aviso).toHaveCount(1);
    await expect(avisos.aviso).toContainText("Tarefa excluída");
    await avisos.passar(OITO_SEGUNDOS - 1);
    await expect(avisos.aviso).toBeVisible();

    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00, concluída");
  });

  test("criar uma tarefa com o aviso na tela o fecha", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const criacao = new PopoverCriacao(page);

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(avisos.aviso).toContainText("Tarefa excluída");

    await grade.clicarNoHorario(QUI_08, minutos(11));
    await criacao.criar("Nova depois do aviso");

    await expect(criacao.dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_08), "Nova depois do aviso")).toBeVisible();
    await expect(avisos.aviso).toHaveCount(0);
  });

  test("a falha do mover substitui o aviso de desfazer: um aviso só", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    await page.route("**/tarefas/3", (rota) =>
      rota.request().method() === "PATCH" ? rota.abort() : rota.continue(),
    );

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(avisos.aviso).toContainText("Tarefa excluída");

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.diaInteiro(TER_06), "C")),
      grade.diaInteiro(QUI_08),
    );

    await expect(avisos.aviso).toHaveCount(1);
    await expect(avisos.aviso).toContainText("Não foi possível mover a tarefa.");
    await expect(avisos.desfazer).toHaveCount(0);
  });
});

test.describe("desfazer que falha", () => {
  test("mostra \"Não foi possível desfazer\" no lugar do aviso, com o ×, e a tarefa continua excluída", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    await page.route("**/alteracoes/*/desfazer", (rota) => rota.abort());

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await avisos.desfazer.click();

    await expect(avisos.aviso).toHaveCount(1);
    await expect(avisos.aviso).toContainText("Não foi possível desfazer");
    await expect(avisos.desfazer).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveCount(0);

    await avisos.fechar.click();
    await expect(avisos.aviso).toHaveCount(0);
  });

  test("a falha de um desfazer que chega depois de uma ação nova não toma o lugar do aviso novo", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const detalhes = new PopoverDetalhes(page);
    const segurada = await segurarResposta(page, "**/alteracoes/*/desfazer", "POST");
    // A API de verdade responde 409: a exclusão deixou de ser a última alteração.
    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await detalhes.excluir.click();
    await avisos.desfazer.click();
    await segurada.pedido;
    await grade.tarefa(grade.diaInteiro(TER_06), "C").click();
    await detalhes.desmarcar.click();
    await expect(avisos.aviso).toContainText("Tarefa marcada como não concluída");

    segurada.liberar();

    await avisos.passar(1);
    await expect(avisos.aviso).toContainText("Tarefa marcada como não concluída");
    await expect(avisos.aviso).not.toContainText("Não foi possível desfazer");
  });

  test("a API recusando (409) também mostra a falha, que some em 8 segundos", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    await page.route("**/alteracoes/*/desfazer", (rota) =>
      rota.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ codigo: "AlteracaoNaoDesfazivelException", errors: [] }),
      }),
    );

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await avisos.desfazer.click();

    await expect(avisos.aviso).toContainText("Não foi possível desfazer");
    await avisos.passar(OITO_SEGUNDOS);
    await expect(avisos.aviso).toHaveCount(0);
  });
});

test.describe("depois de navegar", () => {
  test("desfazer com a semana seguinte na tela recarrega a semana exibida, e ‹ mostra a tarefa de volta", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const alfa = grade.tarefa(grade.coluna(SEG_12), "Alfa");

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(avisos.aviso).toContainText("Tarefa excluída");

    await casca.cabecalho.proximo.click();
    await expect(alfa).toBeVisible();

    const ehDaSemana = (url: string): boolean =>
      url.includes("/ocorrencias") && url.includes("de=2026-10-11");
    const pedido = page.waitForRequest(
      (p) => p.method() === "GET" && ehDaSemana(p.url()),
    );
    const resposta = page.waitForResponse(
      (r) => r.request().method() === "GET" && ehDaSemana(r.url()) && r.ok(),
    );
    await avisos.desfazer.click();
    await pedido;
    await resposta;

    await expect(avisos.aviso).toHaveCount(0);
    await expect(alfa).toBeVisible();

    await casca.cabecalho.anterior.click();
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 14:00");
  });
});
