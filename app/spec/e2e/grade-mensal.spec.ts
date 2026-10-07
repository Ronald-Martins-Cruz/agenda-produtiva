import { expect, test, type Locator } from "@playwright/test";

import { GradeMensal } from "./suporte/GradeMensal";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010, 020 e 030) e "hoje" = terça, 06/10/2026, 10:00.
const DOM_27_SET = "domingo, 27 de setembro de 2026";
const QUA_30_SET = "quarta-feira, 30 de setembro de 2026";
const QUI_01 = "quinta-feira, 1 de outubro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const TER_20 = "terça-feira, 20 de outubro de 2026";
const SAB_31 = "sábado, 31 de outubro de 2026";

/** As 6 tarefas de 12/10, na ordem da API: a sem hora primeiro, depois por hora. */
const TAREFAS_DO_DIA_12 = [
  "Zeta",
  "Água nas plantas, 08:00",
  "Alfa, 08:00",
  "Beta, 08:00",
  "Repetido, 08:30",
  "Repetido, 08:30",
];

/** Confere, na ordem, os nomes acessíveis de uma lista de elementos. */
async function esperarNomes(
  lista: Locator,
  nomes: readonly string[],
): Promise<void> {
  await expect(lista).toHaveCount(nomes.length);
  for (const [indice, nome] of nomes.entries()) {
    await expect(lista.nth(indice)).toHaveAccessibleName(nome);
  }
}

/** O N de um "+N mais". */
async function numeroDoMais(mais: Locator): Promise<number> {
  const texto = (await mais.textContent()) ?? "";
  const n = /^\+(\d+) mais$/.exec(texto.trim())?.[1];
  if (n === undefined) {
    throw new Error(`"+N mais" fora do formato: ${texto}`);
  }
  return Number(n);
}

/**
 * Confere que a célula mostra as primeiras tarefas e "+N mais" com o N certo
 * para a altura dela: tudo o que aparece cabe na lista da célula (a área
 * abaixo do número), e mais uma linha (do mesmo passo entre as linhas) já não
 * caberia nela.
 */
async function esperarNCerto(
  grade: GradeMensal,
  celula: Locator,
  total: number,
): Promise<number> {
  const mais = grade.mais(celula);
  await expect(mais).toHaveCount(1);
  const n = await numeroDoMais(mais);
  const visiveis = grade.tarefasEm(celula);
  await expect(visiveis).toHaveCount(total - n);

  const caixaLista = await grade.caixa(grade.listaDoDia(celula));
  const caixaMais = await grade.caixa(mais);
  const fimDaLista = caixaLista.y + caixaLista.height;
  const fimDoMais = caixaMais.y + caixaMais.height;
  expect(fimDoMais).toBeLessThanOrEqual(fimDaLista);

  const primeira = await grade.caixa(visiveis.nth(0));
  const segunda = await grade.caixa(
    total - n > 1 ? visiveis.nth(1) : mais,
  );
  const passo = segunda.y - primeira.y;
  expect(passo).toBeGreaterThan(0);
  expect(fimDoMais + passo).toBeGreaterThan(fimDaLista);
  return n;
}

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("outubro de 2026 tem 5 semanas, de 27/09 a 31/10, com os dias de setembro esmaecidos e hoje destacado", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/10/6");
  const grade = new GradeMensal(page);

  await expect(grade.celulas).toHaveCount(35);
  await expect(grade.celulas.first()).toHaveAccessibleName(DOM_27_SET);
  await expect(grade.celulas.last()).toHaveAccessibleName(SAB_31);

  // Cada célula é um alvo com o nome e a data (o arraste da fase 14).
  await expect(grade.celula(SEG_12)).toHaveAttribute("data-data", "2026-10-12");
  await expect(grade.celula(DOM_27_SET)).toHaveAttribute(
    "data-data",
    "2026-09-27",
  );

  // Os dias de setembro ficam esmaecidos; os de outubro, não.
  const doMes = await grade.contrasteDoNumero(QUI_01);
  expect(await grade.contrasteDoNumero(SAB_31)).toBeCloseTo(doMes, 1);
  for (const vizinho of [DOM_27_SET, QUA_30_SET]) {
    expect(await grade.contrasteDoNumero(vizinho)).toBeLessThan(doMes);
  }

  // Hoje: uma célula só, com o número num círculo preenchido.
  await expect(grade.celulaDeHoje).toHaveCount(1);
  await expect(grade.celulaDeHoje).toHaveAccessibleName(TER_06);
  await expect(grade.numeroDoDia(grade.celulaDeHoje, TER_06)).not.toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(grade.numeroDoDia(grade.celula(SEG_05), SEG_05)).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
});

test("agosto de 2026 tem 6 semanas, de 26/07 a 05/09, com os vizinhos dos dois lados esmaecidos", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/8/12");
  const grade = new GradeMensal(page);

  await expect(grade.celulas).toHaveCount(42);
  await expect(grade.celulas.first()).toHaveAccessibleName(
    "domingo, 26 de julho de 2026",
  );
  await expect(grade.celulas.last()).toHaveAccessibleName(
    "sábado, 5 de setembro de 2026",
  );
  const doMes = await grade.contrasteDoNumero("sábado, 1 de agosto de 2026");
  for (const vizinho of [
    "domingo, 26 de julho de 2026",
    "sábado, 5 de setembro de 2026",
  ]) {
    expect(await grade.contrasteDoNumero(vizinho)).toBeLessThan(doMes);
  }
  await expect(grade.celulaDeHoje).toHaveCount(0);

  const quarta = grade.celula("quarta-feira, 12 de agosto de 2026");
  await expect(
    grade.tarefa(
      quarta,
      "Revisar o contrato de aluguel com a imobiliaria antes da renovacao",
    ),
  ).toHaveAccessibleName(
    "Revisar o contrato de aluguel com a imobiliaria antes da renovacao, 09:00",
  );
});

test("fevereiro de 2026, que caberia em 4 semanas, mostra 5, até 07/03", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/2/10");
  const grade = new GradeMensal(page);

  await expect(grade.celulas).toHaveCount(35);
  await expect(grade.celulas.first()).toHaveAccessibleName(
    "domingo, 1 de fevereiro de 2026",
  );
  await expect(grade.celulas.last()).toHaveAccessibleName(
    "sábado, 7 de março de 2026",
  );
});

test("as tarefas aparecem no dia certo, as sem hora antes das com hora, com a hora antes do título, e as concluídas riscadas", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/10/6");
  const grade = new GradeMensal(page);

  // A grade inteira é carregada, inclusive os dias de setembro que aparecem.
  await expect(grade.tarefasEm(grade.celula(QUA_30_SET))).toHaveText([
    "Ultima de setembro",
  ]);

  // Na terça 06/10, C (sem hora) vem antes de D (14:00).
  const terca = grade.celula(TER_06);
  const tarefasDaTerca = grade.tarefasEm(terca);
  await expect(tarefasDaTerca).toHaveCount(2);
  await expect(tarefasDaTerca.nth(0)).toHaveAccessibleName("C, concluída");
  await expect(tarefasDaTerca.nth(1)).toHaveAccessibleName("D, 14:00");
  await expect(tarefasDaTerca.nth(1)).toHaveText("14:00 D");
  await expect(grade.mais(terca)).toHaveCount(0);

  // Em 02/10, por hora: as duas Caminhadas das 07:00 e a reunião das 10:00.
  await esperarNomes(grade.tarefasEm(grade.celula(SEX_02)), [
    "Caminhada, 07:00",
    "Caminhada, 07:00, concluída",
    "Reuniao com a equipe, 10:00",
  ]);
  await expect(grade.tarefasEm(grade.celula(SEX_02)).nth(2)).toHaveText(
    "10:00 Reuniao com a equipe",
  );
  await esperarNomes(grade.tarefasEm(grade.celula(DOM_04)), [
    "A, concluída",
  ]);
  await expect(grade.tarefasEm(grade.celula(QUI_15))).toHaveCount(0);

  const concluidas = [
    grade.tarefa(grade.celula(DOM_04), "A"),
    grade.tarefa(terca, "C"),
    grade.tarefasEm(grade.celula(SEX_02)).nth(1),
    grade.tarefa(grade.celula(TER_20), "Entregar o relatorio"),
  ];
  for (const tarefa of concluidas) {
    await expect(tarefa).toHaveAccessibleName(/, concluída$/);
    expect(await grade.traco(tarefa)).toContain("line-through");
  }
  const pendentes = [
    grade.tarefa(grade.celula(SEG_05), "B"),
    grade.tarefa(terca, "D"),
    grade.tarefasEm(grade.celula(SEX_02)).nth(0),
  ];
  for (const tarefa of pendentes) {
    await expect(tarefa).not.toHaveAccessibleName(/, concluída$/);
    expect(await grade.traco(tarefa)).not.toContain("line-through");
  }
});

test("um dia cheio mostra \"+N mais\" com o N certo para a janela de 1440 × 900, e ele abre um popover com o dia inteiro", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/10/6");
  const grade = new GradeMensal(page);
  const celula = grade.celula(SEG_12);

  const n = await esperarNCerto(grade, celula, TAREFAS_DO_DIA_12.length);
  expect(n).toBe(2);
  await esperarNomes(grade.tarefasEm(celula), TAREFAS_DO_DIA_12.slice(0, 4));
  // Os dias com poucas tarefas mostram todas, sem "+N mais".
  await expect(grade.mais(grade.grade)).toHaveCount(1);

  await grade.mais(celula).click();
  const popover = grade.popoverDoDia(SEG_12);
  await expect(popover).toBeVisible();
  await esperarNomes(grade.tarefasEm(popover), TAREFAS_DO_DIA_12);
  await expect(grade.numeroDoDia(popover, SEG_12)).toHaveText("12");

  // Esc fecha.
  await page.keyboard.press("Escape");
  await expect(grade.popover).toHaveCount(0);

  // O clique fora também (com o relógio parado, depois de um runFor).
  await grade.mais(celula).click();
  await expect(popover).toBeVisible();
  await page.clock.runFor(1);
  await page.getByRole("heading", { level: 1 }).click();
  await expect(grade.popover).toHaveCount(0);

  // E o Fechar.
  await grade.mais(celula).click();
  await expect(popover).toBeVisible();
  await grade.fechar(popover).click();
  await expect(grade.popover).toHaveCount(0);
});

test("mudar o tamanho da janela muda o N do \"+N mais\"", async ({ page }) => {
  await entrar(page, "/mes/2026/10/6");
  const grade = new GradeMensal(page);
  const celula = grade.celula(SEG_12);
  const total = TAREFAS_DO_DIA_12.length;

  expect(await esperarNCerto(grade, celula, total)).toBe(2);

  await page.setViewportSize({ width: 1440, height: 700 });
  await expect(grade.mais(celula)).not.toHaveText("+2 mais");
  expect(await esperarNCerto(grade, celula, total)).toBe(4);

  // Numa janela alta, as 6 cabem, e o "+N mais" some.
  await page.setViewportSize({ width: 1440, height: 1100 });
  await expect(grade.mais(celula)).toHaveCount(0);
  await esperarNomes(grade.tarefasEm(celula), TAREFAS_DO_DIA_12);
});

test("o número do dia leva à visão Dia, na célula e no popover", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/2026/10/6");
  const grade = new GradeMensal(page);

  await grade.numeroDoDia(grade.celula(QUI_15), QUI_15).click();
  await casca.esperarCaminho("/dia/2026/10/15");

  await page.goBack();
  await casca.esperarCaminho("/mes/2026/10/6");
  await grade.numeroDoDia(grade.celula(DOM_27_SET), DOM_27_SET).click();
  await casca.esperarCaminho("/dia/2026/9/27");

  await page.goBack();
  await grade.mais(grade.celula(SEG_12)).click();
  await grade.numeroDoDia(grade.popoverDoDia(SEG_12), SEG_12).click();
  await casca.esperarCaminho("/dia/2026/10/12");
});
