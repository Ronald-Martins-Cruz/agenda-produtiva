import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import {
  bordaDe,
  contraste,
  coresDe,
  fundoVisivel,
  lerCor,
  lerTokenDaCategoria,
} from "./suporte/cor";
import { GradeHorarios, type Caixa } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PaginaCategorias, type CorDaPaleta } from "./suporte/PaginaCategorias";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// O "Não fiz" na tela (fase 34; escopo v2.1 §1). A API já o grava (fase 33).
// A massa (api/sql/teste/007 a 040) e "hoje" = terça, 06/10/2026, 10:00. As
// tarefas que estes cenários usam, todas do usuário ativo:
// - o exemplo do design §4.1, semana de 04 a 10/10, 18 de 23 pontos (78%):
//   B (seg 05, sem hora, peso 3, pendente, atrasada; Saúde › Atividade
//   física, verde), C (ter 06, sem hora, peso 8, concluída; FAR ›
//   Habilidades sociais, rosa), D (ter 06, 14:00 – 14:30, peso 2, pendente;
//   FAR › Habilidades sociais, rosa) e F (qui 08, sem hora, peso 10,
//   pendente, futura; FAR › Aparência, rosa). O dia 06/10 tem 8 de 10 (80%);
// - seg 12/10: Zeta (sem hora; FAR › Aparência, rosa) e Água nas plantas
//   (08:00, série de seg, qua e sex de 12 a 30/10; Saúde direto, verde), entre
//   as seis do dia; no Mês, a célula mostra quatro e "+2 mais";
// - Plantao (qua 24/06, 23:00 – 07:00; Saúde › Tratamento da dor, verde),
//   em duas partes, na quarta e na quinta.
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const QUA_24_06 = "quarta-feira, 24 de junho de 2026";
const QUI_25_06 = "quinta-feira, 25 de junho de 2026";
const AGUA = "Água nas plantas";

/** A superfície da grade, das células do Mês e da faixa "dia inteiro". */
const NA_GRADE = "var(--background)";
/** A superfície dos popovers (o "+N mais"). */
const NO_POPOVER = "var(--popover)";
type Superficie = typeof NA_GRADE | typeof NO_POPOVER;
/** A cor de texto do tema, a do texto da "Não fiz" (decisões da v2.1). */
const TEXTO_DO_TEMA = "var(--foreground)";
/** Um fundo vazio, computado: o ponto e o quadradinho vazados. */
const VAZIO = "rgba(0, 0, 0, 0)";
/** Contraste mínimo do texto sobre a superfície (WCAG AA). */
const CONTRASTE_MINIMO = 4.5;
/** O minuto do dia das 16:00, onde o arraste solta. */
const AS_16H = 16 * 60;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Abre os detalhes da tarefa, clica em "Não fiz" e espera eles fecharem. */
async function marcarNaoFiz(page: Page, tarefa: Locator): Promise<void> {
  const detalhes = new PopoverDetalhes(page);
  await tarefa.click();
  await detalhes.naoFiz.click();
  await expect(detalhes.dialogo).toHaveCount(0);
}

/**
 * Espera a borda do elemento (os quatro lados) ser a cor da categoria no
 * tema em vigor. As categorias chegam por um pedido próprio, que pode vir
 * depois das tarefas: por isso a leitura se repete até bater.
 */
async function conferirBorda(
  page: Page,
  elemento: Locator,
  cor: CorDaPaleta,
): Promise<void> {
  const { fundo: daCategoria } = await lerTokenDaCategoria(page, cor);
  await expect.poll(async () => (await bordaDe(elemento))?.cor).toBe(daCategoria);
  expect((await bordaDe(elemento))?.largura).toBeGreaterThanOrEqual(1);
}

/**
 * Confere o texto da "Não fiz": o fundo vazio (aparece a superfície onde ela
 * está), o texto na cor de texto do tema, legível sobre a superfície, e sem
 * riscado.
 */
async function conferirTextoDoTema(
  page: Page,
  tarefa: Locator,
  superficie: Superficie,
): Promise<void> {
  const [fundo, texto] = await Promise.all([
    lerCor(page, superficie),
    lerCor(page, TEXTO_DO_TEMA),
  ]);
  expect(await fundoVisivel(tarefa)).toBe(fundo);
  const cores = await coresDe(tarefa);
  expect(cores.texto).toBe(texto);
  expect(contraste(cores.texto, fundo)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
  expect(
    await tarefa.evaluate((el) => getComputedStyle(el).textDecorationLine),
  ).toBe("none");
}

/** A "Não fiz" em contorno: a borda na cor da categoria e o texto do tema. */
async function conferirContorno(
  page: Page,
  tarefa: Locator,
  cor: CorDaPaleta,
  superficie: Superficie,
): Promise<void> {
  await conferirBorda(page, tarefa, cor);
  await conferirTextoDoTema(page, tarefa, superficie);
}

/** O ponto (ou o quadradinho) vazado: sem fundo, com a borda na cor. */
async function conferirVazado(
  page: Page,
  ponto: Locator,
  cor: CorDaPaleta,
): Promise<void> {
  await conferirBorda(page, ponto, cor);
  expect((await coresDe(ponto)).fundo).toBe(VAZIO);
}

async function caixaDe(elemento: Locator): Promise<Caixa> {
  const caixa = await elemento.boundingBox();
  if (caixa === null) {
    throw new Error("O elemento não está visível na página.");
  }
  return caixa;
}

/**
 * Confere o ✕ da "Não fiz": na cor do texto da tarefa, antes do título e,
 * se `depoisDe` vier (a hora, no Mês), depois dele.
 */
async function conferirMarca(
  tarefa: Locator,
  marca: Locator,
  titulo: string,
  depoisDe?: Locator,
): Promise<void> {
  await expect(marca).toBeVisible();
  const [daMarca, doTitulo] = await Promise.all([
    caixaDe(marca),
    caixaDe(tarefa.getByText(titulo, { exact: true })),
  ]);
  expect(daMarca.x + daMarca.width).toBeLessThanOrEqual(doTitulo.x);
  if (depoisDe !== undefined) {
    const anterior = await caixaDe(depoisDe);
    expect(daMarca.x).toBeGreaterThanOrEqual(anterior.x + anterior.width);
  }
  expect((await coresDe(marca)).texto).toBe((await coresDe(tarefa)).texto);
}

/**
 * Um cenário rodado duas vezes, com o sistema no tema claro e no escuro: os
 * tokens da paleta e das superfícies são outros em cada um.
 */
function nosDoisTemas(
  titulo: string,
  corpo: (page: Page) => Promise<void>,
): void {
  for (const tema of ["light", "dark"] as const) {
    test.describe(`com o sistema em ${tema}`, () => {
      test.use({ colorScheme: tema });
      test(titulo, async ({ page }) => {
        await corpo(page);
      });
    });
  }
}

// A aparência em contorno (design §6).
nosDoisTemas(
  "a pendente de hoje marcada \"Não fiz\" fica em contorno no Dia, na Semana e no Mês, com o ✕ antes do título e sem riscado",
  async (page) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await marcarNaoFiz(page, d);

    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await conferirContorno(page, d, "rosa", NA_GRADE);
    await conferirMarca(d, grade.marcaNaoFiz(d), "D");

    await casca.abrir("/dia/2026/10/6");
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await conferirContorno(page, d, "rosa", NA_GRADE);
    await conferirMarca(d, grade.marcaNaoFiz(d), "D");

    await casca.abrir("/mes/2026/10/6");
    const mes = new GradeMensal(page);
    const noMes = mes.tarefa(mes.celula(TER_06), "D");
    await expect(noMes).toHaveAccessibleName("D, 14:00, não feita");
    // Fora do hover, que pinta o fundo da linha com hora.
    await page.mouse.move(0, 0);
    await conferirVazado(page, mes.pontoDaCor(noMes), "rosa");
    await conferirTextoDoTema(page, noMes, NA_GRADE);
    await conferirMarca(
      noMes,
      mes.marcaNaoFiz(noMes),
      "D",
      noMes.getByText("14:00", { exact: true }),
    );
  },
);

nosDoisTemas(
  "a de dia inteiro e as duas partes da meia-noite também ficam em contorno",
  async (page) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const b = grade.tarefa(grade.diaInteiro(SEG_05), "B");

    await marcarNaoFiz(page, b);

    await expect(b).toHaveAccessibleName("B, não feita");
    await conferirContorno(page, b, "verde", NA_GRADE);
    await conferirMarca(b, grade.marcaNaoFiz(b), "B");

    await casca.abrir("/semana/2026/6/24");
    const noite = grade.tarefa(grade.coluna(QUA_24_06), "Plantao");
    const manha = grade.tarefa(grade.coluna(QUI_25_06), "Plantao");
    await marcarNaoFiz(page, noite);

    for (const parte of [noite, manha]) {
      await expect(parte).toHaveAccessibleName("Plantao, 23:00, não feita");
      await conferirContorno(page, parte, "verde", NA_GRADE);
      await conferirMarca(parte, grade.marcaNaoFiz(parte), "Plantao");
    }
  },
);

nosDoisTemas(
  "no Mês e no +N mais, a sem hora fica em contorno e a com hora troca o ponto cheio pelo vazado",
  async (page) => {
    const casca = await entrar(page, "/dia/2026/10/12");
    const grade = new GradeHorarios(page);
    await marcarNaoFiz(page, grade.tarefa(grade.diaInteiro(SEG_12), "Zeta"));
    const agua = grade.tarefa(grade.coluna(SEG_12), AGUA);
    await marcarNaoFiz(page, agua);
    await expect(agua).toHaveAccessibleName(`${AGUA}, 08:00, não feita`);

    await casca.abrir("/mes/2026/10/6");
    const mes = new GradeMensal(page);
    const b = mes.tarefa(mes.celula(SEG_05), "B");
    await marcarNaoFiz(page, b);
    await expect(b).toHaveAccessibleName("B, não feita");
    await page.mouse.move(0, 0);
    await conferirContorno(page, b, "verde", NA_GRADE);
    await conferirMarca(b, mes.marcaNaoFiz(b), "B");

    await mes.mais(mes.celula(SEG_12)).click();
    const popover = mes.popoverDoDia(SEG_12);
    await page.mouse.move(0, 0);
    const zeta = mes.tarefa(popover, "Zeta");
    await expect(zeta).toHaveAccessibleName("Zeta, não feita");
    await conferirContorno(page, zeta, "rosa", NO_POPOVER);
    await conferirMarca(zeta, mes.marcaNaoFiz(zeta), "Zeta");

    const aguaNoPopover = mes.tarefa(popover, AGUA);
    await expect(aguaNoPopover).toHaveAccessibleName(`${AGUA}, 08:00, não feita`);
    await conferirVazado(page, mes.pontoDaCor(aguaNoPopover), "verde");
    await conferirTextoDoTema(page, aguaNoPopover, NO_POPOVER);
    await conferirMarca(
      aguaNoPopover,
      mes.marcaNaoFiz(aguaNoPopover),
      AGUA,
      aguaNoPopover.getByText("08:00", { exact: true }),
    );
  },
);

nosDoisTemas("o bloco que anda no arraste mantém o contorno", async (page) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");
  await marcarNaoFiz(page, d);
  await conferirContorno(page, d, "rosa", NA_GRADE);

  await arrastar(page, grade.pega(d), await grade.noHorario(QUA_07, AS_16H), {
    antesDeSoltar: async () => {
      await expect(grade.fantasmaDoArraste).toBeVisible();
      await conferirContorno(page, grade.fantasmaDoArraste, "rosa", NA_GRADE);
      await page.keyboard.press("Escape");
    },
  });

  await expect(grade.fantasmaDoArraste).toHaveCount(0);
  await expect(d).toHaveAccessibleName("D, 14:00, não feita");

  // Solta de verdade, com o PATCH preso: o bloco já no destino (o otimista)
  // também fica em contorno.
  const patch = await segurarResposta(page, "**/tarefas/4", "PATCH");
  await arrastar(page, grade.pega(d), await grade.noHorario(QUA_07, AS_16H));
  await patch.pedido;
  const movida = grade.tarefa(grade.coluna(QUA_07), "D");
  await expect(movida).toHaveAccessibleName("D, 16:00, não feita");
  await conferirContorno(page, movida, "rosa", NA_GRADE);
  patch.liberar();
  await expect(new AvisoDesfazer(page).aviso).toContainText("Tarefa movida");
  await expect(movida).toHaveAccessibleName("D, 16:00, não feita");
});

nosDoisTemas(
  "o texto e o ✕ da \"Não fiz\" têm contraste de 4,5:1 ou mais sobre a superfície, também na categoria amarela",
  async (page) => {
    // O amarelo do tema claro, como texto sobre o branco, daria cerca de
    // 1,7:1: o texto fica na cor de texto do tema (decisões da v2.1).
    const casca = await entrar(page, "/semana/2026/10/6");
    await casca.gaveta.link("Categorias").click();
    const pagina = new PaginaCategorias(page);
    await pagina.acao("FAR", "Trocar a cor");
    await pagina.dialogo.cor("Amarelo").click();
    await pagina.dialogo.salvarEFechar();
    await casca.gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");

    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await marcarNaoFiz(page, d);
    await conferirContorno(page, d, "amarelo", NA_GRADE);
    await conferirMarca(d, grade.marcaNaoFiz(d), "D");

    await casca.abrir("/dia/2026/10/12");
    await marcarNaoFiz(page, grade.tarefa(grade.diaInteiro(SEG_12), "Zeta"));
    await casca.abrir("/mes/2026/10/12");
    const mes = new GradeMensal(page);
    await mes.mais(mes.celula(SEG_12)).click();
    await page.mouse.move(0, 0);
    const zeta = mes.tarefa(mes.popoverDoDia(SEG_12), "Zeta");
    await conferirContorno(page, zeta, "amarelo", NO_POPOVER);
    await conferirMarca(zeta, mes.marcaNaoFiz(zeta), "Zeta");
  },
);

test("antes de as categorias chegarem, a borda da \"Não fiz\" fica na cor neutra", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");
  await marcarNaoFiz(page, d);
  await conferirContorno(page, d, "rosa", NA_GRADE);

  const categorias = await segurarResposta(page, "**/categorias", "GET");
  await page.reload();
  await categorias.pedido;
  await expect(d).toHaveAccessibleName("D, 14:00, não feita");
  const neutra = await lerCor(page, "var(--tarefa)");
  expect((await bordaDe(d))?.cor).toBe(neutra);
  await conferirTextoDoTema(page, d, NA_GRADE);

  categorias.liberar();
  await conferirContorno(page, d, "rosa", NA_GRADE);
});

test.describe("os detalhes", () => {
  test("a pendente e a concluída têm \"Não fiz\" ao lado da conclusão; a \"Não fiz\" diz \"Não fiz\", com o ✕ e o quadradinho vazado, e tem \"Desmarcar 'Não fiz'\" e \"Marcar como concluída\"", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await d.click();
    await expect(detalhes.naoFiz).toBeVisible();
    const [doNaoFiz, daConclusao] = await Promise.all([
      caixaDe(detalhes.naoFiz),
      caixaDe(detalhes.concluir),
    ]);
    expect(doNaoFiz.x + doNaoFiz.width).toBeLessThanOrEqual(daConclusao.x);
    expect(doNaoFiz.y).toBe(daConclusao.y);
    await expect(detalhes.desmarcarNaoFiz).toHaveCount(0);
    await expect(detalhes.marcaNaoFiz).toHaveCount(0);
    await page.keyboard.press("Escape");

    await grade.tarefa(grade.diaInteiro(TER_06), "C").click();
    await expect(detalhes.titulo).toHaveText("C");
    await expect(detalhes.naoFiz).toBeVisible();
    await expect(detalhes.desmarcar).toBeVisible();
    await page.keyboard.press("Escape");

    await marcarNaoFiz(page, d);
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await d.click();

    await expect(detalhes.texto("Não fiz")).toBeVisible();
    await expect(detalhes.marcaNaoFiz).toBeVisible();
    const [daMarca, doTexto] = await Promise.all([
      caixaDe(detalhes.marcaNaoFiz),
      caixaDe(detalhes.texto("Não fiz")),
    ]);
    expect(daMarca.x + daMarca.width).toBeLessThanOrEqual(doTexto.x);
    await expect(detalhes.desmarcarNaoFiz).toBeVisible();
    await expect(detalhes.concluir).toBeVisible();
    await expect(detalhes.naoFiz).toHaveCount(0);
    await expect(detalhes.desmarcar).toHaveCount(0);
    await conferirVazado(page, detalhes.quadradinhoDaTarefa, "rosa");
    expect(
      await detalhes.titulo.evaluate((el) => getComputedStyle(el).textDecorationLine),
    ).toBe("none");
  });

  test("numa repetida, o \"Não fiz\" vale só para a ocorrência, sem perguntar o escopo", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/12");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const segunda = grade.tarefa(grade.coluna(SEG_12), AGUA);

    await marcarNaoFiz(page, segunda);

    await expect(segunda).toHaveAccessibleName(`${AGUA}, 08:00, não feita`);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUA_14), AGUA)).toHaveAccessibleName(
      `${AGUA}, 08:00`,
    );
    await expect(grade.tarefa(grade.coluna(SEX_16), AGUA)).toHaveAccessibleName(
      `${AGUA}, 08:00`,
    );

    await segunda.click();
    await detalhes.desmarcarNaoFiz.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(segunda).toHaveAccessibleName(`${AGUA}, 08:00`);
  });
});

test.describe("a produtividade", () => {
  test("a futura F marcada \"Não fiz\" passa a contar e leva a semana de 78% a 54%; a B, atrasada, já contava", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(produtividade.indicador).toHaveText("78%");

    const b = grade.tarefa(grade.diaInteiro(SEG_05), "B");
    await marcarNaoFiz(page, b);
    await expect(b).toHaveAccessibleName("B, não feita");
    await expect(produtividade.indicador).toHaveText("78%");
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");

    const f = grade.tarefa(grade.diaInteiro(QUI_08), "F");
    await marcarNaoFiz(page, f);
    await expect(f).toHaveAccessibleName("F, não feita");
    // 18 de 33 pontos: 54,5%, arredondado para baixo (design §4.1).
    await expect(produtividade.indicador).toHaveText("54%");
    await expect(produtividade.percentualDoPainel).toHaveText("54%");
    await expect(produtividade.pontosDoPainel).toHaveText("18 de 33 pontos");
  });

  test("o % do dia atualiza na hora: a C, concluída, marcada \"Não fiz\" leva o dia de 80% a 0%", async ({
    page,
  }) => {
    // No Mês, a célula de hoje continua com o % (a carga da fase 36 vai só
    // para o cabeçalho do Dia e da Semana).
    await entrar(page, "/mes/2026/10/6");
    const mes = new GradeMensal(page);
    const avisos = new AvisoDesfazer(page);
    const doDia = new Produtividade(page).doDia(mes.celula(TER_06));
    const c = mes.tarefa(mes.celula(TER_06), "C");
    await expect(doDia).toHaveText("80%");

    await marcarNaoFiz(page, c);
    await expect(c).toHaveAccessibleName("C, não feita");
    // C (8) e D (2) contam, e nenhuma está concluída.
    await expect(doDia).toHaveText("0%");

    await avisos.desfazer.click();
    await expect(c).toHaveAccessibleName("C, concluída");
    await expect(doDia).toHaveText("80%");
  });
});

test.describe("o desfazer", () => {
  test("marcar avisa \"Tarefa marcada como não feita\", desmarcar avisa \"Tarefa marcada como pendente\", e o Desfazer volta cada um", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const avisos = new AvisoDesfazer(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const rosa = await lerTokenDaCategoria(page, "rosa");

    await marcarNaoFiz(page, d);
    await expect(avisos.aviso).toContainText("Tarefa marcada como não feita");
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");

    await avisos.desfazer.click();
    await expect(avisos.aviso).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect.poll(() => coresDe(d)).toEqual(rosa);

    await marcarNaoFiz(page, d);
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await d.click();
    await detalhes.desmarcarNaoFiz.click();

    await expect(avisos.aviso).toContainText("Tarefa marcada como pendente");
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect.poll(() => coresDe(d)).toEqual(rosa);
    await expect(grade.marcaNaoFiz(d)).toHaveCount(0);

    await avisos.desfazer.click();
    await expect(avisos.aviso).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
  });

  test("concluir uma \"Não fiz\" a deixa riscada, com o aviso da conclusão, e o Desfazer a devolve à \"Não fiz\"", async ({
    page,
  }) => {
    await entrar(page, "/mes/2026/10/6");
    const mes = new GradeMensal(page);
    const detalhes = new PopoverDetalhes(page);
    const avisos = new AvisoDesfazer(page);
    const doDia = new Produtividade(page).doDia(mes.celula(TER_06));
    const d = mes.tarefa(mes.celula(TER_06), "D");

    await marcarNaoFiz(page, d);
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await expect(doDia).toHaveText("80%");

    await d.click();
    await detalhes.concluir.click();

    await expect(avisos.aviso).toContainText("Tarefa concluída");
    await expect(d).toHaveAccessibleName("D, 14:00, concluída");
    expect(await mes.traco(d)).toBe("line-through");
    await expect(mes.marcaNaoFiz(d)).toHaveCount(0);
    await expect(doDia).toHaveText("100%");

    await avisos.desfazer.click();
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    expect(await mes.traco(d)).toBe("none");
    await expect(doDia).toHaveText("80%");
  });

  test("\"Não fiz\" numa concluída tira a conclusão, e o Desfazer a conclui de novo", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const avisos = new AvisoDesfazer(page);
    const produtividade = new Produtividade(page);
    const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
    await expect(c).toHaveAccessibleName("C, concluída");

    await marcarNaoFiz(page, c);

    await expect(avisos.aviso).toContainText("Tarefa marcada como não feita");
    await expect(c).toHaveAccessibleName("C, não feita");
    expect(await grade.traco(c)).toBe("none");
    // 10 de 23 pontos: 43,4%.
    await expect(produtividade.indicador).toHaveText("43%");

    await avisos.desfazer.click();
    await expect(c).toHaveAccessibleName("C, concluída");
    expect(await grade.traco(c)).toBe("line-through");
    await expect(produtividade.indicador).toHaveText("78%");
  });
});
