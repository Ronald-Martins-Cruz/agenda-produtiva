import { expect, test, type Page } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import {
  MetasDaSemana,
  MetasPelaApi,
  semRolagemHorizontalDentro,
  type NovaMeta,
} from "./suporte/MetasDaSemana";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { andarAte, fixarRelogio, QUARTA_10H, TERCA_14H30 } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// O painel "Metas da semana" da gaveta da Agenda (escopo v3.2 §4.2, fase 60).
// "Hoje" = terça, 06/10/2026; a semana exibida vai de 04 a 10/10. A massa não
// tem metas: cada cenário cria as suas pela API, no usuário 1 (010-tarefas):
// - FAR › Habilidades sociais: C (ter 06/10, dia inteiro, concluída), D (ter
//   06/10, 14:00 – 14:30, pendente), a Reunião com a equipe (sex 02/10,
//   pendente) e o Entregar o relatorio (ter 20/10, 15:00 – 15:30, concluído
//   adiantado, em 06/10).
// As vezes contam só as concluídas que já terminaram (design §4.5): às 10:00
// de terça, nem a C (sem hora, termina com o dia) nem a D terminaram, e a
// semanal de Habilidades sociais está em 0. Os números são os da API; a
// tela só os escreve. Os cenários gravam: cada um começa da massa, e o
// arquivo a devolve no fim.
const HOJE = "2026-10-06";
const HABILIDADES = "FAR › Habilidades sociais";
const TER_06 = "terça-feira, 6 de outubro de 2026";
/** Quarta, 21/10, 10:00: a C e o relatório de 20/10 já terminaram. */
const QUARTA_21_10H = new Date("2026-10-21T10:00:00-03:00");

const SEMANAL_DE_HABILIDADES: NovaMeta = {
  alvo: "Habilidades sociais",
  medida: "vezes",
  periodo: "semanal",
  valor: 3,
};

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Entra na agenda, cria as metas pela API e abre a agenda de novo, com elas. */
async function entrarComMetas(
  page: Page,
  caminho: string,
  metas: readonly NovaMeta[],
  hoje = HOJE,
) {
  const casca = await entrar(page, caminho);
  const api = new MetasPelaApi(page);
  const ids: number[] = [];
  for (const meta of metas) {
    ids.push(await api.criar(meta, hoje));
  }
  await casca.abrir(caminho);
  return { casca, api, ids, metas: new MetasDaSemana(page) };
}

test.describe("as metas da semana exibida", () => {
  test("uma semanal de vezes mostra o número da semana; concluir uma tarefa da subcategoria o aumenta na hora, e desfazer o devolve", async ({
    page,
  }) => {
    // Na quarta, a terça acabou: a C conta, e a D, concluída, conta também.
    await page.clock.pauseAt(QUARTA_10H);
    const { metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      SEMANAL_DE_HABILIDADES,
    ]);
    await expect(metas.linhas).toHaveCount(1);
    await expect(metas.naLinha(HABILIDADES, "1 de 3 vezes")).toBeVisible();
    await expect(metas.barra(HABILIDADES)).toHaveAttribute("aria-valuenow", "33");

    const grade = new GradeHorarios(page);
    await grade.tarefa(grade.coluna(TER_06), "D").click();
    await new PopoverDetalhes(page).concluir.click();
    await expect(metas.naLinha(HABILIDADES, "2 de 3 vezes")).toBeVisible();

    await new AvisoDesfazer(page).desfazer.click();
    await expect(metas.naLinha(HABILIDADES, "1 de 3 vezes")).toBeVisible();
  });

  test("uma fixa que cruza a semana mostra o número do período inteiro e o fim, também no Dia", async ({
    page,
  }) => {
    // Na quarta, 21/10, a C (06/10) e o relatório (20/10) já terminaram.
    await page.clock.pauseAt(QUARTA_21_10H);
    const { casca, metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      {
        alvo: "Habilidades sociais",
        medida: "vezes",
        periodo: "fixo",
        de: "2026-10-01",
        ate: "2026-12-31",
        valor: 5,
      },
    ]);
    // A semana só tem a C; o período inteiro tem também o relatório de 20/10.
    await expect(metas.naLinha(HABILIDADES, "2 de 5 vezes · até 31/12")).toBeVisible();

    await casca.cabecalho.escolherVisao("Dia");
    await casca.esperarCaminho("/dia/2026/10/6");
    await expect(metas.linhas).toHaveCount(1);
    await expect(metas.naLinha(HABILIDADES, "2 de 5 vezes · até 31/12")).toBeVisible();
  });

  test("na semana anterior à criação, a semanal não aparece; voltar à semana dela a traz de volta", async ({
    page,
  }) => {
    const { casca, metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      SEMANAL_DE_HABILIDADES,
    ]);
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();

    await casca.cabecalho.anterior.click();
    await casca.esperarCaminho("/semana/2026/9/29");
    await expect(metas.texto("Nenhuma meta nesta semana.")).toBeVisible();
    await expect(metas.linhas).toHaveCount(0);

    await casca.cabecalho.proximo.click();
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();
    await expect(metas.texto("Nenhuma meta nesta semana.")).toHaveCount(0);
  });

  test("depois de mudar o valor da semanal, a semana antiga continua com o valor que valia nela", async ({
    page,
  }) => {
    // Criada na semana de 27/09 com 3 vezes; nesta semana, passou a 5.
    const { casca, api, ids, metas } = await entrarComMetas(
      page,
      "/semana/2026/10/6",
      [SEMANAL_DE_HABILIDADES],
      "2026-09-29",
    );
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();
    await api.mudarValor(ids[0] ?? 0, 5, HOJE);
    await casca.abrir("/semana/2026/10/6");
    await expect(metas.naLinha(HABILIDADES, "0 de 5 vezes")).toBeVisible();

    // A semana de 27/09 a 03/10 acabou sem nenhuma (a Reunião ficou pendente).
    await casca.cabecalho.anterior.click();
    await casca.esperarCaminho("/semana/2026/9/29");
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();
    await expect(metas.naLinha(HABILIDADES, "✗")).toBeVisible();
  });

});

test.describe("o que termina com a tela aberta", () => {
  test("a tarefa concluída antes de terminar só entra na meta quando termina, sem recarregar a página", async ({
    page,
  }) => {
    const { metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      SEMANAL_DE_HABILIDADES,
    ]);
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();

    // A D (14:00 – 14:30), concluída às 10:00, ainda não terminou.
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");
    await d.click();
    await new PopoverDetalhes(page).concluir.click();
    await expect(d).toHaveAccessibleName("D, 14:00, concluída");
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();

    // A tela fica aberta até as 14:30, quando a D termina.
    await andarAte(page, TERCA_14H30);
    await expect(metas.naLinha(HABILIDADES, "1 de 3 vezes")).toBeVisible();
    await expect(metas.barra(HABILIDADES)).toHaveAttribute("aria-valuenow", "33");
  });
});

test.describe("a seção", () => {
  test("sem metas, a seção diz isso; ela recolhe e mostra sozinha, sem mexer na Produtividade", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const metas = new MetasDaSemana(page);
    const produtividade = new Produtividade(page);
    await expect(metas.texto("Nenhuma meta nesta semana.")).toBeVisible();
    await expect(metas.alternar).toHaveAttribute("aria-expanded", "true");

    await metas.alternar.click();
    await expect(metas.alternar).toHaveAttribute("aria-expanded", "false");
    await expect(metas.texto("Nenhuma meta nesta semana.")).toBeHidden();
    await expect(produtividade.percentualDoPainel).toHaveText("62%");

    await produtividade.alternarPainel.click();
    await expect(produtividade.percentualDoPainel).toBeHidden();
    await metas.alternar.click();
    await expect(metas.texto("Nenhuma meta nesta semana.")).toBeVisible();
    await expect(produtividade.alternarPainel).toHaveAttribute("aria-expanded", "false");
  });

  test("a seção fica na gaveta da Agenda, abaixo da Produtividade, e nas outras telas não aparece", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const metas = new MetasDaSemana(page);
    await expect(metas.texto("Nenhuma meta nesta semana.")).toBeVisible();
    const painel = await caixaDe(new Produtividade(page).painel);
    const secao = await caixaDe(metas.secao);
    expect(secao.y).toBeGreaterThanOrEqual(painel.y + painel.height - 1);

    for (const [tela, caminho] of [
      ["Backlog", "/backlog"],
      ["Análise", "/analise/semana/2026/10/6"],
      ["Categorias", "/categorias"],
    ] as const) {
      await casca.gaveta.link(tela).click();
      await casca.esperarCaminho(caminho);
      await expect(metas.secao).toHaveCount(0);
    }
  });
});

test.describe("os textos e a carga", () => {
  test("cada medida escreve o número na unidade dela, com o veredito, e a barra satura no valor", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const api = new MetasPelaApi(page);
    const saude = await api.idDaCategoria("Saúde");
    const habilidades = await api.idDaCategoria("Habilidades sociais");
    const semana = { de: "2026-10-04", ate: "2026-10-10" };
    // Uma resposta fixa, para ver as medidas e os vereditos juntos.
    const resposta = [
      meta(1, null, "produtividade", "semanal", { ...semana, valor: 80, numero: 72, veredito: "em_andamento" }),
      meta(2, saude, "vezes", "semanal", { ...semana, valor: 3, numero: 4, veredito: "atingida" }),
      meta(3, habilidades, "horas", "semanal", { ...semana, valor: 600, numero: 390, veredito: "em_andamento" }),
      meta(4, saude, "produtividade", "semanal", { ...semana, valor: 80, numero: null, veredito: "neutra" }),
      meta(5, habilidades, "vezes", "semanal", { ...semana, valor: 1, numero: 0, veredito: "nao_atingida" }),
      meta(6, null, "produtividade", "fixo", { de: "2026-10-01", ate: "2026-12-31", valor: 80, numero: 76, veredito: "em_andamento" }),
      meta(7, saude, "horas", "fixo", { de: "2026-09-01", ate: "2027-01-15", valor: 60, numero: 45, veredito: "em_andamento" }),
    ];
    await page.route("**/metas/semana?**", (rota) => rota.fulfill({ json: resposta }));
    await casca.abrir("/semana/2026/10/6");
    const metas = new MetasDaSemana(page);

    await expect(metas.linhas).toHaveText([
      "Todas as tarefas72% de 80%",
      "Saúde✓4 de 3 vezes",
      `${HABILIDADES}6 h 30 de 10 h`,
      "SaúdeSem tarefas— de 80%",
      `${HABILIDADES}✗0 de 1 vez`,
      "Todas as tarefas76% de 80% · até 31/12",
      "Saúde45 min de 1 h · até 15/01/2027",
    ]);
    const barras = metas.secao.getByRole("progressbar");
    await expect(barras.nth(0)).toHaveAttribute("aria-valuenow", "90");
    await expect(barras.nth(1)).toHaveAttribute("aria-valuenow", "100");
    await expect(barras.nth(3)).toHaveAttribute("aria-valuenow", "0");
  });

  test("se a carga falha, a seção diz isso, sem as metas de outra semana", async ({
    page,
  }) => {
    const { casca, metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      SEMANAL_DE_HABILIDADES,
    ]);
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();

    await page.route("**/metas/semana?**", (rota) => rota.abort());
    await casca.cabecalho.proximo.click();
    await casca.esperarCaminho("/semana/2026/10/13");
    await expect(metas.texto("Não foi possível carregar as metas.")).toBeVisible();
    await expect(metas.linhas).toHaveCount(0);
  });
});

test.describe("o fim da fixa", () => {
  test("leva o ano quando ele não é o de hoje, qualquer que seja o dia da semana na URL", async ({
    page,
  }) => {
    // A semana de 27/12/2026 a 02/01/2027, vista com "hoje" em 2026: o
    // "até" não muda com o dia da URL (29/12 ou 01/01).
    const progresso = { de: "2026-12-01", valor: 5, numero: 0, veredito: "futura" };
    await page.route("**/metas/semana?**", (rota) =>
      rota.fulfill({
        json: [
          meta(1, null, "vezes", "fixo", { ...progresso, ate: "2026-12-31" }),
          meta(2, null, "vezes", "fixo", { ...progresso, ate: "2027-01-15" }),
        ],
      }),
    );
    const esperado = [
      "Todas as tarefas0 de 5 vezes · até 31/12",
      "Todas as tarefas0 de 5 vezes · até 15/01/2027",
    ];
    const casca = await entrar(page, "/semana/2027/1/1");
    const metas = new MetasDaSemana(page);
    await expect(metas.linhas).toHaveText(esperado);

    await casca.abrir("/semana/2026/12/29");
    await expect(metas.linhas).toHaveText(esperado);
  });
});

test.describe("no celular", () => {
  test.use({
    viewport: CELULAR.viewport,
    userAgent: CELULAR.userAgent,
    deviceScaleFactor: CELULAR.deviceScaleFactor,
    isMobile: true,
    hasTouch: true,
  });

  test("a seção fica na folha da gaveta, abaixo da Produtividade, sem rolar na horizontal", async ({
    page,
  }) => {
    const { casca, metas } = await entrarComMetas(page, "/semana/2026/10/6", [
      SEMANAL_DE_HABILIDADES,
    ]);
    await casca.cabecalho.menuPrincipal.tap();
    await expect(casca.gaveta.folha).toBeVisible();
    await expect(metas.naLinha(HABILIDADES, "0 de 3 vezes")).toBeVisible();

    await metas.secao.scrollIntoViewIfNeeded();
    const painel = await caixaDe(new Produtividade(page).painel);
    const folha = await caixaDe(casca.gaveta.folha);
    const secao = await caixaDe(metas.secao);
    expect(secao.y).toBeGreaterThanOrEqual(painel.y + painel.height - 1);
    expect(secao.x).toBeGreaterThanOrEqual(folha.x);
    expect(secao.x + secao.width).toBeLessThanOrEqual(folha.x + folha.width);
    await semRolagemHorizontal(page);
    // A gaveta rola por dentro (`overflow-y-auto`): o documento não vê.
    await semRolagemHorizontalDentro(casca.gaveta.folha);
  });
});

type ProgressoCru = {
  de: string;
  ate: string;
  valor: number;
  numero: number | null;
  veredito: string;
};

/** Uma meta como o `GET /metas/semana` a dá. */
function meta(
  id: number,
  categoriaId: number | null,
  medida: string,
  periodo: string,
  progresso: ProgressoCru,
) {
  return {
    id,
    categoriaId,
    medida,
    periodo,
    de: progresso.de,
    ate: periodo === "fixo" ? progresso.ate : null,
    valores: [{ desde: progresso.de, valor: progresso.valor }],
    progresso,
  };
}
