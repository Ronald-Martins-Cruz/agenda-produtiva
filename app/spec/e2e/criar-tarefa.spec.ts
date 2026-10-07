import { expect, test } from "@playwright/test";

import type { Casca } from "./suporte/Casca";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// "Hoje" = terça, 06/10/2026, 10:00. Cada cenário começa da massa, e o
// arquivo a devolve no fim: os specs seguintes leem a massa intacta.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const TER_05_JAN_2027 = "terça-feira, 5 de janeiro de 2027";

/** Minuto do dia de "HH:mm". */
function minutos(hora: string): number {
  const [h = 0, m = 0] = hora.split(":").map(Number);
  return h * 60 + m;
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("criar pelo clique num horário vazio", () => {
  test("na Semana, abre na hora do trecho de 30 minutos clicado, e a tarefa salva aparece no dia e na hora, com o peso no detalhe", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUA_07, minutos("15:40"));

    await expect(criacao.dialogo).toBeVisible();
    await expect(criacao.titulo).toBeFocused();
    await expect(criacao.data).toHaveValue("2026-10-07");
    await expect(criacao.hora).toHaveValue("15:30");
    await expect(criacao.diaInteiro).not.toBeChecked();
    await expect(criacao.peso).toHaveValue("5");

    await criacao.titulo.fill("Ligar para o dentista");
    await criacao.peso.selectOption("7");
    await criacao.descricao.fill("Remarcar a consulta");
    await criacao.salvar.click();

    await expect(criacao.dialogo).toHaveCount(0);
    const tarefa = grade.tarefa(grade.coluna(QUA_07), "Ligar para o dentista");
    await expect(tarefa).toHaveAccessibleName("Ligar para o dentista, 15:30");

    await tarefa.click();
    const detalhes = new PopoverDetalhes(page);
    await expect(detalhes.titulo).toHaveText("Ligar para o dentista");
    await expect(detalhes.texto("quarta-feira, 7 de outubro · 15:30")).toBeVisible();
    await expect(detalhes.texto("Peso 7")).toBeVisible();
    await expect(detalhes.texto("Remarcar a consulta")).toBeVisible();
  });

  test("no Dia, o clique na primeira metade da hora abre na hora cheia", async ({
    page,
  }) => {
    await entrar(page, "/dia/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(TER_06, minutos("16:10"));

    await expect(criacao.data).toHaveValue("2026-10-06");
    await expect(criacao.hora).toHaveValue("16:00");
    await criacao.criar("Revisar a apresentacao");

    const tarefa = grade.tarefa(grade.coluna(TER_06), "Revisar a apresentacao");
    await expect(tarefa).toHaveAccessibleName("Revisar a apresentacao, 16:00");
    await tarefa.click();
    const detalhes = new PopoverDetalhes(page);
    await expect(detalhes.texto("terça-feira, 6 de outubro · 16:00")).toBeVisible();
    await expect(detalhes.texto("Peso 5")).toBeVisible();
  });

  test("o bloco fantasma acompanha o popover: aparece no trecho, leva o título e a hora digitados e some ao descartar com Esc", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const coluna = grade.coluna(QUA_07);

    await grade.clicarNoHorario(QUA_07, minutos("15:40"));

    const fantasma = grade.fantasma(coluna);
    await expect(fantasma).toHaveAccessibleName("Nova tarefa: (Sem título), 15:30");
    const [caixaColuna, caixaFantasma] = await Promise.all([
      grade.caixa(coluna),
      grade.caixa(fantasma),
    ]);
    expect(caixaFantasma.y - caixaColuna.y).toBeCloseTo(
      (minutos("15:30") / (24 * 60)) * caixaColuna.height,
      0,
    );

    await criacao.titulo.fill("Rascunho");
    await expect(fantasma).toHaveAccessibleName("Nova tarefa: Rascunho, 15:30");
    await criacao.hora.fill("17:00");
    await expect(fantasma).toHaveAccessibleName("Nova tarefa: Rascunho, 17:00");
    await criacao.diaInteiro.check();
    await expect(grade.fantasma(coluna)).toHaveCount(0);
    await expect(grade.fantasma(grade.diaInteiro(QUA_07))).toHaveAccessibleName(
      "Nova tarefa: Rascunho",
    );

    await page.keyboard.press("Escape");

    await expect(criacao.dialogo).toHaveCount(0);
    await expect(grade.fantasma(grade.main)).toHaveCount(0);
    await expect(grade.tarefa(grade.main, "Rascunho")).toHaveCount(0);
  });
});

test.describe("criar sem hora no Dia e na Semana", () => {
  test("marcar \"Dia inteiro\" põe a tarefa na faixa do dia, sem hora", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUI_08, minutos("09:00"));
    await criacao.diaInteiro.check();
    await expect(criacao.hora).toBeHidden();
    await criacao.criar("Comprar o presente");

    const naFaixa = grade.tarefa(grade.diaInteiro(QUI_08), "Comprar o presente");
    await expect(naFaixa).toHaveAccessibleName("Comprar o presente");
    await expect(grade.tarefa(grade.coluna(QUI_08), "Comprar o presente")).toHaveCount(0);
  });

  test("o clique na faixa \"dia inteiro\" abre a criação sem hora naquele dia", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNaFaixa(SEX_09);

    await expect(criacao.data).toHaveValue("2026-10-09");
    await expect(criacao.diaInteiro).toBeChecked();
    await criacao.criar("Levar o carro na revisao");
    await expect(
      grade.tarefa(grade.diaInteiro(SEX_09), "Levar o carro na revisao"),
    ).toBeVisible();
  });
});

test("no Mês, o clique num dia abre a criação sem hora naquele dia, com a linha fantasma na célula", async ({
  page,
}) => {
  await entrar(page, "/mes/2026/10/6");
  const mes = new GradeMensal(page);
  const criacao = new PopoverCriacao(page);
  const celula = mes.celula(QUI_15);

  await mes.clicarNoDia(QUI_15);

  await expect(criacao.data).toHaveValue("2026-10-15");
  await expect(criacao.diaInteiro).toBeChecked();
  await expect(mes.fantasma(celula)).toHaveAccessibleName("Nova tarefa: (Sem título)");
  await criacao.titulo.fill("Pagar o condominio");
  await criacao.peso.selectOption("3");
  await criacao.salvar.click();

  await expect(mes.fantasma(mes.grade)).toHaveCount(0);
  const tarefa = mes.tarefa(celula, "Pagar o condominio");
  await expect(tarefa).toHaveAccessibleName("Pagar o condominio");
  await tarefa.click();
  const detalhes = new PopoverDetalhes(page);
  await expect(detalhes.texto("quinta-feira, 15 de outubro")).toBeVisible();
  await expect(detalhes.texto("Peso 3")).toBeVisible();
});

test("o Criar abre a criação no próximo horário cheio de hoje", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const criacao = new PopoverCriacao(page);

  await casca.barraLateral.criar.click();

  await expect(criacao.titulo).toBeFocused();
  await expect(criacao.data).toHaveValue("2026-10-06");
  await expect(criacao.hora).toHaveValue("11:00");
  await expect(grade.fantasma(grade.coluna(TER_06))).toBeVisible();
  await criacao.criar("Responder os e-mails");

  const tarefa = grade.tarefa(grade.coluna(TER_06), "Responder os e-mails");
  await expect(tarefa).toHaveAccessibleName("Responder os e-mails, 11:00");
  await tarefa.click();
  const detalhes = new PopoverDetalhes(page);
  await expect(detalhes.texto("terça-feira, 6 de outubro · 11:00")).toBeVisible();
  await expect(detalhes.texto("Peso 5")).toBeVisible();
});

test("a data e a hora digitadas no popover valem, e o detalhe mostra o ano quando não é o de hoje", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const criacao = new PopoverCriacao(page);

  await casca.barraLateral.criar.click();
  await criacao.data.fill("2027-01-05");
  await criacao.hora.fill("08:15");
  await criacao.criar("Renovar o seguro");
  await expect(criacao.dialogo).toHaveCount(0);

  await casca.abrir("/semana/2027/1/5");
  const grade = new GradeHorarios(page);
  const tarefa = grade.tarefa(grade.coluna(TER_05_JAN_2027), "Renovar o seguro");
  await expect(tarefa).toHaveAccessibleName("Renovar o seguro, 08:15");
  await tarefa.click();
  await expect(
    new PopoverDetalhes(page).texto("terça-feira, 5 de janeiro de 2027 · 08:15"),
  ).toBeVisible();
});

test("com o título vazio ou só com espaços, Salvar fica desabilitado", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const criacao = new PopoverCriacao(page);

  await casca.barraLateral.criar.click();
  await expect(criacao.salvar).toBeDisabled();
  await criacao.titulo.fill("   ");
  await expect(criacao.salvar).toBeDisabled();
  await criacao.titulo.fill("Algo");
  await expect(criacao.salvar).toBeEnabled();
  await criacao.titulo.fill("");
  await expect(criacao.salvar).toBeDisabled();
  await criacao.titulo.press("Enter");

  await expect(criacao.dialogo).toBeVisible();
});

test("o clique fora descarta a criação sem salvar", async ({ page }) => {
  const casca: Casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const criacao = new PopoverCriacao(page);

  await grade.clicarNoHorario(QUA_07, minutos("15:00"));
  await criacao.titulo.fill("Nao deve ficar");
  // O Radix registra o ouvinte de clique fora com setTimeout(0).
  await page.clock.runFor(1);
  await casca.cabecalho.titulo.click();

  await expect(criacao.dialogo).toHaveCount(0);
  await expect(grade.fantasma(grade.main)).toHaveCount(0);
  await expect(grade.tarefa(grade.main, "Nao deve ficar")).toHaveCount(0);
});

test("se a API recusar, o popover continua aberto com o aviso de erro", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const criacao = new PopoverCriacao(page);
  await page.route("**/tarefas", (rota) =>
    rota.request().method() === "POST" ? rota.abort() : rota.continue(),
  );

  await casca.barraLateral.criar.click();
  await criacao.criar("Nao vai salvar");

  await expect(criacao.erro).toHaveText("Não foi possível salvar a tarefa.");
  await expect(criacao.dialogo).toBeVisible();
  await expect(criacao.titulo).toHaveValue("Nao vai salvar");
});

test("um salvar que termina depois de abrir outra criação não fecha a nova, e a primeira tarefa aparece", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const criacao = new PopoverCriacao(page);
  const post = await segurarResposta(page, "**/tarefas", "POST");

  await grade.clicarNoHorario(QUA_07, minutos("15:40"));
  await criacao.criar("Primeira tarefa");
  await post.pedido;
  // Com o POST pendente, o clique noutro horário fecha a primeira criação
  // (clique fora; o Radix só escuta depois do setTimeout(0)) e abre outra.
  await page.clock.runFor(1);
  await grade.clicarNoHorario(QUI_08, minutos("09:10"));
  await expect(criacao.data).toHaveValue("2026-10-08");
  await criacao.titulo.fill("Segunda, ainda digitando");

  post.liberar();

  await expect(
    grade.tarefa(grade.coluna(QUA_07), "Primeira tarefa"),
  ).toHaveAccessibleName("Primeira tarefa, 15:30");
  await expect(criacao.dialogo).toBeVisible();
  await expect(criacao.titulo).toHaveValue("Segunda, ainda digitando");
  await expect(grade.fantasma(grade.coluna(QUI_08))).toHaveAccessibleName(
    "Nova tarefa: Segunda, ainda digitando, 09:00",
  );
});
