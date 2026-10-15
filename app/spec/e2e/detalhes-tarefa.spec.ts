import { expect, test } from "@playwright/test";

import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010 e 020) e "hoje" = terça, 06/10/2026, 10:00:
// - D (id 4): avulsa, ter 06/10 às 14:00, peso 2, pendente, descrição
//   "ter 06, pendente". A semana de 04 a 10/10 tem 18 de 23 pontos (78%) e o
//   dia 06/10, 8 de 10 (80%);
// - Caminhada (id 20): diária, 4 vezes, de 30/09 a 03/10, 07:00, peso 3;
// - Água nas plantas (id 21): seg, qua e sex às 08:00, de 12 a 30/10;
// - Revisar as financas (id 22): mensal na última sexta, 2 vezes (30/10, 27/11).
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const SAB_03 = "sábado, 3 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const TER_20 = "terça-feira, 20 de outubro de 2026";
const SEX_30 = "sexta-feira, 30 de outubro de 2026";
const AGUA = "Água nas plantas";
const EXCLUIR_RECORRENTE = "Excluir tarefa recorrente";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("o popover de detalhes", () => {
  test("mostra o título, a data e a hora, o peso e a descrição de uma avulsa, e fecha com Esc e com Fechar", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const tarefa = grade.tarefa(grade.coluna(TER_06), "D");

    await tarefa.click();
    await expect(detalhes.titulo).toHaveText("D");
    await expect(detalhes.texto("terça-feira, 6 de outubro · 14:00 – 14:30")).toBeVisible();
    await expect(detalhes.texto("Peso 2")).toBeVisible();
    await expect(detalhes.texto("ter 06, pendente")).toBeVisible();
    await expect(detalhes.concluir).toBeVisible();
    await expect(detalhes.desmarcar).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    await tarefa.click();
    await detalhes.fechar.click();
    await expect(detalhes.dialogo).toHaveCount(0);
  });

  test("mostra a repetição em texto nas repetidas, também no Mês e dentro do \"+N mais\"", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tarefa(grade.coluna(SAB_03), "Caminhada").click();
    await expect(detalhes.texto("sábado, 3 de outubro · 07:00 – 07:30")).toBeVisible();
    await expect(detalhes.texto("Diariamente, 4 vezes")).toBeVisible();
    await expect(detalhes.texto("Peso 3")).toBeVisible();
    await expect(detalhes.texto("Volta no quarteirao")).toBeVisible();
    await page.keyboard.press("Escape");

    await casca.abrir("/semana/2026/10/14");
    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await expect(
      detalhes.texto(
        "Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026",
      ),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await casca.abrir("/mes/2026/10/6");
    const mes = new GradeMensal(page);
    await mes.tarefa(mes.celula(SEX_30), "Revisar as financas").click();
    await expect(detalhes.texto("sexta-feira, 30 de outubro")).toBeVisible();
    await expect(detalhes.texto("Mensal na última sexta-feira, 2 vezes")).toBeVisible();
    await page.keyboard.press("Escape");

    await mes.mais(mes.celula(SEG_12)).click();
    await mes.tarefa(mes.popoverDoDia(SEG_12), "Repetido").first().click();
    await expect(detalhes.titulo).toHaveText("Repetido");
    await expect(detalhes.texto("segunda-feira, 12 de outubro · 08:30 – 09:00")).toBeVisible();
  });
});

test.describe("concluir e desmarcar", () => {
  test("concluir risca a tarefa e a produtividade sobe; desmarcar desfaz", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const produtividade = new Produtividade(page);
    // Hoje mostra a carga planejada, não o % (fase 36), e a carga soma as
    // concluídas: concluir e desmarcar não a mudam.
    const cargaDeHoje = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(TER_06));
    const tarefa = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(produtividade.indicador).toHaveText("78%");
    await expect(cargaDeHoje).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");

    await tarefa.click();
    await detalhes.concluir.click();

    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(tarefa).toHaveAccessibleName("D, 14:00, concluída");
    expect(await grade.traco(tarefa)).toBe("line-through");
    // 20 de 23 pontos: 86,9%, arredondado para baixo (design §4.1).
    await expect(produtividade.indicador).toHaveText("86%");
    await expect(cargaDeHoje).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");

    await tarefa.click();
    await detalhes.desmarcar.click();

    await expect(tarefa).toHaveAccessibleName("D, 14:00");
    expect(await grade.traco(tarefa)).toBe("none");
    await expect(produtividade.indicador).toHaveText("78%");
    await expect(cargaDeHoje).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");
  });

  test("concluir uma ocorrência de uma série risca só ela", async ({ page }) => {
    await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await detalhes.concluir.click();

    await expect(grade.tarefa(grade.coluna(QUA_14), AGUA)).toHaveAccessibleName(
      `${AGUA}, 08:00, concluída`,
    );
    await expect(grade.tarefa(grade.coluna(SEX_16), AGUA)).toHaveAccessibleName(
      `${AGUA}, 08:00`,
    );
  });
});

test.describe("excluir", () => {
  test("a avulsa sai direto, sem perguntar o escopo, e a produtividade acompanha", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await detalhes.excluir.click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(grade.tarefa(grade.main, "D")).toHaveCount(0);
    // 18 de 21 pontos: 85,7%, arredondado para baixo (design §4.1).
    await expect(produtividade.indicador).toHaveText("85%");
  });

  test("numa ocorrência, \"Esta tarefa\" tira só ela", async ({ page }) => {
    await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EXCLUIR_RECORRENTE);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await expect(escopo.opcao("Esta tarefa")).toBeChecked();
    await escopo.escolher("Esta tarefa");

    await expect(escopo.dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUA_14), AGUA)).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(SEG_12), AGUA)).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(SEX_16), AGUA)).toHaveCount(1);
  });

  test("numa ocorrência, \"Esta e as seguintes\" termina a série na véspera", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EXCLUIR_RECORRENTE);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await new PopoverDetalhes(page).excluir.click();
    await escopo.escolher("Esta e as seguintes");

    await expect(grade.tarefa(grade.coluna(QUA_14), AGUA)).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(SEX_16), AGUA)).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(SEG_12), AGUA)).toHaveCount(1);
    await casca.abrir("/semana/2026/10/19");
    // A semana carregou (a tarefa de 20/10 está lá) e nada da série sobrou.
    await expect(grade.tarefa(grade.coluna(TER_20), "Entregar o relatorio")).toBeVisible();
    await expect(grade.tarefa(grade.main, AGUA)).toHaveCount(0);
  });

  test("numa ocorrência, \"Todas as tarefas\" apaga a série", async ({ page }) => {
    await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EXCLUIR_RECORRENTE);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await new PopoverDetalhes(page).excluir.click();
    await escopo.escolher("Todas as tarefas");

    await expect(grade.tarefa(grade.main, AGUA)).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(SEG_12), "Alfa")).toHaveCount(1);
  });

  test("cancelar o escopo, pelo botão ou com Esc, não exclui nada", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const escopo = new DialogoEscopo(page, EXCLUIR_RECORRENTE);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await detalhes.excluir.click();
    await escopo.cancelar.click();
    await expect(escopo.dialogo).toHaveCount(0);

    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await detalhes.excluir.click();
    await expect(escopo.dialogo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(escopo.dialogo).toHaveCount(0);

    await page.reload();
    await expect(grade.tarefa(grade.main, AGUA)).toHaveCount(3);
  });
});

test.describe("editar", () => {
  test("leva à página de edição da tarefa, e da ocorrência pela data original", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await detalhes.editar.click();
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/4/editar");
    await expect(page.getByRole("heading", { name: "Editar tarefa" })).toBeVisible();
    // A página de edição é da fase 13: abre com os campos da tarefa.
    await expect(
      page
        .getByRole("main", { name: "Editar tarefa" })
        .getByRole("textbox", { name: "Título", exact: true }),
    ).toHaveValue("D");

    await casca.abrir("/semana/2026/10/14");
    await grade.tarefa(grade.coluna(QUA_14), AGUA).click();
    await detalhes.editar.click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/tarefas/21/editar" &&
        url.searchParams.get("data") === "2026-10-14",
    );
  });
});

test("um concluir que termina depois de abrir os detalhes de outra tarefa não fecha os novos", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const put = await segurarResposta(page, "**/tarefas/*/conclusao", "PUT");
  const tarefaD = grade.tarefa(grade.coluna(TER_06), "D");

  await tarefaD.click();
  await detalhes.concluir.click();
  await put.pedido;
  // Com o PUT pendente, o clique noutra tarefa fecha os detalhes de D
  // (clique fora; o Radix só escuta depois do setTimeout(0)) e abre os dela.
  await page.clock.runFor(1);
  await grade.tarefa(grade.diaInteiro(QUA_07), "E").click();
  await expect(detalhes.titulo).toHaveText("E");

  put.liberar();

  await expect(tarefaD).toHaveAccessibleName("D, 14:00, concluída");
  await expect(detalhes.dialogo).toBeVisible();
  await expect(detalhes.titulo).toHaveText("E");
});
