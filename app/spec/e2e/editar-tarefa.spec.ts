import { expect, test, type Page } from "@playwright/test";

import { DialogoEscopo, type NomeEscopo } from "./suporte/DialogoEscopo";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { NAO_SE_REPETE, PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { proximoPatch } from "./suporte/rede";
import { fixarRelogio, TERCA_14H30 } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010 e 020) e "hoje" = terça, 06/10/2026, 10:00:
// - D (id 4): avulsa, ter 06/10 às 14:00, peso 2, pendente, descrição
//   "ter 06, pendente". Às 14:30 de terça, quando ela já terminou, a semana
//   de 04 a 10/10 tem 5 de 10 pontos (50%; conta só o que já terminou,
//   design §4.1);
// - Caminhada (id 20): diária, 4 vezes, de 30/09 a 03/10, 07:00, peso 3; a
//   de 30/09 foi movida para 02/10 (descrição "Movida de 30/09"), a de 01/10
//   foi excluída e a de 02/10 está concluída;
// - Água nas plantas (id 21): seg, qua e sex às 08:00, de 12 a 30/10, peso 2.
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const QUA_30_SET = "quarta-feira, 30 de setembro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const SAB_03 = "sábado, 3 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const TER_13 = "terça-feira, 13 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const TER_10_NOV = "terça-feira, 10 de novembro de 2026";
const AGUA = "Água nas plantas";
const TEXTO_AGUA =
  "Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026";
const EDITAR_RECORRENTE = "Editar tarefa recorrente";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Abre a página de edição de uma tarefa da coluna de um dia, pelos detalhes. */
async function editarDaColuna(
  page: Page,
  dia: string,
  nome: string | RegExp,
): Promise<PaginaEdicao> {
  const grade = new GradeHorarios(page);
  const tarefa =
    typeof nome === "string"
      ? grade.tarefa(grade.coluna(dia), nome)
      : grade.coluna(dia).getByRole("button", { name: nome });
  await tarefa.click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

/** Conta os `PATCH /tarefas/:id` que saem do navegador. */
function contarPatches(page: Page): () => number {
  let total = 0;
  page.on("request", (pedido) => {
    if (pedido.method() === "PATCH" && /\/tarefas\/\d+$/.test(pedido.url())) {
      total += 1;
    }
  });
  return () => total;
}

test.describe("a página de edição", () => {
  test("abre a avulsa com os campos dela, salva direto e volta à visão de onde veio, com a produtividade recalculada", async ({
    page,
  }) => {
    await page.clock.pauseAt(TERCA_14H30);
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("50%");

    const edicao = await editarDaColuna(page, TER_06, "D");
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/4/editar");
    await expect(edicao.pagina).toHaveAccessibleName("Editar tarefa");
    await expect(edicao.titulo).toHaveValue("D");
    await expect(edicao.data).toHaveValue("2026-10-06");
    await expect(edicao.inicio).toHaveValue("14:00");
    await expect(edicao.diaInteiro).not.toBeChecked();
    await expect(edicao.repeticao).toHaveValue(NAO_SE_REPETE);
    await expect(edicao.peso).toHaveValue("2");
    await expect(edicao.descricao).toHaveValue("ter 06, pendente");

    await edicao.titulo.fill("D revisada");
    await edicao.peso.selectOption("10");
    await edicao.salvar.click();

    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(grade.tarefa(grade.coluna(TER_06), "D revisada")).toHaveAccessibleName(
      "D revisada, 14:00",
    );
    // 5 de 18 pontos: 27% (arredondado para baixo).
    await expect(produtividade.indicador).toHaveText("27%");
  });

  test("volta à visão de onde veio na data nova da tarefa", async ({ page }) => {
    const casca = await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);

    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).editar.click();
    const edicao = new PaginaEdicao(page);
    await expect(edicao.titulo).toHaveValue("D");
    await edicao.data.fill("2026-11-10");
    await edicao.diaInteiro.check();
    await edicao.salvar.click();

    await casca.esperarCaminho("/dia/2026/11/10");
    await expect(grade.tarefa(grade.diaInteiro(TER_10_NOV), "D")).toHaveAccessibleName("D");
  });

  test("uma ocorrência movida abre com a data e a descrição dela, e a repetição em texto", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");

    const edicao = await editarDaColuna(page, SEX_02, /^Caminhada, 07:00$/);
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/tarefas/20/editar" &&
        url.searchParams.get("data") === "2026-09-30",
    );
    await expect(edicao.data).toHaveValue("2026-10-02");
    await expect(edicao.descricao).toHaveValue("Movida de 30/09");
    await expect(edicao.repeticao).toHaveValue("Diariamente, 4 vezes");
  });

  test("a API recusa: mostra o erro e continua na página", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const edicao = await editarDaColuna(page, TER_06, "D");
    await page.route("**/tarefas/4", (rota) =>
      rota.request().method() === "PATCH"
        ? rota.fulfill({ status: 422, json: { erros: ["titulo: invalido"] } })
        : rota.continue(),
    );

    await edicao.titulo.fill("Nao vai salvar");
    await edicao.salvar.click();

    await expect(edicao.erro).toHaveText("Não foi possível salvar a tarefa.");
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/4/editar");
    await expect(edicao.titulo).toHaveValue("Nao vai salvar");
  });
});

test.describe("salvar uma ocorrência de série com cada escopo", () => {
  test('"Esta tarefa" muda só a ocorrência, que reabre com o título novo (também pelo endereço)', async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await expect(edicao.data).toHaveValue("2026-10-14");
    await expect(edicao.inicio).toHaveValue("08:00");
    await expect(edicao.repeticao).toHaveValue(TEXTO_AGUA);
    await edicao.titulo.fill("Regar");
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Esta tarefa");
    // Só o que mudou: nem `data` nem `repeticao`.
    expect((await patch).postDataJSON()).toEqual({
      titulo: "Regar",
      escopo: "esta",
      dataOriginal: "2026-10-14",
    });

    await casca.esperarCaminho("/semana/2026/10/14");
    await expect(grade.tarefa(grade.coluna(QUA_14), "Regar")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(SEG_12), AGUA)).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(SEX_16), AGUA)).toHaveCount(1);

    // Aberta pelo endereço (sem o estado da navegação), a ocorrência vem da
    // API. Ir ao mesmo endereço seria um recarregar, que guarda o estado.
    const reaberta = await editarDaColuna(page, QUA_14, "Regar");
    const endereco = page.url();
    await page.goto("about:blank");
    await page.goto(endereco);
    await expect(reaberta.titulo).toHaveValue("Regar");
    await expect(reaberta.data).toHaveValue("2026-10-14");
  });

  const casos: readonly { escopo: NomeEscopo; seg12: string; sex16: string }[] = [
    { escopo: "Esta e as seguintes", seg12: AGUA, sex16: "Regar" },
    { escopo: "Todas as tarefas", seg12: "Regar", sex16: "Regar" },
  ];
  for (const caso of casos) {
    test(`"${caso.escopo}" muda o título onde o escopo alcança`, async ({ page }) => {
      const casca = await entrar(page, "/semana/2026/10/14");
      const grade = new GradeHorarios(page);

      const edicao = await editarDaColuna(page, QUA_14, AGUA);
      await edicao.titulo.fill("Regar");
      await edicao.salvar.click();
      await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher(caso.escopo);

      await casca.esperarCaminho("/semana/2026/10/14");
      await expect(grade.tarefa(grade.coluna(QUA_14), "Regar")).toHaveCount(1);
      await expect(grade.tarefa(grade.coluna(SEG_12), caso.seg12)).toHaveCount(1);
      await expect(grade.tarefa(grade.coluna(SEX_16), caso.sex16)).toHaveCount(1);
    });
  }

});

test.describe("salvar uma ocorrência de série: o que se oferece", () => {
  test("mudar a repetição só oferece dois escopos, e cancelar volta ao formulário sem salvar", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patches = contarPatches(page);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await edicao.escolherRepeticao("Diariamente");
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(2);
    await expect(escopo.opcao("Esta e as seguintes")).toBeChecked();
    await expect(escopo.opcao("Todas as tarefas")).toBeVisible();

    await escopo.cancelar.click();
    await expect(escopo.dialogo).toHaveCount(0);
    await expect(edicao.repeticao).toHaveValue("Diariamente");
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/21/editar");
    expect(patches()).toBe(0);

    await edicao.salvar.click();
    await escopo.escolher("Esta e as seguintes");

    await casca.esperarCaminho("/semana/2026/10/14");
    await expect(grade.tarefa(grade.coluna(SEG_12), AGUA)).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(TER_13), AGUA)).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_15), AGUA)).toHaveCount(1);
    expect(patches()).toBe(1);
  });

  test("mudar só a data oferece os três escopos", async ({ page }) => {
    await entrar(page, "/semana/2026/10/14");
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await edicao.data.fill("2026-10-15");
    await edicao.salvar.click();

    await expect(escopo.opcoes).toHaveCount(3);
    await expect(escopo.opcao("Esta tarefa")).toBeChecked();
  });

  test("sem mudança nenhuma, Salvar não manda nada e volta", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patches = contarPatches(page);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await edicao.salvar.click();

    await casca.esperarCaminho("/semana/2026/10/14");
    await expect(escopo.dialogo).toHaveCount(0);
    expect(patches()).toBe(0);
  });

  test("Personalizar abre com a repetição atual", async ({ page }) => {
    await entrar(page, "/semana/2026/10/14");
    const personalizar = new DialogoPersonalizar(page);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await edicao.escolherRepeticao("Personalizar…");

    await expect(personalizar.intervalo).toHaveValue("1");
    await expect(personalizar.unidade).toHaveValue("semanal");
    for (const dia of ["segunda-feira", "quarta-feira", "sexta-feira"] as const) {
      await expect(personalizar.dia(dia)).toHaveAttribute("aria-pressed", "true");
    }
    await expect(personalizar.dia("terça-feira")).toHaveAttribute("aria-pressed", "false");
    await expect(personalizar.em).toBeChecked();
    await expect(personalizar.dataDoTermino).toHaveValue("2026-10-30");
  });
});

test.describe("converter", () => {
  test("uma avulsa em diária: salva direto e vira série", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    const edicao = await editarDaColuna(page, TER_06, "D");
    await edicao.escolherRepeticao("Diariamente");
    await edicao.salvar.click();

    await casca.esperarCaminho("/semana/2026/10/6");
    for (const dia of [TER_06, QUA_07, QUI_08, SAB_10]) {
      await expect(grade.tarefa(grade.coluna(dia), "D"), dia).toHaveAccessibleName("D, 14:00");
    }
    await grade.tarefa(grade.coluna(QUI_08), "D").click();
    await expect(detalhes.texto("Diariamente")).toBeVisible();
  });

  test('uma diária em avulsa: só "Esta e as seguintes" e "Todas", e com "Todas" fica no início', async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/3");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);

    const edicao = await editarDaColuna(page, SAB_03, "Caminhada");
    await expect(edicao.repeticao).toHaveValue("Diariamente, 4 vezes");
    await edicao.escolherRepeticao(NAO_SE_REPETE);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(2);
    await escopo.escolher("Todas as tarefas");

    await casca.esperarCaminho("/semana/2026/10/3");
    await expect(grade.tarefa(grade.coluna(QUA_30_SET), "Caminhada")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(SEX_02), "Caminhada")).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(SAB_03), "Caminhada")).toHaveCount(0);
    await grade.tarefa(grade.coluna(QUA_30_SET), "Caminhada").click();
    await expect(detalhes.titulo).toHaveText("Caminhada");
    await expect(detalhes.texto("Volta no quarteirao")).toBeVisible();
    await expect(detalhes.texto("Diariamente, 4 vezes")).toHaveCount(0);
  });
});

test.describe("sair sem salvar", () => {
  test("sem mudança, Fechar volta direto; com mudança, pergunta pelo Fechar e pelo voltar do navegador", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    let edicao = await editarDaColuna(page, TER_06, "D");
    await edicao.fechar.click();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(edicao.dialogoDescartar).toHaveCount(0);

    edicao = await editarDaColuna(page, TER_06, "D");
    await edicao.titulo.fill("Mudei");
    await edicao.fechar.click();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.continuarEditando.click();
    await expect(edicao.dialogoDescartar).toHaveCount(0);
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/4/editar");
    await expect(edicao.titulo).toHaveValue("Mudei");

    await page.goBack();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.descartar.click();

    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 14:00");
    await expect(grade.tarefa(grade.main, "Mudei")).toHaveCount(0);
  });
});

test.describe('o "Mais opções" do popover rápido', () => {
  test("leva à página com o que já foi digitado, e a tarefa salva volta à visão de onde veio", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUA_07, 15 * 60 + 40);
    await criacao.titulo.fill("Dentista");
    await criacao.peso.selectOption("7");
    await criacao.descricao.fill("Remarcar");
    await criacao.escolherCategoriaPadrao();
    await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();

    const edicao = new PaginaEdicao(page);
    await expect(page).toHaveURL((url) => url.pathname === "/tarefas/nova");
    await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
    await expect(edicao.titulo).toHaveValue("Dentista");
    await expect(edicao.data).toHaveValue("2026-10-07");
    await expect(edicao.inicio).toHaveValue("15:30");
    await expect(edicao.peso).toHaveValue("7");
    await expect(edicao.descricao).toHaveValue("Remarcar");
    await expect(edicao.repeticao).toHaveValue(NAO_SE_REPETE);

    // O que veio digitado ainda não foi salvo: sair pergunta.
    await edicao.fechar.click();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.continuarEditando.click();

    await edicao.escolherRepeticao("Semanal: cada quarta-feira");
    await edicao.salvar.click();

    await casca.esperarCaminho("/semana/2026/10/7");
    await expect(grade.tarefa(grade.coluna(QUA_07), "Dentista")).toHaveAccessibleName(
      "Dentista, 15:30",
    );
    await casca.abrir("/semana/2026/10/14");
    await expect(grade.tarefa(grade.coluna(QUA_14), "Dentista")).toHaveCount(1);
  });
});
