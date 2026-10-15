import { expect, test, type Page } from "@playwright/test";

import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";
import { mudarVisibilidade } from "./suporte/visibilidade";

// A agenda fica aberta enquanto o relógio do navegador passa para o dia
// seguinte: o "hoje" muda sozinho, em até um minuto, e a visão exibida fica
// onde está. A massa é a do design §4.1 (api/sql/teste/010, bloco 1), e
// nenhuma série cai de 04 a 10/10 (020):
//   A dom 04 (5, concluída), B seg 05 (3), C ter 06 (8, concluída),
//   D ter 06 (2), E qua 07 (5, concluída adiantada), F qui 08 (10, pendente).
// Com hoje = quarta 07/10, a semana dá 18 de 23 (78%), e a quinta não mostra
// %. Com hoje = quinta 08/10, a F passa a contar: 18 de 33 (54%), e a quinta
// mostra 0% no Mês. No Dia e na Semana, o % fica nos dias antes de hoje, e
// hoje e os futuros mostram a carga planejada (fase 36): a quarta passa a
// mostrar 100% quando acaba.
const DOM_04 = "domingo, 4 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const DOM_11 = "domingo, 11 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";

const UM_MINUTO_MS = 60_000;
const QUARTA_23H59M30S = new Date("2026-10-07T23:59:30-03:00");
const QUARTA_22H = new Date("2026-10-07T22:00:00-03:00");
const QUINTA_8H = new Date("2026-10-08T08:00:00-03:00");
const SABADO_23H59M30S = new Date("2026-10-10T23:59:30-03:00");
const DOMINGO_23H59M30S = new Date("2026-10-11T23:59:30-03:00");
const VESPERA_DE_ANO_NOVO = new Date("2026-12-31T23:59:30-03:00");

/** Registra as chamadas a `/ocorrencias` feitas daqui em diante. */
function espiarOcorrencias(page: Page): string[] {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    if (requisicao.url().includes("/ocorrencias")) {
      chamadas.push(requisicao.url());
    }
  });
  return chamadas;
}

test("à meia-noite no meio da semana, o hoje passa para a quinta sem recarregar a página", async ({
  page,
}) => {
  await fixarRelogio(page, QUARTA_23H59M30S);
  const casca = await entrar(page, "/semana/2026/10/7");
  const area = casca.areaPrincipal;
  const grade = new GradeHorarios(page);
  const produtividade = new Produtividade(page);

  await expect(area.colunaDeHoje).toHaveAccessibleName(QUA_07);
  await expect(grade.linhaDaHoraEm(QUA_07)).toHaveAccessibleName(
    "Hora atual, 23:59",
  );
  await expect(produtividade.indicador).toHaveText("78%");
  await expect(produtividade.indicador).toHaveAttribute(
    "title",
    "18 de 23 pontos",
  );
  await expect(produtividade.pontosDoPainel).toHaveText("18 de 23 pontos");
  await expect(produtividade.doDia(area.coluna(QUA_07))).toHaveCount(0);
  await expect(produtividade.doDia(area.coluna(QUI_08))).toHaveCount(0);
  await expect(casca.cabecalho.hoje).toHaveAttribute("title", QUA_07);
  await expect(grade.tarefa(grade.diaInteiro(QUI_08), "F")).toBeVisible();
  const ocorrencias = espiarOcorrencias(page);

  await page.clock.runFor(UM_MINUTO_MS);

  // O destaque e a linha da hora mudam juntos, da mesma fonte.
  await expect(area.colunaDeHoje).toHaveAccessibleName(QUI_08);
  await expect(grade.linhaDaHoraEm(QUI_08)).toHaveAccessibleName(
    "Hora atual, 00:00",
  );
  await expect(grade.linhaDaHoraAtual).toHaveCount(1);
  // A F (quinta, peso 10, pendente) passa a contar.
  await expect(produtividade.indicador).toHaveText("54%");
  await expect(produtividade.indicador).toHaveAttribute(
    "title",
    "18 de 33 pontos",
  );
  await expect(produtividade.pontosDoPainel).toHaveText("18 de 33 pontos");
  await expect(produtividade.doDia(area.coluna(QUA_07))).toHaveText("100%");
  await expect(produtividade.doDia(area.coluna(QUI_08))).toHaveCount(0);
  await expect(casca.cabecalho.hoje).toHaveAttribute("title", QUI_08);
  // A visão não muda sozinha, e as ocorrências não são buscadas de novo.
  await casca.esperarCaminho("/semana/2026/10/7");
  expect(ocorrencias).toEqual([]);

  await casca.cabecalho.hoje.click();
  await casca.esperarCaminho("/semana/2026/10/8");
  await expect(area.colunaDeHoje).toHaveAccessibleName(QUI_08);
});

test("à meia-noite, o dia que acabou passa da carga ao %, e o novo hoje mostra a carga", async ({
  page,
}) => {
  // A carga (fase 36) vai de hoje em diante, e o % fica nos dias antes de
  // hoje: E (qua 07, 5, dia inteiro, adiantada) e F (qui 08, 10, dia inteiro).
  await fixarRelogio(page, QUARTA_23H59M30S);
  const casca = await entrar(page, "/semana/2026/10/7");
  const area = casca.areaPrincipal;
  const produtividade = new Produtividade(page);
  const planejado = (dia: string) => produtividade.planejadoDoDia(area.coluna(dia));

  await expect(planejado(QUA_07)).toHaveAccessibleName("Planejado do dia: 5 pts");
  await expect(produtividade.doDia(area.coluna(QUA_07))).toHaveCount(0);
  await expect(planejado(QUI_08)).toHaveAccessibleName("Planejado do dia: 10 pts");
  await expect(produtividade.doDia(area.coluna(QUI_08))).toHaveCount(0);

  await page.clock.runFor(UM_MINUTO_MS);

  await expect(area.colunaDeHoje).toHaveAccessibleName(QUI_08);
  await expect(produtividade.doDia(area.coluna(QUA_07))).toHaveText("100%");
  await expect(planejado(QUA_07)).toHaveCount(0);
  await expect(planejado(QUI_08)).toHaveAccessibleName("Planejado do dia: 10 pts");
  await expect(produtividade.doDia(area.coluna(QUI_08))).toHaveCount(0);
});

test("à meia-noite que vira a semana, a semana que acabou fica na tela sem destaque, e o Hoje leva à nova", async ({
  page,
}) => {
  await fixarRelogio(page, SABADO_23H59M30S);
  const casca = await entrar(page, "/semana/2026/10/10");
  const area = casca.areaPrincipal;
  const grade = new GradeHorarios(page);

  await expect(area.colunaDeHoje).toHaveAccessibleName(SAB_10);
  await expect(grade.linhaDaHoraEm(SAB_10)).toBeVisible();
  await expect(casca.cabecalho.hoje).toHaveAttribute("title", SAB_10);

  await page.clock.runFor(UM_MINUTO_MS);

  await expect(area.colunaDeHoje).toHaveCount(0);
  await expect(grade.linhaDaHoraAtual).toHaveCount(0);
  await expect(casca.cabecalho.hoje).toHaveAttribute("title", DOM_11);
  await casca.esperarCaminho("/semana/2026/10/10");
  await expect(area.coluna(SAB_10)).toBeVisible();

  await casca.cabecalho.hoje.click();
  await casca.esperarCaminho("/semana/2026/10/11");
  await expect(area.colunaDeHoje).toHaveAccessibleName(DOM_11);
  await expect(grade.linhaDaHoraEm(DOM_11)).toHaveAccessibleName(
    "Hora atual, 00:00",
  );
});

test("no Mês, o destaque da célula passa para o dia novo", async ({
  page,
}) => {
  await fixarRelogio(page, QUARTA_23H59M30S);
  const casca = await entrar(page, "/mes/2026/10/7");
  const mes = new GradeMensal(page);
  const produtividade = new Produtividade(page);

  await expect(mes.celulaDeHoje).toHaveAccessibleName(QUA_07);
  await expect(produtividade.doDia(mes.celula(QUA_07))).toHaveText("100%");
  await expect(produtividade.doDia(mes.celula(QUI_08))).toHaveCount(0);

  await page.clock.runFor(UM_MINUTO_MS);

  await expect(mes.celulaDeHoje).toHaveAccessibleName(QUI_08);
  await expect(produtividade.doDia(mes.celula(QUI_08))).toHaveText("0%");
  await casca.esperarCaminho("/mes/2026/10/7");
});

test("no Mês, o popover do +N mais aberto passa a marcar o número do dia novo", async ({
  page,
}) => {
  // Seg 12/10 tem seis tarefas: a célula mostra quatro e "+2 mais" (010 e 020).
  await fixarRelogio(page, DOMINGO_23H59M30S);
  await entrar(page, "/mes/2026/10/11");
  const mes = new GradeMensal(page);
  await mes.mais(mes.celula(SEG_12)).click();
  const popover = mes.popoverDoDia(SEG_12);
  await expect(mes.tarefasEm(popover)).toHaveCount(6);
  await expect(mes.hojeEm(popover)).toHaveCount(0);

  await page.clock.runFor(UM_MINUTO_MS);

  await expect(mes.celulaDeHoje).toHaveAccessibleName(SEG_12);
  await expect(popover).toBeVisible();
  await expect(mes.hojeEm(popover)).toHaveAccessibleName(`Abrir o dia ${SEG_12}`);
});

test.describe("a máquina dormiu", () => {
  test("o relógio pula até a manhã seguinte, e a tela acompanha", async ({
    page,
  }) => {
    await fixarRelogio(page, QUARTA_22H);
    const casca = await entrar(page, "/semana/2026/10/7");
    const area = casca.areaPrincipal;
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(area.colunaDeHoje).toHaveAccessibleName(QUA_07);
    await expect(produtividade.indicador).toHaveText("78%");

    // O `fastForward` pula o tempo de uma vez e dispara só uma vez os timers
    // vencidos, como quem abre a tampa do notebook de manhã.
    await page.clock.fastForward(QUINTA_8H.getTime() - QUARTA_22H.getTime());

    await expect(area.colunaDeHoje).toHaveAccessibleName(QUI_08);
    await expect(grade.linhaDaHoraEm(QUI_08)).toHaveAccessibleName(
      "Hora atual, 08:00",
    );
    await expect(produtividade.indicador).toHaveText("54%");
  });

  test("ao voltar a ficar visível, a página relê o relógio na hora, sem esperar o minuto", async ({
    page,
  }) => {
    await fixarRelogio(page, QUARTA_22H);
    const casca = await entrar(page, "/semana/2026/10/7");
    const area = casca.areaPrincipal;
    const grade = new GradeHorarios(page);
    const produtividade = new Produtividade(page);
    await expect(area.colunaDeHoje).toHaveAccessibleName(QUA_07);
    await expect(produtividade.indicador).toHaveText("78%");

    // Com a aba escondida, o navegador segura os timers: o relógio muda sem
    // disparar nenhum (o `setSystemTime` não dispara timers), e nenhum timer
    // anda enquanto o spec espera.
    await mudarVisibilidade(page, "hidden");
    await page.clock.setSystemTime(QUINTA_8H);
    await mudarVisibilidade(page, "visible");

    await expect(area.colunaDeHoje).toHaveAccessibleName(QUI_08);
    await expect(grade.linhaDaHoraEm(QUI_08)).toHaveAccessibleName(
      "Hora atual, 08:00",
    );
    await expect(produtividade.indicador).toHaveText("54%");
  });
});

// A calculadora saiu do painel e virou o Personalizado da Análise (fase 30):
// o mesmo cenário, com o período digitado nos campos dela.
test("o Personalizado da Análise com um período que inclui o dia novo recalcula, e o seletor destaca o dia novo", async ({
  page,
}) => {
  await fixarRelogio(page, QUARTA_23H59M30S);
  await entrar(page, "/analise/semana/2026/10/7");
  const analise = new PaginaAnalise(page);
  const total = analise.celula("Total", "Cumprimento");
  await analise.escolherPeriodo("Personalizado");

  await analise.de.fill("4/10/2026");
  await analise.ate.fill("10/10/2026");
  await expect(total).toHaveText("78%");
  await expect(total).toHaveAttribute("title", "18 de 23 pontos");

  await page.clock.runFor(UM_MINUTO_MS);

  await expect(total).toHaveText("54%");
  await expect(total).toHaveAttribute("title", "18 de 33 pontos");
  await expect(new Produtividade(page).indicador).toHaveText("54%");
  await analise.abrirSeletor("De");
  await expect(analise.hojeNoSeletor()).toHaveAccessibleName(QUI_08);
});

test("na virada do ano, os detalhes abertos passam a mostrar o ano da tarefa", async ({
  page,
}) => {
  await fixarRelogio(page, VESPERA_DE_ANO_NOVO);
  await entrar(page, "/semana/2026/10/7");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);

  await grade.tarefa(grade.diaInteiro(DOM_04), "A").click();
  await expect(detalhes.titulo).toHaveText("A");
  // Hoje é de 2026, como a tarefa: a data vem sem o ano.
  await expect(detalhes.texto("domingo, 4 de outubro")).toBeVisible();

  await page.clock.runFor(UM_MINUTO_MS);

  // Hoje passou a ser 01/01/2027: com os detalhes ainda abertos, a data ganha o ano.
  await expect(detalhes.dialogo).toBeVisible();
  await expect(detalhes.texto("domingo, 4 de outubro de 2026")).toBeVisible();
});
