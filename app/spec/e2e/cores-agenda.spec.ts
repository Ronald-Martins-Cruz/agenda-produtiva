import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import {
  contraste,
  coresDe,
  lerCor,
  lerTokenDaCategoria,
  type Cores,
} from "./suporte/cor";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PaginaCategorias, type CorDaPaleta } from "./suporte/PaginaCategorias";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A cor da categoria pinta as tarefas da agenda (fase 28). A massa
// (api/sql/teste/007 a 040) dá a cada tarefa do usuário ativo uma categoria
// da lista inicial: Saúde é verde e FAR é rosa, e a subcategoria usa a cor
// da categoria dela. As que estes cenários usam:
// - B (seg 05/10, sem hora, pendente): Saúde › Atividade física (verde);
// - D (ter 06/10, 14:00, pendente): FAR › Habilidades sociais (rosa);
// - A (dom 04/10, sem hora, concluída): Saúde › Tratamento da dor (verde);
// - C (ter 06/10, sem hora, concluída): FAR › Habilidades sociais (rosa);
// - E (qua 07/10, sem hora, concluída): Saúde, direto na categoria (verde);
// - Entregar o relatorio (ter 20/10, 15:00, concluída): FAR › Habilidades
//   sociais (rosa);
// - Fechar o mes (sáb 31/10, sem hora): FAR, direto na categoria (rosa);
// - seg 12/10: Zeta (sem hora, FAR › Aparência, rosa) e Água nas plantas
//   (08:00, série, Saúde direto, verde), entre as seis do dia; no Mês, a
//   célula mostra quatro e "+2 mais";
// - Plantao (qua 24/06, 23:00 – 07:00): Saúde › Tratamento da dor (verde),
//   em duas partes, na quarta e na quinta.
// Os cenários da tela Categorias mudam as categorias: cada cenário começa da
// massa, e o arquivo a devolve no fim.
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const TER_20 = "terça-feira, 20 de outubro de 2026";
const SAB_31 = "sábado, 31 de outubro de 2026";
const QUA_24_06 = "quarta-feira, 24 de junho de 2026";
const QUI_25_06 = "quinta-feira, 25 de junho de 2026";

/** Contraste mínimo do texto sobre o bloco (WCAG AA), também na concluída. */
const CONTRASTE_MINIMO = 4.5;
/**
 * Quanto da cor da categoria fica no fundo da concluída, misturada ao fundo
 * da página (design §6): `color-mix(in srgb, <cor> 25%, var(--background))`.
 */
const PORCENTAGEM_DA_COR_NA_CONCLUIDA = 25;
/** O minuto do dia das 16:00, onde o arraste solta. */
const AS_16H = 16 * 60;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/**
 * Espera o fundo e o texto do elemento serem os tokens da cor no tema em
 * vigor. As categorias chegam por um pedido próprio, que pode vir depois das
 * tarefas: por isso a leitura se repete até bater.
 */
async function esperarCor(
  page: Page,
  elemento: Locator,
  cor: CorDaPaleta,
): Promise<void> {
  const token = await lerTokenDaCategoria(page, cor);
  await expect.poll(() => coresDe(elemento)).toEqual(token);
}

/** Espera o fundo do elemento (um ponto, uma amostra) ser o token da cor. */
async function esperarFundo(
  page: Page,
  elemento: Locator,
  cor: CorDaPaleta,
): Promise<void> {
  const { fundo } = await lerTokenDaCategoria(page, cor);
  await expect.poll(async () => (await coresDe(elemento)).fundo).toBe(fundo);
}

/**
 * Confere a concluída: espera a cor da categoria esmaecida pela fórmula do
 * design §6, confere que ela fica mais perto do fundo da página que o token
 * (sem ser ele) e que o texto é legível sobre ela, e devolve as cores, para
 * comparar uma concluída com outra.
 */
async function conferirEsmaecida(
  page: Page,
  elemento: Locator,
  cor: CorDaPaleta,
): Promise<Cores> {
  const [token, fundoDaPagina, esmaecida] = await Promise.all([
    lerTokenDaCategoria(page, cor),
    lerCor(page, "var(--background)"),
    lerCor(
      page,
      `color-mix(in srgb, var(--categoria-${cor}) ${String(PORCENTAGEM_DA_COR_NA_CONCLUIDA)}%, var(--background))`,
    ),
  ]);
  // A cor exata da fórmula: a neutra da concluída também passaria nas
  // comparações abaixo, antes de as categorias chegarem.
  await expect
    .poll(async () => (await coresDe(elemento)).fundo)
    .toBe(esmaecida);
  const cores = await coresDe(elemento);
  expect(cores.fundo).not.toBe(token.fundo);
  expect(contraste(cores.fundo, fundoDaPagina)).toBeLessThan(
    contraste(token.fundo, fundoDaPagina),
  );
  expect(contraste(cores.texto, cores.fundo)).toBeGreaterThanOrEqual(
    CONTRASTE_MINIMO,
  );
  return cores;
}

/**
 * Um cenário rodado duas vezes, com o sistema no tema claro e no escuro: os
 * tokens da paleta são outros em cada um.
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

nosDoisTemas(
  "no Dia e na Semana, o bloco com hora e a tarefa de dia inteiro têm a cor da categoria",
  async (page) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    // As subcategorias, com a cor da categoria delas.
    await esperarCor(page, grade.tarefa(grade.coluna(TER_06), "D"), "rosa");
    await esperarCor(page, grade.tarefa(grade.diaInteiro(SEG_05), "B"), "verde");

    // Direto na categoria (Água nas plantas) e uma subcategoria de FAR (Zeta).
    await casca.abrir("/dia/2026/10/12");
    await esperarCor(
      page,
      grade.tarefa(grade.coluna(SEG_12), "Água nas plantas"),
      "verde",
    );
    await esperarCor(page, grade.tarefa(grade.diaInteiro(SEG_12), "Zeta"), "rosa");
  },
);

nosDoisTemas(
  "a tarefa que atravessa a meia-noite tem a cor nas duas partes",
  async (page) => {
    await entrar(page, "/semana/2026/6/24");
    const grade = new GradeHorarios(page);

    await esperarCor(page, grade.tarefa(grade.coluna(QUA_24_06), "Plantao"), "verde");
    await esperarCor(page, grade.tarefa(grade.coluna(QUI_25_06), "Plantao"), "verde");
  },
);

nosDoisTemas(
  "no Mês e no +N mais, a de dia inteiro tem o fundo da cor e a com hora, um ponto da cor antes da hora",
  async (page) => {
    await entrar(page, "/mes/2026/10/6");
    const mes = new GradeMensal(page);

    await esperarCor(page, mes.tarefa(mes.celula(SEG_05), "B"), "verde");
    await esperarCor(page, mes.tarefa(mes.celula(SAB_31), "Fechar o mes"), "rosa");

    const d = mes.tarefa(mes.celula(TER_06), "D");
    const ponto = mes.pontoDaCor(d);
    await esperarFundo(page, ponto, "rosa");
    const [caixaDoPonto, caixaDaHora] = await Promise.all([
      mes.caixa(ponto),
      mes.caixa(d.getByText("14:00", { exact: true })),
    ]);
    expect(caixaDoPonto.x + caixaDoPonto.width).toBeLessThanOrEqual(caixaDaHora.x);

    await mes.mais(mes.celula(SEG_12)).click();
    const popover = mes.popoverDoDia(SEG_12);
    await esperarCor(page, mes.tarefa(popover, "Zeta"), "rosa");
    await esperarFundo(
      page,
      mes.pontoDaCor(mes.tarefa(popover, "Água nas plantas")),
      "verde",
    );
  },
);

nosDoisTemas("o bloco que anda no arraste tem a cor da tarefa", async (page) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");
  await esperarCor(page, d, "rosa");

  await arrastar(page, grade.pega(d), await grade.noHorario(QUA_07, AS_16H), {
    antesDeSoltar: async () => {
      await expect(grade.fantasmaDoArraste).toBeVisible();
      await esperarCor(page, grade.fantasmaDoArraste, "rosa");
      await page.keyboard.press("Escape");
    },
  });

  await expect(grade.fantasmaDoArraste).toHaveCount(0);
  await expect(d).toHaveAccessibleName("D, 14:00");
});

nosDoisTemas(
  "a concluída fica riscada, com a cor da categoria esmaecida",
  async (page) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const a = grade.tarefa(grade.diaInteiro(DOM_04), "A");
    const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
    const e = grade.tarefa(grade.diaInteiro(QUA_07), "E");

    await expect.poll(() => grade.traco(a)).toBe("line-through");
    const coresDeA = await conferirEsmaecida(page, a, "verde");
    const coresDeC = await conferirEsmaecida(page, c, "rosa");
    const coresDeE = await conferirEsmaecida(page, e, "verde");
    // Esmaecida, a cor continua a da categoria: a subcategoria e a
    // categoria de Saúde iguais, e diferentes da de FAR.
    expect(coresDeA).toEqual(coresDeE);
    expect(coresDeA.fundo).not.toBe(coresDeC.fundo);

    await casca.abrir("/semana/2026/10/20");
    const relatorio = grade.tarefa(grade.coluna(TER_20), "Entregar o relatorio");
    await expect.poll(() => grade.traco(relatorio)).toBe("line-through");
    expect(await conferirEsmaecida(page, relatorio, "rosa")).toEqual(coresDeC);

    await casca.abrir("/mes/2026/10/6");
    const mes = new GradeMensal(page);
    const naCelula = mes.tarefa(mes.celula(TER_20), "Entregar o relatorio");
    await expect.poll(() => mes.traco(naCelula)).toBe("line-through");
    await expect
      .poll(async () => (await coresDe(mes.pontoDaCor(naCelula))).fundo)
      .toBe(coresDeC.fundo);
  },
);

test("os detalhes dizem a categoria pelo caminho, com o quadradinho da cor", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);

  await grade.tarefa(grade.coluna(TER_06), "D").click();
  await expect(detalhes.titulo).toHaveText("D");
  await expect(detalhes.texto("FAR › Habilidades sociais")).toBeVisible();
  await esperarFundo(page, detalhes.amostraDaCategoria, "rosa");
  await page.keyboard.press("Escape");

  // Direto na categoria, só o nome dela.
  await grade.tarefa(grade.diaInteiro(QUA_07), "E").click();
  await expect(detalhes.titulo).toHaveText("E");
  await expect(detalhes.texto("Saúde")).toBeVisible();
  await esperarFundo(page, detalhes.amostraDaCategoria, "verde");
});

test.describe("depois da tela Categorias", () => {
  test("trocar a cor e renomear mudam a agenda", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const b = grade.tarefa(grade.diaInteiro(SEG_05), "B");
    await esperarCor(page, b, "verde");

    await casca.gaveta.link("Categorias").click();
    const pagina = new PaginaCategorias(page);
    await pagina.acao("Saúde", "Trocar a cor");
    await pagina.dialogo.cor("Roxo").click();
    await pagina.dialogo.salvarEFechar();
    await pagina.acao("Habilidades sociais", "Renomear");
    await pagina.dialogo.nome.fill("Amizades");
    await pagina.dialogo.salvarEFechar();
    await expect(pagina.linha("Amizades")).toBeVisible();

    await casca.gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");
    // B é de Saúde › Atividade física: a subcategoria segue a cor nova.
    await esperarCor(page, b, "roxo");
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await esperarCor(page, d, "rosa");
    await d.click();
    await expect(detalhes.texto("FAR › Amizades")).toBeVisible();
  });

  test("a tarefa numa categoria arquivada continua com a cor, e os detalhes dizem o nome dela, sem marca", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await casca.gaveta.link("Categorias").click();
    const pagina = new PaginaCategorias(page);
    await pagina.acao("FAR", "Arquivar");
    await expect(pagina.linha("FAR")).toHaveCount(0);

    await casca.gaveta.link("Agenda").click();
    await casca.esperarCaminho("/semana/2026/10/6");
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await esperarCor(page, d, "rosa");
    await d.click();
    await expect(detalhes.texto("FAR › Habilidades sociais")).toBeVisible();
  });
});
