import { expect, test, type Locator, type Page } from "@playwright/test";

import { Casca } from "./suporte/Casca";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { proximoPatch } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// Mudar a data de uma ocorrência de série pela página (design §3.1, decisão
// do subcoordenador na revisão da fase 13): "Esta tarefa" some só quando o
// usuário muda a repetição. O atalho que acompanha a data não conta como
// mudança, e com "Esta tarefa" a repetição não vai no `PATCH`. "Hoje" =
// terça, 06/10/2026. Cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const TER_13 = "terça-feira, 13 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const TER_20 = "terça-feira, 20 de outubro de 2026";
const QUI_22 = "quinta-feira, 22 de outubro de 2026";
const QUA_30_SET = "quarta-feira, 30 de setembro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const TER_27 = "terça-feira, 27 de outubro de 2026";
const TER_03_NOV = "terça-feira, 3 de novembro de 2026";
const SEX_06_NOV = "sexta-feira, 6 de novembro de 2026";
const EDITAR_RECORRENTE = "Editar tarefa recorrente";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Cria pela página completa uma série com um atalho (a massa não tem série que seja atalho). */
async function criarSerie(
  page: Page,
  titulo: string,
  data: string,
  atalho: string,
): Promise<void> {
  await entrar(page, "/semana/2026/10/6");
  await page.goto("/tarefas/nova");
  const edicao = new PaginaEdicao(page);
  await edicao.titulo.fill(titulo);
  await edicao.data.fill(data);
  await edicao.escolherRepeticao(atalho);
  await edicao.escolherCategoriaPadrao();
  await edicao.salvar.click();
  await new Casca(page).esperar();
}

/** Abre os detalhes da `tarefa` (um botão da grade) e vai à página de edição. */
async function editar(page: Page, tarefa: Locator): Promise<PaginaEdicao> {
  await tarefa.click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

/**
 * Cria "Academia", semanal às terças desde 06/10, abre a edição da de 13/10
 * e muda a data para quinta, 15/10: o atalho acompanha a data.
 */
async function moverAcademiaDe13Para15(page: Page): Promise<PaginaEdicao> {
  await criarSerie(page, "Academia", "2026-10-06", "Semanal: cada terça-feira");
  const grade = new GradeHorarios(page);
  await new Casca(page).abrir("/semana/2026/10/13");
  const edicao = await editar(page, grade.tarefa(grade.coluna(TER_13), "Academia"));
  await expect(edicao.repeticao).toHaveValue("Semanal: cada terça-feira");
  await edicao.data.fill("2026-10-15");
  await expect(edicao.repeticao).toHaveValue("Semanal: cada quinta-feira");
  return edicao;
}

/**
 * Cria "Condomínio", mensal na primeira terça-feira desde 06/10, move a de
 * 03/11 para 06/11 só nela e abre a edição dela, em 06/11.
 */
async function abrirCondominioMovido(page: Page): Promise<PaginaEdicao> {
  await criarSerie(
    page,
    "Condomínio",
    "2026-10-06",
    "Mensal na primeira terça-feira",
  );
  const casca = new Casca(page);
  const mes = new GradeMensal(page);
  await casca.abrir("/mes/2026/11/1");
  const edicao = await editar(
    page,
    mes.tarefa(mes.celula(TER_03_NOV), "Condomínio"),
  );
  await edicao.data.fill("2026-11-06");
  await edicao.salvar.click();
  await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher("Esta tarefa");
  await casca.esperarCaminho("/mes/2026/11/6");
  return editar(page, mes.tarefa(mes.celula(SEX_06_NOV), "Condomínio"));
}

test.describe("mudar a data de uma ocorrência de série", () => {
  test('"Esta tarefa" move só a ocorrência e não manda a repetição que acompanhou a data', async ({
    page,
  }) => {
    const edicao = await moverAcademiaDe13Para15(page);
    const casca = new Casca(page);
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Esta tarefa");

    expect((await patch).postDataJSON()).toEqual({
      data: "2026-10-15",
      escopo: "esta",
      dataOriginal: "2026-10-13",
    });
    await casca.esperarCaminho("/semana/2026/10/15");
    await expect(grade.tarefa(grade.coluna(QUI_15), "Academia")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(TER_13), "Academia")).toHaveCount(0);
    await casca.abrir("/semana/2026/10/20");
    await expect(grade.tarefa(grade.coluna(TER_20), "Academia")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(QUI_22), "Academia")).toHaveCount(0);
  });

  test('"Todas as tarefas" manda a repetição que acompanhou a data, e as terças viram quintas', async ({
    page,
  }) => {
    const edicao = await moverAcademiaDe13Para15(page);
    const casca = new Casca(page);
    const grade = new GradeHorarios(page);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher(
      "Todas as tarefas",
    );

    expect((await patch).postDataJSON()).toEqual({
      data: "2026-10-15",
      repeticao: {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [4],
        termino: { tipo: "nunca" },
      },
      escopo: "todas",
      dataOriginal: "2026-10-13",
    });
    await casca.esperarCaminho("/semana/2026/10/15");
    await expect(grade.tarefa(grade.coluna(QUI_15), "Academia")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(TER_13), "Academia")).toHaveCount(0);
    await casca.abrir("/semana/2026/10/6");
    await expect(grade.tarefa(grade.coluna(QUI_08), "Academia")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(TER_06), "Academia")).toHaveCount(0);
    await casca.abrir("/semana/2026/10/20");
    await expect(grade.tarefa(grade.coluna(QUI_22), "Academia")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(TER_20), "Academia")).toHaveCount(0);
  });

});

test.describe("mudar só o título de uma ocorrência movida", () => {
  test('na Caminhada movida, "Todas" não manda a data, e ela volta a 30/09', async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);

    const edicao = await editar(
      page,
      grade.coluna(SEX_02).getByRole("button", { name: /^Caminhada, 07:00$/ }),
    );
    await edicao.titulo.fill("Caminhar");
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher(
      "Todas as tarefas",
    );

    expect((await patch).postDataJSON()).toEqual({
      titulo: "Caminhar",
      escopo: "todas",
      dataOriginal: "2026-09-30",
    });
    await casca.esperarCaminho("/semana/2026/10/2");
    await expect(
      grade.tarefa(grade.coluna(QUA_30_SET), "Caminhar"),
    ).toHaveCount(1);
    // Em 02/10 fica só a de 02/10 (concluída); a movida voltou a 30/09.
    await expect(grade.tarefa(grade.coluna(SEX_02), "Caminhar")).toHaveCount(1);
  });
});

test.describe("a repetição mostrada sai da escolha e da data, não do caminho", () => {
  test("ir e voltar na data devolve o atalho de antes, e escolher outro e voltar ao original não é mudança", async ({
    page,
  }) => {
    await criarSerie(
      page,
      "Fatura",
      "2026-10-27",
      "Mensal na última terça-feira",
    );
    const casca = new Casca(page);
    const mes = new GradeMensal(page);
    let patches = 0;
    page.on("request", (pedido) => {
      if (pedido.method() === "PATCH") {
        patches += 1;
      }
    });
    await casca.abrir("/mes/2026/10/1");

    const edicao = await editar(page, mes.tarefa(mes.celula(TER_27), "Fatura"));
    await expect(edicao.repeticao).toHaveValue("Mensal na última terça-feira");
    await edicao.data.fill("2026-10-20");
    await expect(edicao.repeticao).toHaveValue(
      "Mensal na terceira terça-feira",
    );
    await edicao.data.fill("2026-10-27");
    await expect(edicao.repeticao).toHaveValue("Mensal na última terça-feira");
    await edicao.escolherRepeticao("Diariamente");
    await edicao.escolherRepeticao("Mensal na última terça-feira");
    await edicao.salvar.click();

    await casca.esperarCaminho("/mes/2026/10/27");
    expect(patches).toBe(0);
  });

  test("uma ocorrência movida para outro dia da semana abre com a regra da série, que anda com a data a partir da original", async ({
    page,
  }) => {
    const edicao = await abrirCondominioMovido(page);
    await expect(edicao.data).toHaveValue("2026-11-06");
    await expect(edicao.repeticao).toHaveValue(
      "Mensal na primeira terça-feira",
    );
    await expect
      .poll(() => edicao.opcoesDeRepeticao())
      .toContain("Mensal na primeira sexta-feira");
    // Concluir o Personalizar sem mudar nada, na data com que a página abriu,
    // não muda a escolha: continua a regra da série (e não o atalho "na
    // primeira sexta-feira" de 06/11), e "Esta tarefa" continua oferecida.
    // Fase 19: em 13/11, mais abaixo, a regra andada e o atalho de 13/11 têm
    // o mesmo texto, e só esta conferência distingue os dois.
    await edicao.escolherRepeticao("Personalizar…");
    await new DialogoPersonalizar(page).concluirEFechar();
    await expect(edicao.repeticao).toHaveValue(
      "Mensal na primeira terça-feira",
    );
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    await edicao.titulo.fill("Condomínio do prédio");
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await expect(escopo.opcao("Esta tarefa")).toBeVisible();
    await escopo.cancelar.click();
    await expect(escopo.dialogo).toHaveCount(0);
    // Fase 19 (expectativa trocada): a regra da série anda com a data, como
    // a API a anda com "Esta e as seguintes" e "Todas", a partir da data
    // original (03/11) e não da mostrada (06/11). 03/11 + 10 dias = 13/11, a
    // segunda sexta-feira. Antes, o texto ficava "na primeira terça-feira".
    await edicao.data.fill("2026-11-13");
    await expect(edicao.repeticao).toHaveValue(
      "Mensal na segunda sexta-feira",
    );
    // Concluir o Personalizar sem mudar a regra não muda a escolha.
    await edicao.escolherRepeticao("Personalizar…");
    await new DialogoPersonalizar(page).concluirEFechar();
    await expect(edicao.repeticao).toHaveValue(
      "Mensal na segunda sexta-feira",
    );
  });
});
