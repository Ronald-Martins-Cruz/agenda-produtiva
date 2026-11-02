import { expect, test, type Page } from "@playwright/test";

import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { proximoPatch, proximoPost } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// "Hoje" = terça, 06/10/2026, 10:00 (a criação sugere 11:00). A massa
// (api/sql/teste/010, 020 e 040):
// - D (id 4): avulsa, ter 06/10, 14:00 – 14:30;
// - F (id 6): avulsa de dia inteiro, qui 08/10;
// - Água nas plantas (id 21): seg, qua e sex, 08:00 – 08:30, de 12 a 30/10;
// - Escrever o relatorio (id 40): seg 22/06, 14:00 – 16:30;
// - Plantao (id 45): qua 24/06, 23:00 – 07:00 (a manhã na quinta 25/06);
// - Viagem de onibus (id 50): sáb 27/06, 23:00 – 07:00 (a manhã no domingo).
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const SEG_22_JUN = "segunda-feira, 22 de junho de 2026";
const QUA_24_JUN = "quarta-feira, 24 de junho de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const DOM_28_JUN = "domingo, 28 de junho de 2026";
const AGUA = "Água nas plantas";
const PLANTAO = "Plantao diario";
const EDITAR_RECORRENTE = "Editar tarefa recorrente";

/** Minuto do dia de horas e minutos. */
function minutos(horas: number, resto = 0): number {
  return horas * 60 + resto;
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Abre a página de edição de uma tarefa da coluna de um dia, pelos detalhes. */
async function editarDaColuna(
  page: Page,
  dia: string,
  titulo: string,
): Promise<PaginaEdicao> {
  const grade = new GradeHorarios(page);
  await grade.tarefa(grade.coluna(dia), titulo).click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

test.describe("o término no popover rápido", () => {
  test("abrir num horário dá o término 1 h depois do trecho, e tirar o \"Dia inteiro\" dá o início padrão de hoje e o término 1 h depois", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUA_07, minutos(15, 40));
    await expect(criacao.inicio).toHaveValue("15:30");
    await expect(criacao.termino).toHaveValue("16:30");
    await page.keyboard.press("Escape");
    await expect(criacao.dialogo).toHaveCount(0);

    await grade.clicarNaFaixa(SEX_09);
    await expect(criacao.diaInteiro).toBeChecked();
    await expect(criacao.inicio).toBeHidden();
    await expect(criacao.termino).toBeHidden();
    await criacao.diaInteiro.uncheck();
    await expect(criacao.inicio).toHaveValue("11:00");
    await expect(criacao.termino).toHaveValue("12:00");
  });

  test("mudar o término muda só a duração, mudar o início leva o término junto, e o fantasma e o POST acompanham", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    await grade.clicarNoHorario(QUA_07, minutos(15, 40));
    const fantasma = grade.fantasma(grade.coluna(QUA_07));

    await criacao.termino.fill("17:15");
    await expect(criacao.inicio).toHaveValue("15:30");
    await expect.poll(() => grade.minutosDaAltura(fantasma, QUA_07)).toBeCloseTo(105, 0);

    await criacao.inicio.fill("16:00");
    await expect(criacao.termino).toHaveValue("17:45");
    await expect.poll(() => grade.minutoDoTopo(fantasma, QUA_07)).toBeCloseTo(minutos(16), 0);
    expect(await grade.minutosDaAltura(fantasma, QUA_07)).toBeCloseTo(105, 0);
    expect(await grade.linhasDoTexto(fantasma)).toEqual(["(Sem título)", "16:00 – 17:45"]);

    await criacao.titulo.fill("Ligar para o banco");
    await criacao.escolherCategoriaPadrao();
    const post = proximoPost(page);
    await criacao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({
      data: "2026-10-07",
      hora: "16:00",
      horaFim: "17:45",
    });
    await expect(criacao.dialogo).toHaveCount(0);
    const tarefa = grade.tarefa(grade.coluna(QUA_07), "Ligar para o banco");
    await expect(tarefa).toHaveAccessibleName("Ligar para o banco, 16:00");
    expect(await grade.minutosDaAltura(tarefa, QUA_07)).toBeCloseTo(105, 0);
  });
});

test.describe("o término no popover rápido: a meia-noite e o término igual ao início", () => {
  test("o término menor que o início mostra \"(dia seguinte)\", e criar de 23:00 a 07:00 põe a noite no dia e a manhã no dia seguinte, com o mesmo texto nos detalhes", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    await grade.rolarAte("20:00");
    await grade.clicarNoHorario(QUA_07, minutos(23, 10));
    await expect(criacao.inicio).toHaveValue("23:00");
    // Terminar à meia-noite em ponto não atravessa (decisões da fase 21).
    await expect(criacao.termino).toHaveValue("00:00");
    await expect(criacao.diaSeguinte).toHaveCount(0);

    await criacao.termino.fill("07:00");
    await expect(criacao.diaSeguinte).toBeVisible();
    await expect
      .poll(() => grade.minutosDaAltura(grade.fantasma(grade.coluna(QUI_08)), QUI_08))
      .toBeCloseTo(minutos(7), 0);
    await criacao.termino.fill("23:45");
    await expect(criacao.diaSeguinte).toHaveCount(0);
    await criacao.termino.fill("07:00");

    await criacao.titulo.fill("Viagem noturna");
    await criacao.escolherCategoriaPadrao();
    const post = proximoPost(page);
    await criacao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({
      data: "2026-10-07",
      hora: "23:00",
      horaFim: "07:00",
    });
    await expect(criacao.dialogo).toHaveCount(0);
    const noite = grade.tarefa(grade.coluna(QUA_07), "Viagem noturna");
    const manha = grade.tarefa(grade.coluna(QUI_08), "Viagem noturna");
    await expect(noite).toHaveAccessibleName("Viagem noturna, 23:00");
    await expect(manha).toHaveAccessibleName("Viagem noturna, 23:00");
    expect(await grade.minutosDaAltura(noite, QUA_07)).toBeCloseTo(60, 0);
    expect(await grade.minutosDaAltura(manha, QUI_08)).toBeCloseTo(minutos(7), 0);

    await manha.click();
    await expect(
      new PopoverDetalhes(page).texto("quarta-feira, 7 de outubro · 23:00 – 07:00 (dia seguinte)"),
    ).toBeVisible();
  });

  test("o término igual ao início não salva: Salvar fica desabilitado e um aviso diz por quê", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const criacao = new PopoverCriacao(page);
    await new GradeHorarios(page).clicarNoHorario(QUA_07, minutos(15, 40));
    await criacao.titulo.fill("Sem duracao");
    await criacao.escolherCategoriaPadrao();
    await expect(criacao.salvar).toBeEnabled();
    await expect(criacao.avisoDoTermino).toHaveCount(0);

    await criacao.termino.fill("15:30");
    await expect(criacao.salvar).toBeDisabled();
    await expect(criacao.avisoDoTermino).toBeVisible();
    await criacao.titulo.press("Enter");
    await expect(criacao.dialogo).toBeVisible();

    await criacao.termino.fill("15:45");
    await expect(criacao.avisoDoTermino).toHaveCount(0);
    await expect(criacao.salvar).toBeEnabled();
  });
});

test.describe("o término do popover rápido na página", () => {
  test("\"Mais opções\" leva o término à página, que o salva", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    await grade.clicarNoHorario(QUA_07, minutos(15, 40));
    await criacao.titulo.fill("Dentista");
    await criacao.termino.fill("17:15");
    await criacao.escolherCategoriaPadrao();
    await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();

    const edicao = new PaginaEdicao(page);
    await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
    await expect(edicao.inicio).toHaveValue("15:30");
    await expect(edicao.termino).toHaveValue("17:15");
    const post = proximoPost(page);
    await edicao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({ hora: "15:30", horaFim: "17:15" });

    await casca.esperarCaminho("/semana/2026/10/7");
    const tarefa = grade.tarefa(grade.coluna(QUA_07), "Dentista");
    await expect(tarefa).toHaveAccessibleName("Dentista, 15:30");
    expect(await grade.minutosDaAltura(tarefa, QUA_07)).toBeCloseTo(105, 0);
  });
});

test.describe("o término numa ocorrência de série", () => {
  test("a página abre com o término da ocorrência; mudar só ele oferece os três escopos, e \"Esta tarefa\" leva a hora junto e muda só ela", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await expect(edicao.inicio).toHaveValue("08:00");
    await expect(edicao.termino).toHaveValue("08:30");
    await edicao.termino.fill("09:15");
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Esta tarefa");
    expect((await patch).postDataJSON()).toEqual({
      hora: "08:00",
      horaFim: "09:15",
      duracaoMinutos: null,
      escopo: "esta",
      dataOriginal: "2026-10-14",
    });

    await casca.esperarCaminho("/semana/2026/10/14");
    const daQuarta = grade.tarefa(grade.coluna(QUA_14), AGUA);
    await expect(daQuarta).toHaveCount(1);
    expect(await grade.minutosDaAltura(daQuarta, QUA_14)).toBeCloseTo(75, 0);
    const daSegunda = grade.tarefa(grade.coluna(SEG_12), AGUA);
    expect(await grade.minutosDaAltura(daSegunda, SEG_12)).toBeCloseTo(30, 0);

    // Reaberta pelos detalhes e pelo endereço (a ocorrência vem da API).
    const reaberta = await editarDaColuna(page, QUA_14, AGUA);
    await expect(reaberta.termino).toHaveValue("09:15");
    const endereco = page.url();
    await page.goto("about:blank");
    await page.goto(endereco);
    await expect(reaberta.termino).toHaveValue("09:15");
  });

  test("\"Todas as tarefas\" com só o término muda a duração da série inteira", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);

    const edicao = await editarDaColuna(page, QUA_14, AGUA);
    await edicao.termino.fill("09:15");
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher("Todas as tarefas");
    expect((await patch).postDataJSON()).toEqual({
      hora: "08:00",
      horaFim: "09:15",
      duracaoMinutos: null,
      escopo: "todas",
      dataOriginal: "2026-10-14",
    });

    await casca.esperarCaminho("/semana/2026/10/14");
    for (const dia of [SEG_12, QUA_14, SEX_16]) {
      const tarefa = grade.tarefa(grade.coluna(dia), AGUA);
      await expect(tarefa, dia).toHaveCount(1);
      expect(await grade.minutosDaAltura(tarefa, dia), dia).toBeCloseTo(75, 0);
    }
  });
});

test.describe("a página aberta pelo endereço numa série que atravessa a meia-noite", () => {
  test("carrega a ocorrência do dia pedido, e não a da véspera que a lista do dia traz junto", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    await grade.rolarAte("20:00");
    await grade.clicarNoHorario(QUA_07, minutos(23, 10));
    await criacao.titulo.fill(PLANTAO);
    await criacao.termino.fill("07:00");
    await criacao.escolherCategoriaPadrao();
    await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();
    const nova = new PaginaEdicao(page);
    await nova.escolherRepeticao("Diariamente");
    await nova.salvar.click();
    await casca.esperarCaminho("/semana/2026/10/7");

    // Só a de quarta passa a terminar às 06:00.
    const daQuarta = await editarDaColuna(page, QUA_07, PLANTAO);
    await expect(daQuarta.data).toHaveValue("2026-10-07");
    const endereco = new URL(page.url());
    await daQuarta.termino.fill("06:00");
    await daQuarta.salvar.click();
    await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher("Esta tarefa");
    await casca.esperarCaminho("/semana/2026/10/7");

    // O GET /ocorrencias de 08/10 traz também a de quarta, que atravessa.
    endereco.searchParams.set("data", "2026-10-08");
    await page.goto(endereco.toString());
    const daQuinta = new PaginaEdicao(page);
    await daQuinta.esperar();
    await expect(daQuinta.data).toHaveValue("2026-10-08");
    await expect(daQuinta.inicio).toHaveValue("23:00");
    await expect(daQuinta.termino).toHaveValue("07:00");
  });
});

test.describe("o término numa avulsa, na página de edição", () => {
  test("sair só com o término mudado pergunta, e salvar manda a hora e o término juntos", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    const edicao = await editarDaColuna(page, TER_06, "D");
    await expect(edicao.inicio).toHaveValue("14:00");
    await expect(edicao.termino).toHaveValue("14:30");
    await edicao.termino.fill("16:30");
    await edicao.fechar.click();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.continuarEditando.click();

    const patch = proximoPatch(page);
    await edicao.salvar.click();
    expect((await patch).postDataJSON()).toEqual({
      hora: "14:00",
      horaFim: "16:30",
      duracaoMinutos: null,
    });
    await casca.esperarCaminho("/semana/2026/10/6");
    const tarefa = grade.tarefa(grade.coluna(TER_06), "D");
    await expect(tarefa).toHaveAccessibleName("D, 14:00");
    expect(await grade.minutosDaAltura(tarefa, TER_06)).toBeCloseTo(150, 0);
  });

  test("tirar o \"Dia inteiro\" dá o início padrão e o término 1 h depois, que acompanham o início, mostram \"(dia seguinte)\" e não salvam iguais", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    await grade.tarefa(grade.diaInteiro(QUI_08), "F").click();
    await new PopoverDetalhes(page).editar.click();
    const edicao = new PaginaEdicao(page);
    await edicao.esperar();
    await expect(edicao.diaInteiro).toBeChecked();
    await expect(edicao.inicio).toBeHidden();
    await expect(edicao.termino).toBeHidden();

    await edicao.diaInteiro.uncheck();
    await expect(edicao.inicio).toHaveValue("11:00");
    await expect(edicao.termino).toHaveValue("12:00");
    await edicao.inicio.fill("22:00");
    await expect(edicao.termino).toHaveValue("23:00");
    await edicao.termino.fill("01:30");
    await expect(edicao.diaSeguinte).toBeVisible();
    await edicao.termino.fill("22:00");
    await expect(edicao.avisoDoTermino).toBeVisible();
    await expect(edicao.salvar).toBeDisabled();
    await edicao.termino.fill("01:30");
    await expect(edicao.salvar).toBeEnabled();

    const patch = proximoPatch(page);
    await edicao.salvar.click();
    expect((await patch).postDataJSON()).toEqual({
      hora: "22:00",
      horaFim: "01:30",
      duracaoMinutos: null,
    });
    await casca.esperarCaminho("/semana/2026/10/8");
    await expect(grade.tarefa(grade.coluna(QUI_08), "F")).toHaveCount(1);
    await expect(grade.tarefa(grade.coluna(SEX_09), "F")).toHaveCount(1);
  });

  test("levar ao \"Dia inteiro\" manda a hora e o término nulos", async ({ page }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    const edicao = await editarDaColuna(page, TER_06, "D");
    await edicao.diaInteiro.check();
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    expect((await patch).postDataJSON()).toEqual({
      hora: null,
      horaFim: null,
      duracaoMinutos: 30,
    });
    await casca.esperarCaminho("/semana/2026/10/6");
    await expect(grade.tarefa(grade.diaInteiro(TER_06), "D")).toHaveAccessibleName("D");
  });
});

test("os detalhes mostram o intervalo, com \"(dia seguinte)\" quando atravessa a meia-noite, e a manhã mostra o mesmo texto", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const plantao = "quarta-feira, 24 de junho · 23:00 – 07:00 (dia seguinte)";

  await grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio").click();
  await expect(detalhes.texto("segunda-feira, 22 de junho · 14:00 – 16:30")).toBeVisible();
  await page.keyboard.press("Escape");
  await grade.tarefa(grade.coluna(QUA_24_JUN), "Plantao").click();
  await expect(detalhes.texto(plantao)).toBeVisible();
  await page.keyboard.press("Escape");
  await grade.tarefa(grade.coluna(QUI_25_JUN), "Plantao").click();
  await expect(detalhes.texto(plantao)).toBeVisible();
  await page.keyboard.press("Escape");

  // A manhã da véspera que a API traz (o sábado fora da tela do Dia).
  await casca.abrir("/dia/2026/6/28");
  await grade.tarefa(grade.coluna(DOM_28_JUN), "Viagem de onibus").click();
  await expect(
    detalhes.texto("sábado, 27 de junho · 23:00 – 07:00 (dia seguinte)"),
  ).toBeVisible();
});
