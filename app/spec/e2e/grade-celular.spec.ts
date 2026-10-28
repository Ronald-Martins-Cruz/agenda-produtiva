import { expect, test, type Locator, type Page } from "@playwright/test";

import type { AreaPrincipal } from "./suporte/AreaPrincipal";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { Dedo } from "./suporte/dedo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A grade no celular (escopo v3 §3, fase 41), no Pixel 7: o Dia inteiro, com
// a calha das horas mais estreita; a Semana com os sete dias estreitos, os
// blocos e a faixa sem o ícone e o canto só com o % ou os pontos; e o toque
// simples, que abre os detalhes, a criação e o Dia, sem começar arraste.
//
// "Hoje" = terça, 06/10/2026, 10:00; o usuário 1 e a massa do design §4.1
// (api/sql/teste/010), na semana de 04 a 10/10, com os números de
// carga-do-dia.spec.ts:
//   dom 04: A (5, concluída)                -> 100%
//   seg 05: B (3, pendente)                 -> 0%
//   ter 06: C (8, dia inteiro, concluída) e D (2, 14:00 - 14:30)
//                                           -> "10 pts · 30 min"
//   qua 07: E (5, dia inteiro, adiantada)   -> "5 pts"
//   qui 08: F (10, dia inteiro, pendente)   -> "10 pts"
// O "+N mais" usa a massa da grade (api/sql/teste/030): quatro tarefas sem
// hora na terça, 11/08/2026; a manhã que não se arrasta, a da duração (040):
// o Plantao, das 23:00 de 24/06 às 07:00 de 25/06/2026. Só o cenário do ícone
// altera tarefas, e restaura a massa antes e no fim.
test.use(CELULAR);

const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const TER_11_AGO = "terça-feira, 11 de agosto de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const DETALHE_DE_HOJE =
  "Planejado: 10 pontos e 30 min. Horas: só tarefas com horário (1 de dia inteiro fora).";
/** A calha das horas no compacto: `--largura-calha`, 2,75rem (72 px no largo). */
const LARGURA_DA_CALHA = 44;
/** O escopo v3 §3: na Semana compacta, cada coluna fica com uns 50 px. */
const LARGURA_MINIMA_DA_COLUNA = 50;

type Caixa = { x: number; y: number; width: number; height: number };

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

/** As duas caixas têm alguma área em comum. */
function seCruzam(a: Caixa, b: Caixa): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/** O texto do elemento passa da caixa dele (e é cortado ou transborda). */
async function transborda(alvo: Locator): Promise<boolean> {
  return alvo.evaluate((elemento) => elemento.scrollWidth > elemento.clientWidth);
}

/**
 * O canto de um dia (o % ou a carga) cabe no cabeçalho da coluna: fica dentro
 * dela, não cobre o nome do dia nem o número, e nada do texto é cortado.
 */
async function conferirCanto(
  area: AreaPrincipal,
  dia: string,
  canto: Locator,
): Promise<void> {
  const caixa = await caixaDe(canto);
  const coluna = await caixaDe(area.coluna(dia));
  expect(seCruzam(caixa, await caixaDe(area.nomeDoDia(dia)))).toBe(false);
  expect(seCruzam(caixa, await caixaDe(area.numeroDoDia(dia)))).toBe(false);
  expect(caixa.x).toBeGreaterThanOrEqual(coluna.x);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(coluna.x + coluna.width);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(coluna.y + coluna.height);
  expect(await transborda(canto)).toBe(false);
}

/**
 * Nada rola na horizontal: nem a página (`semRolagemHorizontal`) nem a grade,
 * que rola por dentro do `main` (`semRolagemHorizontalNoPainel`, da fase 43).
 */
async function conferirSemRolagemHorizontal(page: Page): Promise<void> {
  await semRolagemHorizontal(page);
  await semRolagemHorizontalNoPainel(page);
}

test.describe("o Dia no celular", () => {
  test("a calha das horas é estreita, o bloco fica na hora e na altura dele, com o ícone, e nada rola na horizontal", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(d).toHaveAccessibleName("D, 14:00");

    const calha = await caixaDe(grade.horas);
    expect(calha.width).toBeCloseTo(LARGURA_DA_CALHA, 0);
    for (const hora of ["01:00", "12:00", "23:00"]) {
      const rotulo = await caixaDe(grade.rotuloDaHora(hora));
      expect(rotulo.x).toBeGreaterThanOrEqual(calha.x);
      expect(rotulo.x + rotulo.width).toBeLessThanOrEqual(calha.x + calha.width);
    }

    // D, das 14:00 às 14:30.
    expect(await grade.minutoDoTopo(d, TER_06)).toBeCloseTo(14 * 60, 0);
    expect(await grade.minutosDaAltura(d, TER_06)).toBeCloseTo(30, 0);
    await expect(grade.iconePendente(d)).toBeVisible();
    await expect(
      grade.iconeConcluida(grade.tarefa(grade.diaInteiro(TER_06), "C")),
    ).toBeVisible();

    await conferirSemRolagemHorizontal(page);
  });

  test("o canto mostra o % num dia passado e a carga inteira em hoje, numa linha e sem cortar", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/10/4");
    const area = casca.areaPrincipal;
    const produtividade = new Produtividade(page);
    const percentual = produtividade.doDia(area.coluna(DOM_04));
    await expect(percentual).toHaveText("100%");
    await conferirCanto(area, DOM_04, percentual);

    await casca.abrir("/dia/2026/10/6");
    const planejado = produtividade.planejadoDoDia(area.coluna(TER_06));
    await expect(planejado).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");
    await expect(planejado).toHaveAttribute("title", DETALHE_DE_HOJE);
    const pontos = await caixaDe(produtividade.parteDoPlanejado(planejado, "10 pts"));
    const horas = await caixaDe(produtividade.parteDoPlanejado(planejado, "30 min"));
    expect(horas.y).toBe(pontos.y);
    expect(horas.x).toBeGreaterThan(pontos.x + pontos.width);
    await conferirCanto(area, TER_06, planejado);
  });
});

test.describe("a Semana no celular", () => {
  test("mantém as sete colunas, de pelo menos 50 px, com os blocos e a faixa sem o ícone, e nada rola na horizontal", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(d).toHaveAccessibleName("D, 14:00");

    await expect(casca.areaPrincipal.colunas).toHaveCount(7);
    await expect(grade.colunas).toHaveCount(7);
    for (const coluna of await grade.colunas.all()) {
      expect((await caixaDe(coluna)).width).toBeGreaterThanOrEqual(
        LARGURA_MINIMA_DA_COLUNA,
      );
    }

    await expect(grade.alternador(d)).toHaveCount(0);
    await expect(grade.iconePendente(d)).toHaveCount(0);
    for (const [dia, titulo] of [
      [TER_06, "C"],
      [QUA_07, "E"],
      [QUI_08, "F"],
    ] as const) {
      const tarefa = grade.tarefa(grade.diaInteiro(dia), titulo);
      await expect(tarefa).toBeVisible();
      await expect(grade.alternador(tarefa)).toHaveCount(0);
      await expect(
        grade.iconePendente(tarefa).or(grade.iconeConcluida(tarefa)),
      ).toHaveCount(0);
    }

    await conferirSemRolagemHorizontal(page);
  });

  test("o canto mostra só o % ou os pontos, com o nome e o detalhe da carga inteira, sem cobrir o número", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const area = casca.areaPrincipal;
    const produtividade = new Produtividade(page);

    for (const [dia, texto] of [
      [DOM_04, "100%"],
      [SEG_05, "0%"],
    ] as const) {
      const percentual = produtividade.doDia(area.coluna(dia));
      await expect(percentual).toHaveText(texto);
      await conferirCanto(area, dia, percentual);
    }

    for (const [dia, pontos, carga, detalhe] of [
      [TER_06, "10 pts", "10 pts · 30 min", DETALHE_DE_HOJE],
      [QUA_07, "5 pts", "5 pts", "Planejado: 5 pontos."],
      [QUI_08, "10 pts", "10 pts", "Planejado: 10 pontos."],
    ] as const) {
      const planejado = produtividade.planejadoDoDia(area.coluna(dia));
      await expect(planejado).toHaveText(pontos);
      await expect(planejado).toHaveAccessibleName(`Planejado do dia: ${carga}`);
      await expect(planejado).toHaveAttribute("title", detalhe);
      await conferirCanto(area, dia, planejado);
    }
  });
});

test.describe("a Semana no celular: o número do dia e a faixa", () => {
  test("o número do dia é menor que no Dia, e tocar nele abre o Dia", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const area = casca.areaPrincipal;
    const naSemana = await caixaDe(area.numeroDoDia(QUI_08));

    await area.numeroDoDia(QUI_08).tap();
    await casca.esperarCaminho("/dia/2026/10/8");
    await expect(area.colunas).toHaveCount(1);
    const noDia = await caixaDe(area.numeroDoDia(QUI_08));
    expect(naSemana.height).toBeLessThan(noDia.height);
    expect(naSemana.width).toBeLessThan(noDia.width);
  });

  test("o \"+N mais\" da faixa abre e recolhe", async ({ page }) => {
    await entrar(page, "/semana/2026/8/11");
    const grade = new GradeHorarios(page);
    const celula = grade.diaInteiro(TER_11_AGO);
    await expect(grade.tarefasEm(celula)).toHaveCount(2);
    await expect(grade.mais(celula)).toHaveText("+2 mais");

    await grade.mais(celula).tap();
    await expect(grade.tarefasEm(celula)).toHaveCount(4);
    await expect(grade.mais(celula)).toHaveCount(0);

    await grade.recolherFaixa.tap();
    await expect(grade.tarefasEm(celula)).toHaveCount(2);
    await expect(grade.mais(celula)).toHaveText("+2 mais");
  });
});

test.describe("o toque na grade", () => {
  test("o toque simples num bloco abre os detalhes; num horário vazio, a criação", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tarefa(grade.coluna(TER_06), "D").tap();
    await expect(detalhes.dialogo).toBeVisible();
    await expect(detalhes.titulo).toHaveText("D");
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    await grade.tocarNoHorario(TER_06, 11 * 60);
    const criacao = new PopoverCriacao(page);
    await expect(criacao.dialogo).toBeVisible();
    await expect(criacao.inicio).toHaveValue("11:00");
  });

  test("o dedo que começa num bloco rola a grade, sem arrastar, abrir nem mover a tarefa", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(d).toHaveAccessibleName("D, 14:00");
    const alteracoes: string[] = [];
    page.on("request", (pedido) => {
      if (pedido.method() === "PATCH") {
        alteracoes.push(pedido.url());
      }
    });
    const antes = await caixaDe(grade.rotuloDaHora("12:00"));
    const bloco = await caixaDe(d);

    const dedo = await Dedo.pousar(
      page,
      bloco.x + bloco.width / 2,
      bloco.y + bloco.height / 2,
    );
    // Passado o limiar do arraste do mouse (5 px), mas antes de o navegador
    // começar a rolar: nenhum arraste começou.
    await dedo.andar(0, 8);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.andar(0, 112);
    await dedo.levantar();

    // A grade rolou para cima (o conteúdo desceu com o dedo).
    const depois = await caixaDe(grade.rotuloDaHora("12:00"));
    expect(depois.y).toBeGreaterThan(antes.y + 50);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    expect(await grade.opacidade(d)).toBe(1);
    expect(alteracoes).toEqual([]);
  });
});

test.describe("o toque que anda um pouco", () => {
  test("na manhã da tarefa que atravessa a meia-noite, um toque que anda menos que a folga do navegador ainda abre os detalhes", async ({
    page,
  }) => {
    // A manhã do Plantao (23:00 - 07:00 de 24/06, massa 040) no Dia de 25/06:
    // ela não se arrasta, e com o mouse andar e soltar engole o clique. O
    // dedo que anda 8 px e levanta é um toque, e o toque abre os detalhes.
    await entrar(page, "/dia/2026/6/25");
    const grade = new GradeHorarios(page);
    const manha = grade.tarefa(grade.coluna(QUI_25_JUN), "Plantao");
    await expect(manha).toBeVisible();
    await grade.rolarAte("01:00");
    const bloco = await caixaDe(manha);

    const dedo = await Dedo.pousar(
      page,
      bloco.x + bloco.width / 2,
      bloco.y + bloco.height / 2,
    );
    await dedo.andar(0, 8);
    await dedo.levantar();

    const detalhes = new PopoverDetalhes(page);
    await expect(detalhes.dialogo).toBeVisible();
    await expect(detalhes.titulo).toHaveText("Plantao");
  });
});

test.describe("o ícone no Dia", () => {
  test.beforeEach(async () => {
    await restaurarMassa();
  });

  test.afterAll(async () => {
    await restaurarMassa();
  });

  test("tocar no ícone, ou ao lado dele, alterna a situação sem abrir os detalhes, e o desenho não muda", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(d).toHaveAccessibleName("D, 14:00");

    await grade.alternador(d).tap();
    await expect(d).toHaveAccessibleName("D, 14:00, concluída");

    // 18 px à direita do meio do ícone, já sobre o título: dentro da área de
    // toque de 40 px, que é maior que o desenho (14 px).
    const icone = await caixaDe(grade.alternador(d));
    expect(icone.width).toBeLessThanOrEqual(16);
    expect(icone.height).toBeLessThanOrEqual(16);
    await page.touchscreen.tap(
      icone.x + icone.width / 2 + 18,
      icone.y + icone.height / 2,
    );
    await expect(d).toHaveAccessibleName("D, 14:00, não feita");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
  });
});

test.describe("o ícone com o mouse numa janela estreita", () => {
  // O layout é o compacto (900 px), mas o ponteiro é o mouse
  // (`pointer: fine`): a área de toque segue o dedo, não a largura.
  test.use({
    viewport: { width: 900, height: 839 },
    isMobile: false,
    hasTouch: false,
  });

  test.afterAll(async () => {
    await restaurarMassa();
  });

  test("o clique ao lado do ícone, já no título, abre os detalhes e não alterna a situação", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(d).toHaveAccessibleName("D, 14:00");

    const icone = await caixaDe(grade.alternador(d));
    await page.mouse.click(icone.x + icone.width / 2 + 18, icone.y + icone.height / 2);
    const detalhes = new PopoverDetalhes(page);
    await expect(detalhes.titulo).toHaveText("D");
    // No compacto, os detalhes são a folha modal (fase 42), que tira a grade
    // da árvore de acessibilidade: fecha-se a folha antes de conferir o bloco.
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
  });
});
