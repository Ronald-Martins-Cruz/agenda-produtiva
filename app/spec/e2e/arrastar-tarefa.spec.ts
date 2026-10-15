import { expect, test, type Page } from "@playwright/test";

import { arrastar, pressionarEAndar } from "./suporte/arrastar";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa (api/sql/teste/010 e 020) e "hoje" = terça, 06/10/2026, 10:00
// (a grade abre rolada com 09:00 no topo):
// - D (id 4): avulsa, ter 06/10 às 14:00, peso 2, pendente; C (id 3): ter
//   06/10 sem hora, peso 8, concluída. O dia 06/10 tem 8 de 10 pontos (80%) e
//   a semana de 04 a 10/10, 18 de 23 (78%). E (id 5): qua 07/10, sem hora;
// - Caminhada (id 20): diária, 4 vezes, de qua 30/09 a sáb 03/10, 07:00. A
//   de 30/09 foi movida para 02/10 (continua 07:00, pendente), a de 01/10 foi
//   excluída, a de 02/10 está concluída e a de 03/10, pendente. Na sexta
//   02/10 ficam duas lado a lado: "Caminhada, 07:00" (a de 30/09) e
//   "Caminhada, 07:00, concluída";
// - no Mês, seg 12/10 tem 6 tarefas: 4 linhas e "+2 mais" (Beta 08:00 fica
//   no "+N mais").
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const QUA_30_09 = "quarta-feira, 30 de setembro de 2026";
const TER_29_09 = "terça-feira, 29 de setembro de 2026";
const QUI_01 = "quinta-feira, 1 de outubro de 2026";
const SEX_02 = "sexta-feira, 2 de outubro de 2026";
const SAB_03 = "sábado, 3 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const MOVER_RECORRENTE = "Mover tarefa recorrente";
const FALHA_AO_MOVER = "Não foi possível mover a tarefa.";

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

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("Dia e Semana", () => {
  test("mover uma avulsa para outro dia e outra hora a deixa no horário exato, sem abrir os detalhes", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await arrastar(page, grade.pega(d), await grade.noHorario(QUI_08, minutos(16, 30)));

    const movida = grade.tarefa(grade.coluna(QUI_08), "D");
    await expect(movida).toHaveAccessibleName("D, 16:30");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
    expect(await grade.minutoDoTopo(movida, QUI_08)).toBeCloseTo(minutos(16, 30), 0);
    await expect(d).toHaveCount(0);

    await page.reload();
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveAccessibleName("D, 16:30");
  });

  test("mover na mesma coluna muda só a hora e não abre a criação nem os detalhes", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await arrastar(page, grade.pega(d), await grade.noHorario(TER_06, minutos(11, 15)));

    await expect(d).toHaveAccessibleName("D, 11:15");
    await expect(new PopoverCriacao(page).dialogo).toHaveCount(0);
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
  });

  test("durante o arraste, o bloco segue o ponteiro e mostra a hora de destino", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await arrastar(page, grade.pega(d), await grade.noHorario(QUI_08, minutos(16, 30)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toHaveAccessibleName("Movendo: D, 16:30");
        // A pega e o destino ficam 4 px abaixo do topo: o topo do fantasma
        // fica em 16:30 na coluna de quinta, e o original, esmaecido.
        const [fantasma, coluna] = await Promise.all([
          grade.caixa(grade.fantasmaDoArraste),
          grade.caixa(grade.coluna(QUI_08)),
        ]);
        expect(Math.abs(fantasma.x - coluna.x)).toBeLessThanOrEqual(1);
        expect(
          Math.abs(fantasma.y - (coluna.y + (minutos(16, 30) / 1440) * coluna.height)),
        ).toBeLessThanOrEqual(1);
        expect(await grade.opacidade(d)).toBeLessThan(1);
      },
    });

    await expect(grade.fantasmaDoArraste).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveAccessibleName("D, 16:30");
  });

  test("uma tarefa fora da grade (10:07) cai no trecho de 15 min ao ser movida", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    await grade.clicarNoHorario(QUA_07, minutos(10));
    await criacao.titulo.fill("Fora da grade");
    await criacao.inicio.fill("10:07");
    await criacao.escolherCategoriaPadrao();
    await criacao.salvar.click();
    await expect(criacao.dialogo).toHaveCount(0);
    const tarefa = grade.tarefa(grade.coluna(QUA_07), "Fora da grade");
    await expect(tarefa).toHaveAccessibleName("Fora da grade, 10:07");

    // O topo do bloco solto fica em 11:02, e o trecho de 15 min sob ele é o
    // das 11:00 (somar passos à hora de origem daria 11:07).
    await arrastar(page, grade.pega(tarefa), await grade.noHorario(QUA_07, minutos(11, 2)));

    await expect(tarefa).toHaveAccessibleName("Fora da grade, 11:00");
  });

});

test.describe("Dia", () => {
  test("no Dia, arrastar muda a hora da tarefa", async ({ page }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    await arrastar(page, grade.pega(d), await grade.noHorario(TER_06, minutos(15, 45)));

    await expect(d).toHaveAccessibleName("D, 15:45");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
  });
});

test.describe("cancelar o arraste", () => {
  test("Esc durante o arraste devolve o bloco, sem chamar a API", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);

    await arrastar(page, grade.pega(d), await grade.noHorario(QUI_08, minutos(16, 30)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(grade.fantasmaDoArraste).toHaveCount(0);
      },
    });

    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });

  test("um pointercancel durante o arraste devolve o bloco, como o Esc", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);

    await arrastar(page, grade.pega(d), await grade.noHorario(QUI_08, minutos(16, 30)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toBeVisible();
        await page.evaluate(() => {
          window.dispatchEvent(new PointerEvent("pointercancel"));
        });
        await expect(grade.fantasmaDoArraste).toHaveCount(0);
      },
    });

    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });
});

test.describe("pointerup perdido", () => {
  // Se o navegador não entregar o `pointerup` (Alt+Tab, uma notificação do
  // sistema), o fantasma não pode ficar preso ao ponteiro: perder o foco da
  // janela, ou o ponteiro andar sem o botão apertado, cancela como o Esc.
  const perdas = [
    { caso: "a janela perde o foco", evento: "blur" },
    { caso: "o ponteiro anda sem o botão apertado", evento: "pointermove" },
  ] as const;

  for (const { caso, evento } of perdas) {
    test(`se ${caso} durante o arraste, ele cancela como o Esc`, async ({ page }) => {
      await entrar(page, "/semana/2026/10/6");
      const grade = new GradeHorarios(page);
      const d = grade.tarefa(grade.coluna(TER_06), "D");
      const pedidos = pedidosDeMover(page);

      // Solta em cima da própria D, já com o arraste cancelado: o clique que
      // vem depois cai nela e tem de ser engolido, como no Esc.
      await arrastar(page, grade.pega(d), d, {
        antesDeSoltar: async () => {
          await expect(grade.fantasmaDoArraste).toBeVisible();
          await page.evaluate((tipo) => {
            window.dispatchEvent(
              tipo === "blur"
                ? new FocusEvent("blur")
                : new PointerEvent("pointermove", { buttons: 0 }),
            );
          }, evento);
          await expect(grade.fantasmaDoArraste).toHaveCount(0);
        },
      });

      await expect(d).toHaveAccessibleName("D, 14:00");
      await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
      // O clique seguinte, de verdade, abre os detalhes.
      await d.click();
      await expect(new PopoverDetalhes(page).titulo).toHaveText("D");
      expect(pedidos).toEqual([]);
    });
  }
});

test.describe("faixa \"dia inteiro\"", () => {
  test("para a faixa \"dia inteiro\" tira a hora, e de volta à grade põe a hora do trecho sob o ponteiro", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(TER_06), "D")),
      grade.diaInteiro(QUA_07),
    );
    const naFaixa = grade.tarefa(grade.diaInteiro(QUA_07), "D");
    await expect(naFaixa).toHaveAccessibleName("D");
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveCount(0);

    // O ponteiro fica 11,2 px abaixo das 09:30 (o trecho das 09:30 tem
    // 12 px); o topo do item, pego a 4 px, ficaria mais perto das 09:45.
    await arrastar(page, grade.pega(naFaixa), await grade.noHorario(TER_06, minutos(9, 39)));

    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 09:30");
    await expect(grade.tarefa(grade.diaInteiro(QUA_07), "D")).toHaveCount(0);
  });
});

test.describe("clique e arraste", () => {
  test("um clique abre os detalhes; andar menos que o limiar ainda é clique, e mais que ele é arraste", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    const pedidos = pedidosDeMover(page);

    await d.click();
    await expect(detalhes.titulo).toHaveText("D");
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    await pressionarEAndar(page, d, 4);
    await expect(detalhes.titulo).toHaveText("D");
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    // 6 px na horizontal: é arraste, solto no mesmo dia e na mesma hora.
    await pressionarEAndar(page, d, 6);
    await expect(d).toHaveAccessibleName("D, 14:00");
    await expect(detalhes.dialogo).toHaveCount(0);

    // O clique seguinte, de verdade, abre os detalhes de novo.
    await d.click();
    await expect(detalhes.titulo).toHaveText("D");
    expect(pedidos).toEqual([]);
  });
});

test.describe("Mês", () => {
  test("arrastar para outro dia muda o dia e mantém a hora", async ({ page }) => {
    await entrar(page, "/mes/2026/10/6");
    const mes = new GradeMensal(page);

    await arrastar(page, mes.tarefa(mes.celula(TER_06), "D"), mes.celula(SEX_09));

    await expect(mes.tarefa(mes.celula(SEX_09), "D")).toHaveAccessibleName("D, 14:00");
    await expect(mes.tarefa(mes.celula(TER_06), "D")).toHaveCount(0);
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
  });

  test("uma tarefa de dentro do \"+N mais\" também muda de dia, e o popover fecha quando o arraste começa", async ({
    page,
  }) => {
    await entrar(page, "/mes/2026/10/6");
    const mes = new GradeMensal(page);
    await mes.mais(mes.celula(SEG_12)).click();
    const popover = mes.popoverDoDia(SEG_12);

    // Aberto, o popover cobriria as células vizinhas; ele fecha antes de
    // soltar (depois de soltar, 12/10 já não tem "+N mais" e ele sumiria
    // de qualquer jeito).
    await arrastar(page, mes.tarefa(popover, "Beta"), mes.celula(QUI_15), {
      antesDeSoltar: async () => {
        await expect(popover).toHaveCount(0);
      },
    });

    await expect(mes.tarefa(mes.celula(QUI_15), "Beta")).toHaveAccessibleName("Beta, 08:00");
    await expect(mes.tarefa(mes.celula(SEG_12), "Beta")).toHaveCount(0);
    await expect(new PopoverDetalhes(page).dialogo).toHaveCount(0);
  });
});

test.describe("repetida", () => {
  test("\"Esta tarefa\" move só a ocorrência, mesmo a que já tinha sido movida", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    // A ocorrência de 30/09, mostrada na sexta 02/10.
    const deTrinta = grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00");

    await arrastar(page, grade.pega(deTrinta), await grade.noHorario(QUI_01, minutos(9)));
    await expect(escopo.opcoes).toHaveCount(3);
    await expect(escopo.opcao("Esta tarefa")).toBeChecked();
    await escopo.escolher("Esta tarefa");

    await expect(grade.tarefa(grade.coluna(QUI_01), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00",
    );
    const naSexta = grade.tarefa(grade.coluna(SEX_02), "Caminhada");
    await expect(naSexta).toHaveCount(1);
    await expect(naSexta).toHaveAccessibleName("Caminhada, 07:00, concluída");
    await expect(grade.tarefa(grade.coluna(SAB_03), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 07:00",
    );
    await expect(grade.tarefa(grade.coluna(QUA_30_09), "Caminhada")).toHaveCount(0);
  });

  test("\"Esta e as seguintes\" move a ocorrência e as próximas, e não as anteriores", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    const concluida = grade.tarefaChamada(
      grade.coluna(SEX_02),
      "Caminhada, 07:00, concluída",
    );

    await arrastar(page, grade.pega(concluida), await grade.noHorario(SEX_02, minutos(9)));
    await escopo.escolher("Esta e as seguintes");

    await expect(
      grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 09:00, concluída"),
    ).toBeVisible();
    // A de 30/09 (mostrada na sexta) é anterior: fica.
    await expect(grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00")).toBeVisible();
    await expect(grade.tarefa(grade.coluna(SEX_02), "Caminhada")).toHaveCount(2);
    await expect(grade.tarefa(grade.coluna(SAB_03), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00",
    );
  });

});

test.describe("repetida: todas", () => {
  test("\"Todas as tarefas\" anda a série inteira os mesmos dias e põe a hora nova", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    const sabado = grade.tarefa(grade.coluna(SAB_03), "Caminhada");

    await arrastar(page, grade.pega(sabado), await grade.noHorario(SEX_02, minutos(9)));
    await escopo.escolher("Todas as tarefas");

    // Um dia para trás: a série vai de 29/09 a 02/10 às 09:00; a exclusão de
    // 01/10 vai para 30/09, a conclusão de 02/10 para 01/10, e a edição de
    // 30/09 é descartada.
    await expect(grade.tarefa(grade.coluna(TER_29_09), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00",
    );
    await expect(grade.tarefa(grade.coluna(QUA_30_09), "Caminhada")).toHaveCount(0);
    await expect(grade.tarefa(grade.coluna(QUI_01), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00, concluída",
    );
    const naSexta = grade.tarefa(grade.coluna(SEX_02), "Caminhada");
    await expect(naSexta).toHaveCount(1);
    await expect(naSexta).toHaveAccessibleName("Caminhada, 09:00");
    await expect(sabado).toHaveCount(0);
  });

  test("\"Todas as tarefas\" numa ocorrência já movida, mudando só a hora, não anda a série", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    // A de 30/09, mostrada na sexta 02/10: o dia não muda, então o pedido não
    // leva a data (levar 02/10 andaria a série dois dias).
    const deTrinta = grade.tarefaChamada(grade.coluna(SEX_02), "Caminhada, 07:00");

    await arrastar(page, grade.pega(deTrinta), await grade.noHorario(SEX_02, minutos(9)));
    await escopo.escolher("Todas as tarefas");

    // A série fica de 30/09 a 03/10, agora às 09:00; a edição que movia a de
    // 30/09 é descartada, e ela volta ao dia dela.
    await expect(grade.tarefa(grade.coluna(QUA_30_09), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00",
    );
    await expect(grade.tarefa(grade.coluna(QUI_01), "Caminhada")).toHaveCount(0);
    const naSexta = grade.tarefa(grade.coluna(SEX_02), "Caminhada");
    await expect(naSexta).toHaveCount(1);
    await expect(naSexta).toHaveAccessibleName("Caminhada, 09:00, concluída");
    await expect(grade.tarefa(grade.coluna(SAB_03), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 09:00",
    );
  });
});

test.describe("repetida: cancelar", () => {
  test("cancelar o escopo devolve o bloco ao lugar, sem chamar a API", async ({ page }) => {
    await entrar(page, "/semana/2026/10/2");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, MOVER_RECORRENTE);
    await grade.rolarAte("06:00");
    const pedidos = pedidosDeMover(page);

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(SAB_03), "Caminhada")),
      await grade.noHorario(QUI_01, minutos(9)),
    );
    await escopo.cancelar.click();
    await expect(escopo.dialogo).toHaveCount(0);

    await expect(grade.tarefa(grade.coluna(SAB_03), "Caminhada")).toHaveAccessibleName(
      "Caminhada, 07:00",
    );
    await expect(grade.tarefa(grade.coluna(QUI_01), "Caminhada")).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });
});

test.describe("depois de soltar", () => {
  test("mover uma tarefa concluída de hoje para amanhã leva os pontos dela para a carga de amanhã, e a semana não muda", async ({
    page,
  }) => {
    // Hoje e amanhã mostram a carga planejada, não o % (fase 36).
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const hoje = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(TER_06));
    const amanha = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(QUA_07));
    await expect(hoje).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");
    await expect(amanha).toHaveAccessibleName("Planejado do dia: 5 pts");

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.diaInteiro(TER_06), "C")),
      grade.diaInteiro(QUA_07),
    );

    await expect(grade.tarefa(grade.diaInteiro(QUA_07), "C")).toHaveAccessibleName(
      "C, concluída",
    );
    // Hoje fica só D (2, das 14:00 às 14:30), e amanhã ganha os 8 da C. A
    // semana não muda: C, futura e concluída, ainda conta.
    await expect(hoje).toHaveAccessibleName("Planejado do dia: 2 pts · 30 min");
    await expect(amanha).toHaveAccessibleName("Planejado do dia: 13 pts");
    await expect(produtividade.indicador).toHaveText("78%");
  });

  test("o bloco fica no destino enquanto a API responde", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const { pedido, liberar } = await segurarResposta(page, "**/tarefas/4", "PATCH");

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(TER_06), "D")),
      await grade.noHorario(QUI_08, minutos(16, 30)),
    );
    await pedido;

    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveAccessibleName("D, 16:30");
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveCount(0);
    const resposta = page.waitForResponse(
      (r) => r.request().method() === "PATCH" && r.url().endsWith("/tarefas/4"),
    );
    liberar();
    expect((await resposta).ok()).toBe(true);

    await page.reload();
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveAccessibleName("D, 16:30");
  });

  test("se a API falhar, o bloco volta e aparece o erro", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    await page.route("**/tarefas/4", (rota) =>
      rota.request().method() === "PATCH" ? rota.abort() : rota.continue(),
    );

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(TER_06), "D")),
      await grade.noHorario(QUI_08, minutos(16, 30)),
    );

    await expect(page.getByRole("alert")).toHaveText(FALHA_AO_MOVER);
    await expect(grade.tarefa(grade.coluna(TER_06), "D")).toHaveAccessibleName("D, 14:00");
    await expect(grade.tarefa(grade.coluna(QUI_08), "D")).toHaveCount(0);
  });
});

// A massa da duração (api/sql/teste/040, fase 24), na semana de 21 a
// 27/06/2026: "Escrever o relatorio" (id 40), seg 22/06, 14:00 – 16:30;
// "Plantao", qua 24/06, 23:00 – 07:00 (a manhã na quinta); "Revisar as
// provas", sex 26/06, 22:00 – 01:00 (a manhã no sábado); "Viagem de onibus",
// sáb 27/06, 23:00 – 07:00 (a manhã no domingo 28/06, a véspera no Dia dele).
const SEG_22_JUN = "segunda-feira, 22 de junho de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const SEX_26_JUN = "sexta-feira, 26 de junho de 2026";
const SAB_27_JUN = "sábado, 27 de junho de 2026";
const DOM_28_JUN = "domingo, 28 de junho de 2026";

test.describe("duração", () => {
  test("o bloco que anda, o solto e o gravado têm a duração da tarefa: arrastar a mantém", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);
    const relatorio = grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio");
    const { pedido, liberar } = await segurarResposta(page, "**/tarefas/40", "PATCH");

    await arrastar(page, grade.pega(relatorio), await grade.noHorario(SEG_22_JUN, minutos(10)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toHaveAccessibleName(
          "Movendo: Escrever o relatorio, 10:00",
        );
        expect(
          await grade.minutosDaAltura(grade.fantasmaDoArraste, SEG_22_JUN),
        ).toBeCloseTo(150, 0);
      },
    });
    await pedido;

    // Enquanto a API responde, o bloco já está no destino, com a duração.
    await expect(relatorio).toHaveAccessibleName("Escrever o relatorio, 10:00");
    expect(await grade.minutosDaAltura(relatorio, SEG_22_JUN)).toBeCloseTo(150, 0);
    const resposta = page.waitForResponse(
      (r) => r.request().method() === "PATCH" && r.url().endsWith("/tarefas/40"),
    );
    liberar();
    expect((await resposta).ok()).toBe(true);

    await page.reload();
    await expect(relatorio).toHaveAccessibleName("Escrever o relatorio, 10:00");
    expect(await grade.minutoDoTopo(relatorio, SEG_22_JUN)).toBeCloseTo(minutos(10), 0);
    expect(await grade.minutosDaAltura(relatorio, SEG_22_JUN)).toBeCloseTo(150, 0);
    expect(await grade.linhasDoTexto(relatorio)).toEqual([
      "Escrever o relatorio",
      "10:00 – 12:30",
    ]);
  });
});

test.describe("duração: faixa \"dia inteiro\"", () => {
  test("da grade para a faixa tira a hora e o término, e da faixa para a grade a tarefa ganha 1 h", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);

    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio")),
      grade.diaInteiro(SEG_22_JUN),
    );
    const naFaixa = grade.tarefa(grade.diaInteiro(SEG_22_JUN), "Escrever o relatorio");
    await expect(naFaixa).toHaveAccessibleName("Escrever o relatorio");
    await expect(grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio")).toHaveCount(0);

    // O ponteiro cai no trecho das 11:00 (4 px abaixo das 11:05).
    await arrastar(page, grade.pega(naFaixa), await grade.noHorario(SEG_22_JUN, minutos(11, 5)), {
      antesDeSoltar: async () => {
        await expect(grade.fantasmaDoArraste).toHaveAccessibleName(
          "Movendo: Escrever o relatorio, 11:00",
        );
        expect(
          await grade.minutosDaAltura(grade.fantasmaDoArraste, SEG_22_JUN),
        ).toBeCloseTo(60, 0);
      },
    });
    const deVolta = grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio");
    await expect(deVolta).toHaveAccessibleName("Escrever o relatorio, 11:00");

    await page.reload();
    await expect(deVolta).toHaveAccessibleName("Escrever o relatorio, 11:00");
    expect(await grade.minutosDaAltura(deVolta, SEG_22_JUN)).toBeCloseTo(60, 0);
    expect(await grade.linhasDoTexto(deVolta)).toEqual([
      "Escrever o relatorio",
      "11:00 – 12:00",
    ]);
  });
});

test.describe("duração: meia-noite", () => {
  test("a tarefa das 22:00 à 01:00 arrastada para as 23:00 passa a ir até as 02:00, nas duas colunas", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);
    await grade.rolarAte("16:00");
    const noite = grade.tarefa(grade.coluna(SEX_26_JUN), "Revisar as provas");

    await arrastar(page, grade.pega(noite), await grade.noHorario(SEX_26_JUN, minutos(23)), {
      antesDeSoltar: async () => {
        // O bloco que anda tem as 3 h da tarefa, e não só a parte da noite.
        expect(
          await grade.minutosDaAltura(grade.fantasmaDoArraste, SEX_26_JUN),
        ).toBeCloseTo(180, 0);
      },
    });
    await expect(noite).toHaveAccessibleName("Revisar as provas, 23:00");

    await page.reload();
    await expect(noite).toHaveAccessibleName("Revisar as provas, 23:00");
    expect(await grade.minutoDoTopo(noite, SEX_26_JUN)).toBeCloseTo(minutos(23), 0);
    expect(await grade.minutosDaAltura(noite, SEX_26_JUN)).toBeCloseTo(60, 0);
    expect(await grade.linhasDoTexto(noite)).toEqual(["Revisar as provas", "23:00 – 02:00"]);
    const manha = grade.tarefa(grade.coluna(SAB_27_JUN), "Revisar as provas");
    expect(await grade.minutoDoTopo(manha, SAB_27_JUN)).toBeCloseTo(0, 0);
    expect(await grade.minutosDaAltura(manha, SAB_27_JUN)).toBeCloseTo(120, 0);
  });

  test("a parte da manhã não se arrasta: o ponteiro sobre ela é o de clique, e arrastá-la não move a tarefa", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);
    const pedidos = pedidosDeMover(page);
    await grade.rolarAte("01:00");
    const manha = grade.tarefa(grade.coluna(QUI_25_JUN), "Plantao");

    expect(await grade.cursor(manha)).toBe("pointer");
    // Pega a manhã perto das 04:00 (a meia-noite ficou acima da rolagem).
    await arrastar(
      page,
      { locator: manha, posicao: { x: 20, y: 200 } },
      await grade.noHorario(SEX_26_JUN, minutos(3)),
      {
        antesDeSoltar: async () => {
          await expect(grade.fantasmaDoArraste).toHaveCount(0);
        },
      },
    );

    await expect(manha).toHaveAccessibleName("Plantao, 23:00");
    expect(await grade.minutoDoTopo(manha, QUI_25_JUN)).toBeCloseTo(0, 0);
    await expect(grade.tarefa(grade.coluna(SEX_26_JUN), "Plantao")).toHaveCount(0);
    await expect(new PopoverCriacao(page).dialogo).toHaveCount(0);
    expect(pedidos).toEqual([]);
  });
});

test.describe("duração: a manhã no Dia", () => {
  test("pressionar a manhã, andar e soltar num vazio da mesma coluna não abre a criação nem move; o clique abre os detalhes", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/6/28");
    const grade = new GradeHorarios(page);
    const pedidos = pedidosDeMover(page);
    await grade.rolarAte("01:00");
    const manha = grade.tarefa(grade.coluna(DOM_28_JUN), "Viagem de onibus");

    // Pega a manhã perto das 04:00 e solta às 10:00, num vazio da coluna.
    await arrastar(
      page,
      { locator: manha, posicao: { x: 20, y: 200 } },
      await grade.noHorario(DOM_28_JUN, minutos(10)),
    );

    // O clique da soltura cai na coluna, e a criação abriria nele mesmo. A
    // volta pela página garante que ele já foi tratado antes de conferir.
    await page.evaluate(() => undefined);
    const criacao = new PopoverCriacao(page);
    await expect(criacao.dialogo).toHaveCount(0);
    await expect(grade.fantasma(grade.coluna(DOM_28_JUN))).toHaveCount(0);
    expect(await grade.minutoDoTopo(manha, DOM_28_JUN)).toBeCloseTo(0, 0);
    expect(pedidos).toEqual([]);

    // O clique sem andar continua abrindo os detalhes.
    await manha.click();
    await expect(new PopoverDetalhes(page).titulo).toHaveText("Viagem de onibus");
    await expect(criacao.dialogo).toHaveCount(0);
  });
});
