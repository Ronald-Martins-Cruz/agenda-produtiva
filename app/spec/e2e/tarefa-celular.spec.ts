import { expect, test, type Locator, type Page } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao, PERSONALIZAR } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// As janelas da tarefa no celular (escopo v3 §4), no Pixel 7: abaixo de
// 1024 px, a criação, os detalhes e o popover do bloco agrupado sobem pela
// base da tela, na largura toda, com o mesmo conteúdo e os mesmos nomes dos
// popovers; a página de edição e os diálogos cabem na largura; e o aviso de
// desfazer fica na base, de lado a lado, por cima das folhas. A massa
// (api/sql/teste/010, 020 e 060) e "hoje" = terça, 06/10/2026, 10:00:
// - D (id 4): avulsa, ter 06/10, 14:00 – 14:30, pendente;
// - Água nas plantas (id 21): seg, qua e sex às 08:00, de 12 a 30/10;
// - ter 19/05/2026: Alongar 06:00, Vitaminas 06:15 e Meditar 06:25, de
//   Saúde, no bloco agrupado "Alongar + Vitaminas + Meditar, 06:00".
// Cada cenário começa da massa, e o arquivo a devolve no fim.
test.use(CELULAR);

const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const TER_19_MAI = "terça-feira, 19 de maio de 2026";
const AGUA = "Água nas plantas";
const ROTINA = ["Alongar", "Vitaminas", "Meditar"] as const;
/** Um horário vazio de 06/10, no trecho que começa às 11:00. */
const ONZE_E_DEZ = 11 * 60 + 10;
/** A folha não passa de 90 % da altura da tela (decisões da v3). */
const ALTURA_MAXIMA_DA_FOLHA = 0.9;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

function tela(page: Page): { width: number; height: number } {
  const tamanho = page.viewportSize();
  if (tamanho === null) {
    throw new Error("a página não tem janela");
  }
  return tamanho;
}

/** Espera o elemento terminar de entrar (a folha sobe pela base, animada). */
async function esperarAnimacoes(alvo: Locator): Promise<void> {
  await alvo.evaluate((elemento) =>
    Promise.all(elemento.getAnimations().map((animacao) => animacao.finished)).then(
      () => undefined,
    ),
  );
}

/**
 * A janela é uma folha pela base: a caixa encosta na base da tela, vai de
 * uma borda à outra e não passa de 90 % da altura.
 */
async function conferirFolhaNaBase(page: Page, janela: Locator): Promise<void> {
  await expect(janela).toBeVisible();
  await esperarAnimacoes(janela);
  const caixa = await caixaDe(janela);
  const { width, height } = tela(page);
  expect(caixa.x, "a folha começa na borda esquerda").toBeCloseTo(0, 0);
  expect(caixa.width, "a folha vai de lado a lado").toBeCloseTo(width, 0);
  expect(caixa.y + caixa.height, "a folha encosta na base").toBeCloseTo(height, 0);
  expect(caixa.height).toBeLessThanOrEqual(height * ALTURA_MAXIMA_DA_FOLHA + 1);
}

/**
 * O elemento cabe na largura da tela: a caixa fica entre as bordas, e nada
 * dentro dele rola na horizontal (a página de edição rola por dentro do
 * `main`, então a conferência do documento não basta).
 */
async function conferirQueCabe(page: Page, alvo: Locator): Promise<void> {
  await expect(alvo).toBeVisible();
  await esperarAnimacoes(alvo);
  const caixa = await caixaDe(alvo);
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(tela(page).width + 0.5);
  const { largura, visivel } = await alvo.evaluate((elemento) => ({
    largura: elemento.scrollWidth,
    visivel: elemento.clientWidth,
  }));
  expect(
    largura,
    `rola na horizontal por dentro: ${String(largura)} px em ${String(visivel)} px`,
  ).toBeLessThanOrEqual(visivel);
  await semRolagemHorizontal(page);
}

/**
 * O aviso do canto está na base, de lado a lado, com a mesma margem nos dois
 * lados e na base.
 */
async function conferirAvisoNaBase(page: Page, aviso: Locator): Promise<void> {
  await expect(aviso).toBeVisible();
  const caixa = await caixaDe(aviso);
  const { width, height } = tela(page);
  const direita = width - (caixa.x + caixa.width);
  const embaixo = height - (caixa.y + caixa.height);
  expect(caixa.x, "margem da esquerda").toBeGreaterThan(0);
  expect(caixa.x, "margem da esquerda").toBeLessThanOrEqual(16);
  expect(Math.abs(direita - caixa.x), "as duas margens são iguais").toBeLessThanOrEqual(1);
  expect(embaixo, "margem da base").toBeGreaterThan(0);
  expect(embaixo, "margem da base").toBeLessThanOrEqual(16);
}

/**
 * A janela continua aberta. `toBeVisible` não basta: a folha que fecha
 * continua visível durante a animação de saída, com `data-state="closed"`.
 */
async function conferirAberta(janela: Locator): Promise<void> {
  await expect(janela).toHaveAttribute("data-state", "open");
}

/** O toque no meio do elemento chega a ele (nada o cobre). */
async function porCima(alvo: Locator): Promise<boolean> {
  return alvo.evaluate((elemento) => {
    const caixa = elemento.getBoundingClientRect();
    const tocado = document.elementFromPoint(
      caixa.x + caixa.width / 2,
      caixa.y + caixa.height / 2,
    );
    return tocado !== null && elemento.contains(tocado);
  });
}

/**
 * Toca no fundo escurecido, acima da folha. Com o relógio parado, o Radix só
 * ouve o toque fora depois de o relógio andar (ele se arma num `setTimeout`).
 */
async function tocarAcimaDaFolha(page: Page, folha: Locator): Promise<void> {
  const caixa = await caixaDe(folha);
  await page.clock.runFor(1);
  await page.touchscreen.tap(caixa.width / 2, caixa.y / 2);
}

/** O fantasma da criação na grade, achado também atrás da folha (modal). */
function fantasmaAtras(page: Page): Locator {
  return page.getByRole("img", { name: /^Nova tarefa: /, includeHidden: true });
}

/** A folha do grupo da rotina, achada também atrás de outra folha (modal). */
function folhaDoGrupoAtras(page: Page): Locator {
  return page.getByRole("dialog", {
    name: /^Alongar \+ Vitaminas \+ Meditar, /,
    includeHidden: true,
  });
}

test.describe("a criação no celular", () => {
  test("o toque num horário vazio do Dia abre \"Nova tarefa\" pela base, com o fantasma na grade atrás; o título, a categoria pelo campo e Salvar põem a tarefa na grade", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.tocarNoHorario(TER_06, ONZE_E_DEZ);

    await conferirFolhaNaBase(page, criacao.dialogo);
    await expect(criacao.titulo).toBeFocused();
    await expect(criacao.inicio).toHaveValue("11:00");
    await expect(fantasmaAtras(page)).toHaveCount(1);
    await semRolagemHorizontal(page);

    await criacao.titulo.fill("Consulta");
    await criacao.categoria.campo.tap();
    await criacao.categoria.filtro.fill("alim");
    await expect(criacao.categoria.opcoes).toHaveCount(1);
    await conferirQueCabe(page, criacao.categoria.lista);
    await criacao.categoria.opcao("Saúde › Alimentação").tap();
    await expect(criacao.categoria.lista).toHaveCount(0);
    await expect(criacao.categoria.campo).toHaveText("Saúde › Alimentação");

    await criacao.salvar.tap();

    await expect(criacao.dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(TER_06), "Consulta")).toHaveAccessibleName(
      "Consulta, 11:00",
    );
  });

  test("\"Mais opções\" da folha leva à página nova com o que foi digitado, e a página cabe na largura", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const criacao = new PopoverCriacao(page);
    const edicao = new PaginaEdicao(page);

    await new GradeHorarios(page).tocarNoHorario(TER_06, ONZE_E_DEZ);
    await conferirFolhaNaBase(page, criacao.dialogo);
    await criacao.titulo.fill("Dentista");
    await criacao.maisOpcoes.tap();

    await expect(page).toHaveURL(/\/tarefas\/nova$/);
    await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
    await expect(edicao.titulo).toHaveValue("Dentista");
    await expect(edicao.data).toHaveValue("2026-10-06");
    await expect(edicao.inicio).toHaveValue("11:00");
    await expect(edicao.termino).toHaveValue("12:00");
    await conferirQueCabe(page, edicao.pagina);
  });

});

test.describe("a folha no celular", () => {
  test("numa tela baixa, a folha da criação para em 90 % da altura e rola por dentro até o Salvar", async ({
    page,
  }) => {
    // A altura do Pixel 7 deitado.
    await page.setViewportSize({ width: CELULAR.viewport.width, height: 412 });
    await entrar(page, "/dia/2026/10/6");
    const criacao = new PopoverCriacao(page);

    await new GradeHorarios(page).tocarNoHorario(TER_06, ONZE_E_DEZ);

    await conferirFolhaNaBase(page, criacao.dialogo);
    const { altura, conteudo } = await criacao.dialogo.evaluate((folha) => ({
      altura: folha.clientHeight,
      conteudo: folha.scrollHeight,
    }));
    expect(conteudo, "o conteúdo passa da folha, que rola").toBeGreaterThan(altura);
    await criacao.titulo.fill("Consulta");
    await criacao.escolherCategoriaPadrao();
    await criacao.salvar.tap();
    await expect(criacao.dialogo).toHaveCount(0);
  });

  test("Esc fecha a folha da criação, e o toque fora fecha a dos detalhes sem abrir a criação", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tocarNoHorario(TER_06, ONZE_E_DEZ);
    await conferirFolhaNaBase(page, criacao.dialogo);
    await page.keyboard.press("Escape");
    await expect(criacao.dialogo).toHaveCount(0);
    await expect(fantasmaAtras(page)).toHaveCount(0);

    await grade.tarefa(grade.coluna(TER_06), "D").tap();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await tocarAcimaDaFolha(page, detalhes.dialogo);
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(criacao.dialogo).toHaveCount(0);
    await expect(fantasmaAtras(page)).toHaveCount(0);
  });
});

test.describe("os detalhes no celular", () => {
  test("o toque num bloco abre \"Detalhes da tarefa\" pela base; concluir risca a tarefa, e o aviso de desfazer fica na base, de lado a lado; Desfazer a devolve", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const aviso = new AvisoDesfazer(page);
    const coluna = grade.coluna(TER_06);

    await grade.tarefa(coluna, "D").tap();

    await conferirFolhaNaBase(page, detalhes.dialogo);
    await expect(detalhes.titulo).toHaveText("D");
    await semRolagemHorizontal(page);

    await detalhes.concluir.tap();

    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(grade.tarefa(coluna, "D")).toHaveAccessibleName("D, 14:00, concluída");
    await expect(aviso.aviso).toContainText("Tarefa concluída");
    await conferirAvisoNaBase(page, aviso.aviso);

    await aviso.desfazer.tap();

    await expect(aviso.aviso).toHaveCount(0);
    await expect(grade.tarefa(coluna, "D")).toHaveAccessibleName("D, 14:00");
  });

  test("o aviso que já estava na tela fica por cima da folha que abre depois, sem cobrir a linha do Salvar, e Desfazer não fecha a folha", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    // Com a folha aberta, o resto da página fica fora da árvore de
    // acessibilidade, o aviso inclusive.
    const avisoAtras = page.getByRole("alert", { includeHidden: true });

    await grade.tarefa(grade.coluna(TER_06), "D").tap();
    await new PopoverDetalhes(page).concluir.tap();
    await expect(new AvisoDesfazer(page).aviso).toContainText("Tarefa concluída");

    await grade.tocarNoHorario(TER_06, ONZE_E_DEZ);

    await conferirFolhaNaBase(page, criacao.dialogo);
    await conferirAvisoNaBase(page, avisoAtras);
    expect(await porCima(avisoAtras), "o aviso fica por cima da folha").toBe(true);
    // O Salvar, desabilitado, não recebe toque (`pointer-events: none`): a
    // conferência usa o "Mais opções", na mesma linha.
    expect(await porCima(criacao.maisOpcoes), "a linha do Salvar, acima do aviso").toBe(true);

    // Desfazer desfaz e não fecha a folha (o relógio anda para o toque fora valer).
    await page.clock.runFor(1);
    await avisoAtras.getByRole("button", { name: "Desfazer", includeHidden: true }).tap();
    await expect(avisoAtras).toHaveCount(0);
    await conferirAberta(criacao.dialogo);
    await page.keyboard.press("Escape");
    await expect(criacao.dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 14:00");
  });

  test("com o aviso na tela, os botões da base dos detalhes ficam acima dele, e o × do aviso não fecha a folha", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const avisoAtras = page.getByRole("alert", { includeHidden: true });
    const tarefaD = grade.tarefa(grade.coluna(TER_06), "D");

    await grade.tarefa(grade.diaInteiro(TER_06), "C").tap();
    await detalhes.desmarcar.tap();
    await expect(new AvisoDesfazer(page).aviso).toContainText(
      "Tarefa marcada como não concluída",
    );

    await tarefaD.tap();

    await conferirFolhaNaBase(page, detalhes.dialogo);
    expect(await porCima(avisoAtras), "o aviso fica por cima da folha").toBe(true);
    expect(await porCima(detalhes.concluir), "a conclusão, acima do aviso").toBe(true);
    expect(await porCima(detalhes.naoFiz), "o \"Não fiz\", acima do aviso").toBe(true);
    await detalhes.concluir.tap();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(tarefaD).toHaveAccessibleName("D, 14:00, concluída");

    await tarefaD.tap();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await page.clock.runFor(1);
    await avisoAtras.getByRole("button", { name: "Fechar", includeHidden: true }).tap();

    await expect(avisoAtras).toHaveCount(0);
    await conferirAberta(detalhes.dialogo);
  });

});

test.describe("a página de edição e os diálogos no celular", () => {
  test("Editar leva à página de edição, que cabe na largura; mudar o título e Salvar volta ao Dia com o título novo", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const edicao = new PaginaEdicao(page);

    await grade.tarefa(grade.coluna(TER_06), "D").tap();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await detalhes.editar.tap();

    await expect(edicao.pagina).toHaveAccessibleName("Editar tarefa");
    await expect(edicao.titulo).toHaveValue("D");
    await conferirQueCabe(page, edicao.pagina);

    await edicao.titulo.fill("D revisada");
    await edicao.salvar.tap();

    await expect(page).toHaveURL(/\/dia\/2026\/10\/6$/);
    await expect(grade.tarefa(grade.coluna(TER_06), "D revisada")).toHaveAccessibleName(
      "D revisada, 14:00",
    );
  });

  test("excluir uma ocorrência de série pela folha: o diálogo de escopo cabe na largura, e a ocorrência sai", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/14");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const escopo = new DialogoEscopo(page, "Excluir tarefa recorrente");
    const coluna = grade.coluna(QUA_14);

    await grade.tarefa(coluna, AGUA).tap();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await detalhes.excluir.tap();

    await conferirQueCabe(page, escopo.dialogo);
    await escopo.escolher("Esta tarefa");

    await expect(grade.tarefa(coluna, AGUA)).toHaveCount(0);
    await expect(new AvisoDesfazer(page).aviso).toContainText("Tarefa excluída");
  });

  test("a página de uma ocorrência de série, com a repetição longa, cabe na largura, e o Personalizar, o escopo e o descartar também", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/14");
    const grade = new GradeHorarios(page);
    const edicao = new PaginaEdicao(page);
    const personalizar = new DialogoPersonalizar(page);
    const escopo = new DialogoEscopo(page, "Editar tarefa recorrente");

    await grade.tarefa(grade.coluna(QUA_14), AGUA).tap();
    await new PopoverDetalhes(page).editar.tap();
    await expect(edicao.titulo).toHaveValue(AGUA);
    await expect(edicao.repeticao).toHaveValue(
      "Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026",
    );
    await conferirQueCabe(page, edicao.pagina);
    await edicao.termino.fill("01:00");
    await expect(edicao.diaSeguinte).toBeVisible();
    await conferirQueCabe(page, edicao.pagina);

    await edicao.escolherRepeticao(PERSONALIZAR);
    await conferirQueCabe(page, personalizar.dialogo);
    await personalizar.cancelar.tap();
    await expect(personalizar.dialogo).toHaveCount(0);

    await edicao.titulo.fill("Regar");
    await edicao.salvar.tap();
    await conferirQueCabe(page, escopo.dialogo);
    await escopo.cancelar.tap();
    await expect(escopo.dialogo).toHaveCount(0);

    await edicao.fechar.tap();
    await conferirQueCabe(page, edicao.dialogoDescartar);
    await edicao.descartar.tap();
    await expect(page).toHaveURL(/\/dia\/2026\/10\/14$/);
  });
});

test.describe("o bloco agrupado no celular", () => {
  test("o toque no bloco abre a folha com as linhas; o ícone de uma linha alterna a situação, e o aviso fica por cima da folha sem cobrir a última linha; o toque no resto da linha abre os detalhes pela base", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/5/19");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const aviso = new AvisoDesfazer(page);
    await grade.rolarAte("05:00");

    await grade.grupo(grade.coluna(TER_19_MAI), ROTINA).tap();

    const folha = grade.popoverDoGrupo(ROTINA);
    await conferirFolhaNaBase(page, folha);
    // O relógio anda antes de qualquer toque na folha: o Radix só arma o
    // ouvinte do toque fora num `setTimeout`, e um toque dentro dela antes
    // disso deixa a camada achando que o próximo toque também é dentro.
    await page.clock.runFor(1);
    const alongar = grade.tarefa(folha, "Alongar");
    const meditar = grade.tarefa(folha, "Meditar");
    await expect(alongar).toHaveAccessibleName("Alongar, 06:00");
    await expect(grade.tarefa(folha, "Vitaminas")).toHaveAccessibleName("Vitaminas, 06:15");
    await expect(meditar).toHaveAccessibleName("Meditar, 06:25");

    await grade.alternador(alongar).tap();

    await expect(alongar).toHaveAccessibleName("Alongar, 06:00, concluída");
    await expect(folha).toBeVisible();
    await expect(aviso.aviso).toContainText("Tarefa concluída");
    await conferirAvisoNaBase(page, aviso.aviso);
    expect(await porCima(aviso.desfazer), "o aviso fica por cima da folha").toBe(true);

    // A folha abre espaço para o aviso: a última linha fica acima dele.
    expect(
      await porCima(grade.alternador(meditar)),
      "o ícone da última linha, acima do aviso",
    ).toBe(true);
    await grade.alternador(meditar).tap();
    await expect(meditar).toHaveAccessibleName("Meditar, 06:25, concluída");

    // O × do aviso não fecha a folha: com o toque fora armado (acima), ele
    // valeria como toque fora.
    await aviso.fechar.tap();
    await expect(aviso.aviso).toHaveCount(0);
    await conferirAberta(folha);

    await meditar.tap();

    await conferirFolhaNaBase(page, detalhes.dialogo);
    await expect(detalhes.titulo).toHaveText("Meditar");
    // Sob a folha dos detalhes (modal), a do grupo sairia da árvore de
    // acessibilidade sem fechar: a conferência a procura também escondida.
    await expect(folhaDoGrupoAtras(page)).toHaveCount(0);
    // A folha do grupo que saiu devolve o foco ao bloco num `setTimeout`:
    // com o relógio andado, os detalhes continuam abertos.
    await page.clock.runFor(1);
    await conferirAberta(detalhes.dialogo);
  });
});
