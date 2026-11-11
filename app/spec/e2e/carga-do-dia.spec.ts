import { expect, test, type Page } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { cortadoComReticencias } from "./suporte/celular";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A carga planejada no cabeçalho dos dias (escopo v2.1 §2, fase 36): no Dia e
// na Semana, hoje e os dias futuros mostram o planejado (GET /analise/dias),
// e os dias antes de hoje, o %.
//
// A massa é a do design §4.1 (api/sql/teste/010, bloco 1), com "hoje" =
// terça, 06/10/2026, 10:00. A carga soma todas as tarefas do dia, de
// qualquer estado:
//   dom 04: A (5, concluída)                -> 100% (antes de hoje)
//   seg 05: B (3, pendente)                 -> 0%   (antes de hoje)
//   ter 06: C (8, dia inteiro, concluída) e D (2, 14:00 - 14:30)
//                                           -> "10 pts · 30 min" (1 sem duração fora)
//   qua 07: E (5, dia inteiro, adiantada)   -> "5 pts"
//   qui 08: F (10, dia inteiro, pendente)   -> "10 pts"
//   sex 09 e sáb 10: nada                   -> nada
// A meia-noite usa a massa da grade (api/sql/teste/040), com "hoje" = domingo,
// 21/06/2026: a que atravessa a meia-noite conta inteira no dia do início.
// O cenário da criação altera tarefas: a massa é restaurada antes de cada
// cenário e no fim do arquivo.
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const QUA_24_JUN = "quarta-feira, 24 de junho de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const SAB_27_JUN = "sábado, 27 de junho de 2026";
const DOM_28_JUN = "domingo, 28 de junho de 2026";
const DOMINGO_21_DE_JUNHO = new Date("2026-06-21T10:00:00-03:00");

type Caixa = { x: number; y: number; width: number; height: number };

/** As duas caixas têm alguma área em comum. */
function seCruzam(a: Caixa, b: Caixa): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/** Registra as URLs pedidas à API que casam com `trecho`, daqui em diante. */
function espiar(page: Page, trecho: string): string[] {
  const pedidos: string[] = [];
  page.on("request", (requisicao) => {
    if (requisicao.url().includes(trecho)) {
      pedidos.push(requisicao.url());
    }
  });
  return pedidos;
}

/** Minuto do dia de uma hora cheia. */
function minutos(hora: number): number {
  return hora * 60;
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("na Semana de hoje", () => {
  test("os dias antes de hoje mostram o %, e hoje e os futuros, a carga da massa, com o detalhe no hover", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const coluna = (nome: string) => casca.areaPrincipal.coluna(nome);
    const planejado = (nome: string) => produtividade.planejadoDoDia(coluna(nome));

    await expect(produtividade.doDia(coluna(DOM_04))).toHaveText("100%");
    await expect(produtividade.doDia(coluna(SEG_05))).toHaveText("0%");
    await expect(planejado(DOM_04)).toHaveCount(0);
    await expect(planejado(SEG_05)).toHaveCount(0);

    // Hoje mostra a carga, não o %.
    await expect(planejado(TER_06)).toHaveAccessibleName(
      "Planejado do dia: 10 pts · 30 min",
    );
    await expect(planejado(TER_06)).toHaveAttribute(
      "title",
      "Planejado: 10 pontos e 30 min. Horas: só tarefas com duração (1 sem duração fora).",
    );
    await expect(produtividade.doDia(coluna(TER_06))).toHaveCount(0);

    // Só com tarefas de dia inteiro: só os pontos, e o hover sem as horas.
    await expect(planejado(QUA_07)).toHaveAccessibleName("Planejado do dia: 5 pts");
    await expect(planejado(QUA_07)).toHaveText("5 pts");
    await expect(planejado(QUA_07)).toHaveAttribute("title", "Planejado: 5 pontos.");
    await expect(planejado(QUI_08)).toHaveAccessibleName("Planejado do dia: 10 pts");
    await expect(planejado(QUI_08)).toHaveAttribute("title", "Planejado: 10 pontos.");

    // Dia sem tarefa não mostra nada.
    for (const vazio of [SEX_09, SAB_10]) {
      await expect(planejado(vazio)).toHaveCount(0);
      await expect(produtividade.doDia(coluna(vazio))).toHaveCount(0);
    }
  });

  test("os textos: um ponto no singular, as horas no formato da Análise e o hover do que a carga soma", async ({
    page,
  }) => {
    await page.route("**/analise/dias?**", (rota) =>
      rota.fulfill({
        json: [
          { data: "2026-10-06", pontos: 12, minutos: 300, diaInteiro: 2 },
          { data: "2026-10-07", pontos: 1, minutos: 45, diaInteiro: 0 },
          { data: "2026-10-08", pontos: 12, minutos: 330, diaInteiro: 1 },
          { data: "2026-10-09", pontos: 3, minutos: 0, diaInteiro: 3 },
          { data: "2026-10-10", pontos: 1, minutos: 0, diaInteiro: 1 },
        ],
      }),
    );
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const planejado = (nome: string) =>
      produtividade.planejadoDoDia(casca.areaPrincipal.coluna(nome));

    const esperados = [
      [
        TER_06,
        "12 pts · 5 h",
        "Planejado: 12 pontos e 5 h. Horas: só tarefas com duração (2 sem duração fora).",
      ],
      [
        QUA_07,
        "1 pt · 45 min",
        "Planejado: 1 ponto e 45 min. Horas: só tarefas com duração.",
      ],
      [
        QUI_08,
        "12 pts · 5 h 30",
        "Planejado: 12 pontos e 5 h 30. Horas: só tarefas com duração (1 sem duração fora).",
      ],
      [SEX_09, "3 pts", "Planejado: 3 pontos."],
      [SAB_10, "1 pt", "Planejado: 1 ponto."],
    ] as const;
    for (const [dia, texto, detalhe] of esperados) {
      await expect(planejado(dia)).toHaveAccessibleName(`Planejado do dia: ${texto}`);
      await expect(planejado(dia)).toHaveAttribute("title", detalhe);
    }
  });
});

test.describe("depois de uma alteração", () => {
  test("criar uma tarefa num dia futuro atualiza a carga dele; excluí-la a tira, e o desfazer a devolve", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const avisos = new AvisoDesfazer(page);
    const quinta = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(QUI_08));
    await expect(quinta).toHaveAccessibleName("Planejado do dia: 10 pts");

    // Das 10:00 às 11:00 (a duração padrão), com o peso padrão (5).
    await grade.clicarNoHorario(QUI_08, minutos(10));
    await new PopoverCriacao(page).criar("Revisão do carro");

    await expect(quinta).toHaveAccessibleName("Planejado do dia: 15 pts · 1 h");
    await expect(quinta).toHaveAttribute(
      "title",
      "Planejado: 15 pontos e 1 h. Horas: só tarefas com duração (1 sem duração fora).",
    );

    await grade.tarefa(grade.coluna(QUI_08), "Revisão do carro").click();
    await new PopoverDetalhes(page).excluir.click();
    await expect(avisos.aviso).toContainText("Tarefa excluída");
    await expect(quinta).toHaveAccessibleName("Planejado do dia: 10 pts");

    await avisos.desfazer.click();
    await expect(quinta).toHaveAccessibleName("Planejado do dia: 15 pts · 1 h");
  });
});

test.describe("a meia-noite", () => {
  test("a tarefa que atravessa a meia-noite conta inteira no dia do início", async ({
    page,
  }) => {
    await fixarRelogio(page, DOMINGO_21_DE_JUNHO);
    const casca = await entrar(page, "/semana/2026/6/24");
    const produtividade = new Produtividade(page);
    const planejado = (nome: string) =>
      produtividade.planejadoDoDia(casca.areaPrincipal.coluna(nome));

    // Qua 24/06: 14:00 - 15:00, 15:00 - 16:00 e o plantão das 23:00 às 07:00
    // (8 h, inteiras na quarta). Qui 25/06: 10 + 45 + 30 min, sem a manhã do
    // plantão.
    await expect(planejado(QUA_24_JUN)).toHaveAccessibleName(
      "Planejado do dia: 15 pts · 10 h",
    );
    await expect(planejado(QUI_25_JUN)).toHaveAccessibleName(
      "Planejado do dia: 15 pts · 1 h 25",
    );
    // Sáb 27/06: a viagem das 23:00 às 07:00, que entra na semana seguinte.
    await expect(planejado(SAB_27_JUN)).toHaveAccessibleName(
      "Planejado do dia: 5 pts · 8 h",
    );

    await casca.cabecalho.proximo.click();
    await casca.esperarCaminho("/semana/2026/7/1");
    // Dom 28/06: só a de dia inteiro; a manhã da viagem não soma horas.
    await expect(planejado(DOM_28_JUN)).toHaveAccessibleName(
      "Planejado do dia: 5 pts",
    );
  });
});

test.describe("cabe no cabeçalho", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("na Semana, a 1280 px e com a gaveta aberta, a carga não cobre o nome nem o número do dia, e quebra em duas linhas, com os pontos em cima", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const area = casca.areaPrincipal;
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(casca.gaveta.regiao).toBeVisible();

    for (const [dia, texto] of [
      [TER_06, "10 pts · 30 min"],
      [QUA_07, "5 pts"],
      [QUI_08, "10 pts"],
    ] as const) {
      const planejado = produtividade.planejadoDoDia(area.coluna(dia));
      await expect(planejado).toHaveAccessibleName(`Planejado do dia: ${texto}`);
      const caixa = await grade.caixa(planejado);
      const coluna = await grade.caixa(area.coluna(dia));
      expect(seCruzam(caixa, await grade.caixa(area.nomeDoDia(dia)))).toBe(false);
      expect(seCruzam(caixa, await grade.caixa(area.numeroDoDia(dia)))).toBe(false);
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(coluna.x + coluna.width);
    }

    const hoje = produtividade.planejadoDoDia(area.coluna(TER_06));
    const pontos = await grade.caixa(produtividade.parteDoPlanejado(hoje, "10 pts"));
    const horas = await grade.caixa(produtividade.parteDoPlanejado(hoje, "30 min"));
    expect(horas.y).toBeGreaterThanOrEqual(pontos.y + pontos.height);
  });

  test("no Dia, onde há espaço, a carga fica numa linha só", async ({ page }) => {
    const casca = await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    const hoje = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(TER_06));
    await expect(hoje).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");

    const pontos = await grade.caixa(produtividade.parteDoPlanejado(hoje, "10 pts"));
    const horas = await grade.caixa(produtividade.parteDoPlanejado(hoje, "30 min"));
    expect(horas.y).toBe(pontos.y);
    expect(horas.x).toBeGreaterThan(pontos.x + pontos.width);
  });
});

test.describe("cabe no cabeçalho estreito", () => {
  // O largo começa em 1024 px (LARGURA_LAYOUT_LARGO_PX); com a gaveta aberta,
  // a coluna da Semana tem 95 px, e a carga, ao lado do nome, uns 24 px.
  test.use({ viewport: { width: 1024, height: 720 } });

  test("na Semana, a 1024 px e com a gaveta aberta, a carga não desce sobre o número do dia nem cobre o nome, e o que não cabe é cortado pela direita", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const area = casca.areaPrincipal;
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(casca.gaveta.regiao).toBeVisible();

    const planejado = produtividade.planejadoDoDia(area.coluna(TER_06));
    await expect(planejado).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");
    const caixa = await grade.caixa(planejado);
    expect(seCruzam(caixa, await grade.caixa(area.nomeDoDia(TER_06)))).toBe(false);
    expect(seCruzam(caixa, await grade.caixa(area.numeroDoDia(TER_06)))).toBe(false);

    // "10 pts" (31 px) não cabe nos 23,5 px: o corte é pela direita, com
    // reticências ("10 …" sobre "30 …"), e nunca pela esquerda, que
    // mostraria outro número ("0 pts"). O nome e o detalhe continuam com a
    // carga inteira.
    for (const texto of ["10 pts", "30 min"]) {
      const parte = produtividade.parteDoPlanejado(planejado, texto);
      expect((await grade.caixa(parte)).x).toBeGreaterThanOrEqual(caixa.x);
      expect(await cortadoComReticencias(parte)).toBe(true);
    }
    await expect(planejado).toHaveAttribute(
      "title",
      "Planejado: 10 pontos e 30 min. Horas: só tarefas com duração (1 sem duração fora).",
    );
  });
});

test.describe("onde a carga não vai", () => {
  test("a Análise não pede a carga nem os % por dia", async ({ page }) => {
    const carga = espiar(page, "/analise/dias");
    const dias = espiar(page, "/produtividade/dias");
    const analiseCarregada = page.waitForResponse((resposta) =>
      resposta.url().includes("/analise?de=2026-10-04"),
    );
    const produtividadeCarregada = page.waitForResponse((resposta) =>
      resposta.url().includes("/produtividade?de=2026-10-04"),
    );
    await entrar(page, "/analise/semana/2026/10/6");
    await analiseCarregada;
    await produtividadeCarregada;
    const analise = new PaginaAnalise(page);

    await expect(analise.tabela).toBeVisible();
    // A semana às 10:00: só a A e a B terminaram, 5 de 8 (design §4.1).
    await expect(new Produtividade(page).indicador).toHaveText("62%");
    expect(carga).toEqual([]);
    expect(dias).toEqual([]);
  });
});

test.describe("ao voltar do Dia", () => {
  test("a carga de antes não volta com a Semana: o dia fica sem carga até a resposta nova chegar", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const produtividade = new Produtividade(page);
    const quinta = casca.areaPrincipal.coluna(QUI_08);
    await expect(produtividade.planejadoDoDia(quinta)).toHaveAccessibleName(
      "Planejado do dia: 10 pts",
    );

    // No Dia, a carga pedida é a de um dia só (outra consulta).
    await casca.cabecalho.escolherVisao("Dia");
    await casca.esperarCaminho("/dia/2026/10/6");
    await expect(
      produtividade.planejadoDoDia(casca.areaPrincipal.coluna(TER_06)),
    ).toHaveAccessibleName("Planejado do dia: 10 pts · 30 min");

    // De volta à Semana, com a resposta nova presa: o pedido saiu, a semana
    // está na tela, e a quinta não mostra a carga que veio antes do Dia.
    const carga = await segurarResposta(page, "**/analise/dias?**", "GET");
    await casca.cabecalho.escolherVisao("Semana");
    await casca.esperarCaminho("/semana/2026/10/6");
    await carga.pedido;
    await expect(quinta).toBeVisible();
    await expect(produtividade.planejadoDoDia(quinta)).toHaveCount(0);

    carga.liberar();
    await expect(produtividade.planejadoDoDia(quinta)).toHaveAccessibleName(
      "Planejado do dia: 10 pts",
    );
  });
});
