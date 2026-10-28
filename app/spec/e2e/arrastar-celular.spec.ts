import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar, type PontoDeArraste } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { CELULAR, caixaDe } from "./suporte/celular";
import { Dedo } from "./suporte/dedo";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";
import {
  DoisDedos,
  segurarEArrastar,
  tocarESegurar,
  TOQUE_LONGO_MS,
} from "./suporte/toque";

// Arrastar no toque (escopo v3 §6, fase 44), no Pixel 7: pressionar e segurar
// uma tarefa por `TOQUE_LONGO_MS` começa o arraste; o bloco anda com o dedo
// sem a página rolar, a grade rola sozinha perto das bordas, e soltar move,
// com o escopo na repetida. O dedo é o do CDP (`Dedo`, `toque.ts`), e o
// relógio parado da página anda o toque longo e a rolagem automática.
//
// "Hoje" = terça, 06/10/2026, 10:00 (a grade abre com 09:00 no topo); o
// usuário 1 e a massa (api/sql/teste/010, 020, 040 e 060):
// - D (id 4): avulsa, ter 06/10, 14:00 – 14:30, pendente;
// - Caminhada (id 20): diária, de 30/09 a 03/10 às 07:00; a de 30/09 foi
//   movida para sex 02/10 (pendente), a de 02/10 está concluída e a de 03/10,
//   pendente;
// - o Plantao, das 23:00 de 24/06 às 07:00 de 25/06/2026 (a manhã no Dia 25);
// - ter 19/05/2026: Alongar 06:00, Vitaminas 06:15 e Meditar 06:25, de
//   Saúde, no bloco agrupado "Alongar + Vitaminas + Meditar, 06:00".
// Cada cenário começa da massa, e o arquivo a devolve no fim.
test.use(CELULAR);

const TER_06 = "terça-feira, 6 de outubro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const SAB_03 = "sábado, 3 de outubro de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const TER_19_MAI = "terça-feira, 19 de maio de 2026";
const ROTINA = ["Alongar", "Vitaminas", "Meditar"] as const;
const MOVER_RECORRENTE = "Mover tarefa recorrente";
const MINUTOS_NO_DIA = 24 * 60;
/**
 * Onde o dedo fica, perto da borda de baixo da grade: dentro da faixa da
 * rolagem automática (`BORDA_ROLAGEM_ARRASTE_PX`, 48 px).
 */
const PERTO_DA_BORDA_PX = 20;
/** Tempo de relógio com o dedo parado na borda: mais que o bastante para chegar ao fim do dia. */
const UM_SEGUNDO_MS = 1000;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Minuto do dia de uma hora: `minutos(16, 30)` = 990. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/** Os endereços de todo PATCH (mover) que a página mandar daqui em diante. */
function pedidosDeMover(page: Page): string[] {
  const pedidos: string[] = [];
  page.on("request", (pedido) => {
    if (pedido.method() === "PATCH") {
      pedidos.push(pedido.url());
    }
  });
  return pedidos;
}

/**
 * Onde o dedo pega um bloco do Dia: 4 px abaixo do topo, como a pega do
 * mouse, mas sobre o título, longe da área de toque do ícone (que vai até uns
 * 31 px da borda esquerda).
 */
function pegaNoTitulo(tarefa: Locator): PontoDeArraste {
  return { locator: tarefa, posicao: { x: 60, y: 4 } };
}

/** O contêiner que rola as horas da grade: a rolagem e a caixa dele na tela. */
type Rolagem = { scrollTop: number; clientHeight: number; scrollHeight: number; base: number };

async function rolagemDaGrade(coluna: Locator): Promise<Rolagem> {
  return coluna.evaluate((elemento) => {
    let atual = elemento.parentElement;
    while (atual !== null && getComputedStyle(atual).overflowY !== "auto") {
      atual = atual.parentElement;
    }
    if (atual === null) {
      throw new Error("a grade não tem contêiner que rola");
    }
    return {
      scrollTop: atual.scrollTop,
      clientHeight: atual.clientHeight,
      scrollHeight: atual.scrollHeight,
      base: atual.getBoundingClientRect().bottom,
    };
  });
}

/** O minuto do dia na borda de baixo da parte visível da grade. */
function ultimoMinutoVisivel(rolagem: Rolagem): number {
  return ((rolagem.scrollTop + rolagem.clientHeight) / rolagem.scrollHeight) * MINUTOS_NO_DIA;
}

test.describe("segurar e arrastar", () => {
  test("segurar um bloco do Dia e arrastá-lo para outra hora o leva para lá, sem abrir os detalhes, e recarregar mostra a mudança", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await segurarEArrastar(page, pegaNoTitulo(d), await grade.noHorario(TER_06, minutos(16, 30)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 16:30");
        expect(await grade.opacidade(d)).toBeLessThan(1);
      },
    });

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 16:30");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
    expect(await grade.minutoDoTopo(d, TER_06)).toBeCloseTo(minutos(16, 30), 0);

    await page.reload();
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 16:30");
  });

  test("para a faixa \"dia inteiro\", a tarefa perde a hora", async ({ page }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);

    await segurarEArrastar(
      page,
      pegaNoTitulo(grade.tarefa(grade.coluna(TER_06), "D")),
      grade.diaInteiro(TER_06),
    );

    await expect(grade.tarefa(grade.diaInteiro(TER_06), "D")).toHaveAccessibleName("D");
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveCount(0);
  });

  test("soltar fora da grade, no cabeçalho, cancela: a tarefa fica, sem chamar a API", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);

    await segurarEArrastar(page, pegaNoTitulo(d), casca.cabecalho.titulo, {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toBeVisible();
      },
    });

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });

  test("uma ocorrência de série pergunta o escopo, e \"Esta tarefa\" move só ela", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    const sabado = grade.tarefa(grade.coluna(SAB_03), "Caminhada");

    await segurarEArrastar(page, grade.pega(sabado), await grade.noHorario(SAB_03, minutos(9)));
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Esta tarefa");

    await expect(sabado).toHaveAccessibleName("Caminhada, 09:00");
    // A sexta continua com as duas das 07:00: a de 30/09 (movida) e a dela.
    await expect(grade.tarefa(grade.coluna(SEX_02), "Caminhada")).toHaveCount(2);
    await expect(grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00")).toBeVisible();
    await expect(
      grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00, concluída"),
    ).toBeVisible();
  });
});

test.describe("segurar sem arrastar", () => {
  test("segurar sem andar e soltar não move nem abre nada, e o toque simples depois abre os detalhes", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);

    const dedo = await tocarESegurar(page, pegaNoTitulo(d));
    // O tempo venceu com o dedo parado: o arraste começou, no lugar dela.
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 14:00");
    await dedo.levantar();

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(detalhes.dialogo).toHaveCount(0);
    expect(pedidos).toEqual([]);

    await d.tap();
    await expect(detalhes.titulo).toHaveText("D");
  });

  test("o dedo que anda antes do toque longo não arrasta, nem depois de o tempo passar: ele rola a grade", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);
    const antes = await caixaDe(grade.rotuloDaHora("12:00"));
    const bloco = await caixaDe(d);

    const dedo = await Dedo.pousar(page, bloco.x + bloco.width / 2, bloco.y + bloco.height / 2);
    // Passado o limiar do arraste (5 px), antes da folga do navegador.
    await dedo.andar(0, 8);
    // O tempo do toque longo passa: o temporizador foi desarmado.
    await page.clock.runFor(TOQUE_LONGO_MS);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.andar(0, 112);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.levantar();

    const depois = await caixaDe(grade.rotuloDaHora("12:00"));
    expect(depois.y).toBeGreaterThan(antes.y + 50);
    await expect(d).toHaveAccessibleName("D, 14:00");
    expect(await grade.opacidade(d)).toBe(1);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });

  test("um pointercancel antes do toque longo também desarma: o tempo passa e nada se arrasta", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);
    const bloco = await caixaDe(d);

    // Guarda o `pointerId` do dedo, para o `pointercancel` ser o dele.
    await page.evaluate(() => {
      window.addEventListener(
        "pointerdown",
        (ev) => {
          document.body.dataset.idDoDedo = String(ev.pointerId);
        },
        { capture: true, once: true },
      );
    });
    const dedo = await Dedo.pousar(page, bloco.x + 60, bloco.y + 4);
    // O navegador desistiu do dedo (começou a rolar ou outro gesto).
    await page.evaluate(() => {
      const pointerId = Number(document.body.dataset.idDoDedo);
      window.dispatchEvent(new PointerEvent("pointercancel", { pointerType: "touch", pointerId }));
    });
    await page.clock.runFor(TOQUE_LONGO_MS);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    expect(await grade.opacidade(d)).toBe(1);
    await dedo.andar(0, 4);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.levantar();

    // O `pointercancel` aqui é do app, não do navegador: para ele, o dedo
    // que levanta sem passar da folga é um toque, e os detalhes abrem.
    await expect(new PopoverDetalhes(page).titulo).toHaveText("D");
    expect(pedidos).toEqual([]);
  });
});

test.describe("a grade enquanto o fantasma anda", () => {
  test("a grade não rola com o dedo enquanto o fantasma anda", async ({ page }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const antes = await rolagemDaGrade(grade.coluna(TER_06));

    const dedo = await tocarESegurar(page, pegaNoTitulo(d));
    // 144 px para baixo (3 h), longe das bordas da grade.
    await dedo.andar(0, 144);

    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 17:00");
    expect((await rolagemDaGrade(grade.coluna(TER_06))).scrollTop).toBe(antes.scrollTop);
    await dedo.levantar();

    await expect(d).toHaveAccessibleName("D, 17:00");
    expect((await rolagemDaGrade(grade.coluna(TER_06))).scrollTop).toBe(antes.scrollTop);
  });

  test("com o dedo parado perto da borda de baixo, a grade rola sozinha, e a tarefa cai numa hora mais tarde que a última visível no começo", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const antes = await rolagemDaGrade(grade.coluna(TER_06));
    const pega = await caixaDe(d);

    const dedo = await tocarESegurar(page, pegaNoTitulo(d));
    await dedo.andar(0, antes.base - PERTO_DA_BORDA_PX - (pega.y + 4));
    await page.clock.runFor(UM_SEGUNDO_MS);

    expect((await rolagemDaGrade(grade.coluna(TER_06))).scrollTop).toBeGreaterThan(
      antes.scrollTop,
    );
    // No fim da rolagem, o topo do fantasma fica 24 px acima da meia-noite.
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 23:30");
    await dedo.levantar();

    await expect(d).toHaveAccessibleName("D, 23:30");
    expect(await grade.minutoDoTopo(d, TER_06)).toBeGreaterThan(ultimoMinutoVisivel(antes));
    await page.reload();
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 23:30");
  });
});

test.describe("a rolagem automática com o aviso na tela", () => {
  test("com o aviso de desfazer sobre a borda de baixo, o dedo parado ali ainda faz a grade rolar", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const aviso = new AvisoDesfazer(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    // Mover D põe o aviso de desfazer na base da tela, sobre a borda de baixo da grade.
    await segurarEArrastar(page, pegaNoTitulo(d), await grade.noHorario(TER_06, minutos(15)));
    await expect(d).toHaveAccessibleName("D, 15:00");
    await expect(aviso.aviso).toBeVisible();
    const antes = await rolagemDaGrade(grade.coluna(TER_06));
    const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
    const pega = await caixaDe(c);

    const dedo = await tocarESegurar(page, { locator: c, posicao: { x: 60, y: pega.height / 2 } });
    await dedo.andar(0, antes.base - PERTO_DA_BORDA_PX - (pega.y + pega.height / 2));
    await page.clock.runFor(UM_SEGUNDO_MS);

    await expect(aviso.aviso).toBeVisible();
    expect((await rolagemDaGrade(grade.coluna(TER_06))).scrollTop).toBeGreaterThan(
      antes.scrollTop,
    );
    // Vinda da faixa, a hora é a do trecho sob o dedo: 20 px acima da meia-noite.
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: C, 23:30");
    await dedo.levantar();

    await expect(grade.tarefa(grade.coluna(TER_06), "C")).toHaveAccessibleName(
      "C, 23:30, concluída",
    );
  });
});

test.describe("dois dedos", () => {
  test("um segundo dedo durante o arraste não o toma: o bloco segue o primeiro e cai onde ele levanta", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);
    const bloco = await caixaDe(d);

    const dedos = await DoisDedos.segurar(page, pegaNoTitulo(d));
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 14:00");
    // O segundo dedo pousa 4 h abaixo, num horário vazio, e anda.
    await dedos.pousarOSegundo(bloco.x + 60, bloco.y + 4 + 192);
    await dedos.andar("segundo", 0, 20);
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 14:00");
    await dedos.andar("primeiro", 0, 48);
    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 15:00");
    // Os dois levantam, o segundo antes: o `pointerup` dele chega primeiro e
    // não solta a tarefa.
    await dedos.levantar();

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 15:00");
    expect(pedidos).toHaveLength(1);
  });

  test("segurar outra tarefa com o segundo dedo não começa outro arraste", async ({ page }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
    const pedidos = pedidosDeMover(page);
    const caixaC = await caixaDe(c);

    const dedos = await DoisDedos.segurar(page, pegaNoTitulo(d));
    await dedos.pousarOSegundo(caixaC.x + 60, caixaC.y + caixaC.height / 2);
    await page.clock.runFor(TOQUE_LONGO_MS);

    await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 14:00");
    expect(await grade.opacidade(c)).toBe(1);
    await dedos.levantar();

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(c).toHaveAccessibleName("C, concluída");
    expect(pedidos).toEqual([]);
  });
});

test.describe("a rolagem automática com o mouse", () => {
  // O código é do arraste: vale também para o mouse, no largo.
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test("com o ponteiro parado perto da borda de baixo, a grade também rola sozinha", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const antes = await rolagemDaGrade(grade.coluna(TER_06));
    const coluna = await caixaDe(grade.coluna(TER_06));

    await arrastar(
      page,
      grade.pega(d),
      {
        locator: grade.coluna(TER_06),
        posicao: { x: 20, y: antes.base - PERTO_DA_BORDA_PX - coluna.y },
      },
      {
        antesDeSoltar: async () => {
          await page.clock.runFor(UM_SEGUNDO_MS);
          expect((await rolagemDaGrade(grade.coluna(TER_06))).scrollTop).toBeGreaterThan(
            antes.scrollTop,
          );
          await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 23:30");
        },
      },
    );

    await expect(d).toHaveAccessibleName("D, 23:30");
  });
});

test.describe("o que não se arrasta no toque", () => {
  test("a manhã da tarefa que atravessa a meia-noite não se arrasta", async ({ page }) => {
    await entrar(page, "/dia/2026/6/25");
    const grade = new GradeHorarios(page);
    const pedidos = pedidosDeMover(page);
    await grade.rolarAte("01:00");
    const manha = grade.tarefa(grade.coluna(QUI_25_JUN), "Plantao");

    const dedo = await tocarESegurar(page, { locator: manha, posicao: { x: 60, y: 100 } });
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.andar(0, 40);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.levantar();

    await expect(manha).toHaveAccessibleName("Plantao, 23:00");
    expect(await grade.minutoDoTopo(manha, QUI_25_JUN)).toBeCloseTo(0, 0);
    expect(pedidos).toEqual([]);
  });

  test("o bloco agrupado não se arrasta", async ({ page }) => {
    await entrar(page, "/dia/2026/5/19");
    const grade = new GradeHorarios(page);
    const pedidos = pedidosDeMover(page);
    await grade.rolarAte("05:00");
    const grupo = grade.grupo(grade.coluna(TER_19_MAI), ROTINA);

    const dedo = await tocarESegurar(page, { locator: grupo, posicao: { x: 60, y: 4 } });
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.andar(0, 40);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.levantar();

    expect(pedidos).toEqual([]);
    await expect(grupo).toBeVisible();
  });

  test("as linhas da folha do grupo não se arrastam", async ({ page }) => {
    await entrar(page, "/dia/2026/5/19");
    const grade = new GradeHorarios(page);
    const pedidos = pedidosDeMover(page);
    await grade.rolarAte("05:00");
    await grade.grupo(grade.coluna(TER_19_MAI), ROTINA).tap();
    const folha = grade.popoverDoGrupo(ROTINA);
    await expect(folha).toBeVisible();
    // O Radix arma o toque fora num `setTimeout`: o relógio anda antes de
    // qualquer toque na folha (handoff 42).
    await page.clock.runFor(1);
    const vitaminas = grade.tarefa(folha, "Vitaminas");
    const linha = await caixaDe(vitaminas);

    const dedo = await tocarESegurar(page, {
      locator: vitaminas,
      posicao: { x: linha.width - 20, y: linha.height / 2 },
    });
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await dedo.andar(0, 40);
    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(folha).toHaveAttribute("data-state", "open");
    await dedo.levantar();

    await expect(vitaminas).toHaveAccessibleName("Vitaminas, 06:15");
    expect(pedidos).toEqual([]);
  });
});
