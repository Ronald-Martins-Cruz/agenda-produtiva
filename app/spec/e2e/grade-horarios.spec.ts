import { expect, test, type Locator } from "@playwright/test";

import { GradeHorarios, type Caixa } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar, USUARIO_ATIVO } from "./suporte/sessao";

// A massa (api/sql/teste/010, 020 e 030) e "hoje" = terça, 06/10/2026, 10:00.
const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const TER_11_AGO = "terça-feira, 11 de agosto de 2026";
const QUA_12_AGO = "quarta-feira, 12 de agosto de 2026";

const MINUTOS_NO_DIA = 24 * 60;
const TITULO_LONGO_COM_HORA =
  "Revisar o contrato de aluguel com a imobiliaria antes da renovacao";
const TITULO_LONGO_SEM_HORA =
  "Separar as roupas para doacao no fim de semana com a familia toda";

/** Onde, na coluna, fica o minuto `minutos` do dia (em px, a partir do topo). */
function alturaDoMinuto(coluna: Caixa, minutos: number): number {
  return (minutos / MINUTOS_NO_DIA) * coluna.height;
}

/** Distância, em px, do topo da coluna ao topo do bloco. */
async function topoNaColuna(
  grade: GradeHorarios,
  coluna: Locator,
  bloco: Locator,
): Promise<number> {
  const [caixaColuna, caixaBloco] = await Promise.all([
    grade.caixa(coluna),
    grade.caixa(bloco),
  ]);
  return caixaBloco.y - caixaColuna.y;
}

/** Confere que os blocos estão lado a lado, da esquerda para a direita, sem se sobrepor. */
function esperarLadoALado(caixas: Caixa[], coluna: Caixa): void {
  caixas.forEach((caixa, indice) => {
    expect(caixa.x).toBeGreaterThanOrEqual(coluna.x - 0.5);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(
      coluna.x + coluna.width + 0.5,
    );
    const anterior = caixas[indice - 1];
    if (anterior !== undefined) {
      expect(caixa.y).toBeCloseTo(anterior.y, 0);
      expect(anterior.x + anterior.width).toBeLessThanOrEqual(caixa.x + 0.5);
    }
  });
}

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("a semana de 4 a 10/10 põe as tarefas sem hora na faixa do dia e as com hora no dia e na hora delas", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);

  await expect(grade.colunas).toHaveCount(7);
  const semHora: [string, string][] = [
    [DOM_04, "A"],
    [SEG_05, "B"],
    [TER_06, "C"],
    [QUA_07, "E"],
    [QUI_08, "F"],
  ];
  for (const [dia, titulo] of semHora) {
    await expect(grade.tarefa(grade.diaInteiro(dia), titulo)).toBeVisible();
    await expect(grade.tarefasEm(grade.diaInteiro(dia))).toHaveCount(1);
  }
  await expect(grade.tarefasEm(grade.faixa)).toHaveCount(5);

  const terca = grade.coluna(TER_06);
  const d = grade.tarefa(terca, "D");
  await expect(d).toHaveAccessibleName("D, 14:00");
  await expect(d).toContainText("D");
  await expect(d).toContainText("14:00");
  await expect(grade.tarefasEm(grade.colunas)).toHaveCount(1);

  const coluna = await grade.caixa(terca);
  const bloco = await grade.caixa(d);
  expect(bloco.y - coluna.y).toBeCloseTo(alturaDoMinuto(coluna, 14 * 60), 0);
  esperarLadoALado([bloco], coluna);
});

test("as tarefas concluídas aparecem riscadas, e as pendentes não", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);

  const concluidas: [string, string][] = [
    [DOM_04, "A"],
    [TER_06, "C"],
    [QUA_07, "E"],
  ];
  for (const [dia, titulo] of concluidas) {
    const tarefa = grade.tarefa(grade.diaInteiro(dia), titulo);
    await expect(tarefa).toHaveAccessibleName(`${titulo}, concluída`);
    expect(await grade.traco(tarefa)).toContain("line-through");
  }

  const pendentes: [Locator, string][] = [
    [grade.tarefa(grade.diaInteiro(SEG_05), "B"), "B"],
    [grade.tarefa(grade.diaInteiro(QUI_08), "F"), "F"],
    [grade.tarefa(grade.coluna(TER_06), "D"), "D, 14:00"],
  ];
  for (const [tarefa, nome] of pendentes) {
    await expect(tarefa).toHaveAccessibleName(nome);
    expect(await grade.traco(tarefa)).not.toContain("line-through");
  }
});

test("na semana de 27/09 a 03/10, a ocorrência movida aparece no dia novo, a excluída não aparece e as duas das 07:00 ficam lado a lado", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/9/27");
  const grade = new GradeHorarios(page);
  const sexta = grade.coluna("sexta-feira, 2 de outubro de 2026");

  // Em 02/10: a movida de 30/09 (pendente) e a do próprio dia (concluída).
  const caminhadas = grade.tarefa(sexta, "Caminhada");
  await expect(caminhadas).toHaveCount(2);
  await expect(caminhadas.nth(0)).toHaveAccessibleName("Caminhada, 07:00");
  await expect(caminhadas.nth(1)).toHaveAccessibleName(
    "Caminhada, 07:00, concluída",
  );
  // 30/09 perdeu a sua para 02/10, e a de 01/10 foi excluída.
  const quarta = grade.coluna("quarta-feira, 30 de setembro de 2026");
  const quinta = grade.coluna("quinta-feira, 1 de outubro de 2026");
  await expect(grade.tarefa(quarta, "Caminhada")).toHaveCount(0);
  await expect(grade.tarefa(quinta, "Caminhada")).toHaveCount(0);
  await expect(
    grade.tarefa(grade.coluna("sábado, 3 de outubro de 2026"), "Caminhada"),
  ).toHaveCount(1);

  const coluna = await grade.caixa(sexta);
  const lado = [
    await grade.caixa(caminhadas.nth(0)),
    await grade.caixa(caminhadas.nth(1)),
  ];
  esperarLadoALado(lado, coluna);
  expect(lado[0]?.y ?? 0).toBeCloseTo(
    coluna.y + alturaDoMinuto(coluna, 7 * 60),
    0,
  );

  // Sozinha no horário, a reunião das 10:00 fica com a largura toda.
  const reuniao = await grade.caixa(
    grade.tarefa(sexta, "Reuniao com a equipe"),
  );
  expect(reuniao.width).toBeGreaterThan((lado[0]?.width ?? 0) * 1.5);
});

test("avançar para a semana seguinte troca as tarefas, e as do mesmo horário dividem a largura", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  await expect(grade.tarefa(grade.coluna(TER_06), "D")).toBeVisible();

  await casca.cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");

  await expect(grade.tarefa(grade.diaInteiro(SEG_12), "Zeta")).toBeVisible();
  await expect(grade.tarefasEm(grade.faixa)).toHaveCount(1);
  await expect(grade.tarefa(grade.main, "D")).toHaveCount(0);

  const segunda = grade.coluna(SEG_12);
  const coluna = await grade.caixa(segunda);
  const dasOito = ["Água nas plantas", "Alfa", "Beta"];
  const caixasDasOito: Caixa[] = [];
  for (const titulo of dasOito) {
    const tarefa = grade.tarefa(segunda, titulo);
    await expect(tarefa).toHaveAccessibleName(`${titulo}, 08:00`);
    caixasDasOito.push(await grade.caixa(tarefa));
  }
  esperarLadoALado(caixasDasOito, coluna);
  expect(
    await topoNaColuna(grade, segunda, grade.tarefa(segunda, "Alfa")),
  ).toBeCloseTo(alturaDoMinuto(coluna, 8 * 60), 0);

  const repetidos = grade.tarefa(segunda, "Repetido");
  await expect(repetidos).toHaveCount(2);
  esperarLadoALado(
    [await grade.caixa(repetidos.nth(0)), await grade.caixa(repetidos.nth(1))],
    coluna,
  );
  expect(await topoNaColuna(grade, segunda, repetidos.nth(0))).toBeCloseTo(
    alturaDoMinuto(coluna, 8 * 60 + 30),
    0,
  );
});

test("a grade abre rolada perto da hora atual", async ({ page }) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);

  await expect(grade.rotuloDaHora("10:00")).toBeInViewport();
  await expect(grade.rotuloDaHora("01:00")).not.toBeInViewport();
});

test("a linha da hora atual fica só na coluna de hoje e anda a cada minuto", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const hoje = grade.coluna(TER_06);
  const linha = hoje.getByRole("img", { name: /^Hora atual/ });

  await expect(grade.linhaDaHoraAtual).toHaveCount(1);
  await expect(linha).toHaveAccessibleName("Hora atual, 10:00");
  const coluna = await grade.caixa(hoje);
  const centro = async (): Promise<number> => {
    const caixa = await grade.caixa(linha);
    return caixa.y + caixa.height / 2 - coluna.y;
  };
  const antes = await centro();
  expect(antes).toBeCloseTo(alturaDoMinuto(coluna, 10 * 60), 0);

  await page.clock.runFor(60_000);
  await expect(linha).toHaveAccessibleName("Hora atual, 10:01");
  expect((await centro()) - antes).toBeCloseTo(alturaDoMinuto(coluna, 1), 1);

  await casca.cabecalho.proximo.click();
  await expect(grade.colunas.first()).toHaveAccessibleName(
    "Horários de domingo, 11 de outubro de 2026",
  );
  await expect(grade.linhaDaHoraAtual).toHaveCount(0);
});

test("o número do dia abre a visão Dia, só com as tarefas daquele dia", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");

  await casca.areaPrincipal.numeroDoDia(QUI_08).click();
  await casca.esperarCaminho("/dia/2026/10/8");

  const grade = new GradeHorarios(page);
  await expect(grade.colunas).toHaveCount(1);
  await expect(grade.tarefa(grade.diaInteiro(QUI_08), "F")).toBeVisible();
  await expect(grade.tarefasEm(grade.faixa)).toHaveCount(1);
  await expect(grade.tarefasEm(grade.colunas)).toHaveCount(0);

  await casca.areaPrincipal.numeroDoDia(QUI_08).click();
  await casca.esperarCaminho("/dia/2026/10/8");
  await casca.cabecalho.anterior.click();
  await casca.cabecalho.anterior.click();
  await casca.esperarCaminho("/dia/2026/10/6");
  await expect(grade.tarefa(grade.diaInteiro(TER_06), "C")).toBeVisible();
  await expect(grade.tarefa(grade.coluna(TER_06), "D")).toBeVisible();
});

test("a faixa cresce com as tarefas sem hora e, quando elas não cabem, mostra +N mais, que expande", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  await expect(grade.tarefa(grade.diaInteiro(DOM_04), "A")).toBeVisible();
  const umaLinha = await grade.caixa(grade.faixa);

  await casca.abrir("/semana/2026/8/11");
  const terca = grade.diaInteiro(TER_11_AGO);
  await expect(grade.mais(terca)).toHaveText("+2 mais");
  await expect(grade.tarefasEm(terca)).toHaveCount(2);
  await expect(grade.tarefasEm(grade.faixa)).toHaveCount(2);
  await expect(grade.tarefa(terca, "Comprar pao")).toBeVisible();
  await expect(grade.tarefa(terca, "Ligar para o banco")).toBeVisible();
  const recolhida = await grade.caixa(grade.faixa);
  expect(recolhida.height).toBeGreaterThan(umaLinha.height);

  await grade.mais(terca).click();
  await expect(grade.tarefasEm(terca)).toHaveCount(4);
  await expect(grade.tarefasEm(grade.faixa)).toHaveCount(4);
  await expect(grade.mais(terca)).toHaveCount(0);
  expect((await grade.caixa(grade.faixa)).height).toBeGreaterThan(
    recolhida.height,
  );

  await grade.recolherFaixa.click();
  await expect(grade.tarefasEm(terca)).toHaveCount(2);
  await expect(grade.mais(terca)).toHaveText("+2 mais");

  await grade.expandirFaixa.click();
  await expect(grade.tarefasEm(terca)).toHaveCount(4);
});

test("o texto que não cabe na tarefa é cortado com reticências", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/8/11");
  const grade = new GradeHorarios(page);

  const bloco = grade.tarefa(grade.coluna(QUA_12_AGO), TITULO_LONGO_COM_HORA);
  await expect(bloco).toHaveAccessibleName(`${TITULO_LONGO_COM_HORA}, 09:00`);
  expect(await grade.textoCortado(bloco)).toBe(true);

  const terca = grade.diaInteiro(TER_11_AGO);
  await grade.mais(terca).click();
  const longa = grade.tarefa(terca, TITULO_LONGO_SEM_HORA);
  await expect(longa).toBeVisible();
  expect(await grade.textoCortado(longa)).toBe(true);
  expect(await grade.textoCortado(grade.tarefa(terca, "Comprar pao"))).toBe(
    false,
  );
});

test("com a sessão perdida em uso, a próxima carga leva ao login, que volta à semana pedida", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  await expect(grade.tarefa(grade.coluna(TER_06), "D")).toBeVisible();

  await page.context().clearCookies();
  await casca.cabecalho.proximo.click();

  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/login" &&
      url.searchParams.get("volta") === "/semana/2026/10/13",
  );
  await new PaginaLogin(page).entrar(USUARIO_ATIVO.email, USUARIO_ATIVO.senha);
  await casca.esperarCaminho("/semana/2026/10/13");
  await expect(grade.tarefa(grade.diaInteiro(SEG_12), "Zeta")).toBeVisible();
});

// A massa da duração (api/sql/teste/040, fase 24), na semana de 21 a
// 27/06/2026, todas pendentes:
// - seg 22/06: "Escrever o relatorio", 14:00 – 16:30 (a longa);
// - ter 23/06: "Aula de ingles", 14:00 – 16:00, e "Cafe com a Ana", 15:00 –
//   15:30 (sobrepostas pela duração);
// - qua 24/06: "Consulta", 14:00 – 15:00, e "Academia", 15:00 – 16:00 (só
//   encostam); "Plantao", 23:00 – 07:00 (atravessa para a quinta);
// - qui 25/06: "Tomar o remedio", 14:00 – 14:10 (a curta), "Leitura", 14:15 –
//   15:00, e "Alongamento", 06:00 – 06:30 (na manhã do Plantao);
// - sex 26/06: "Revisar as provas", 22:00 – 01:00;
// - sáb 27/06: "Viagem de onibus", 23:00 – 07:00 (atravessa para o domingo
//   28/06, da semana seguinte);
// - dom 28/06: "Desfazer a mala", sem hora.
const SEG_22_JUN = "segunda-feira, 22 de junho de 2026";
const TER_23_JUN = "terça-feira, 23 de junho de 2026";
const QUA_24_JUN = "quarta-feira, 24 de junho de 2026";
const QUI_25_JUN = "quinta-feira, 25 de junho de 2026";
const SEX_26_JUN = "sexta-feira, 26 de junho de 2026";
const SAB_27_JUN = "sábado, 27 de junho de 2026";
const DOM_28_JUN = "domingo, 28 de junho de 2026";

/** Minuto do dia de uma hora: `minutos(16, 30)` = 990. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/** Confere que `a` fica à esquerda de `b`, sem se cruzarem, cada um com cerca de metade da coluna. */
function esperarLadoALadoNaColuna(a: Caixa, b: Caixa, coluna: Caixa): void {
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + 0.5);
  expect(a.width).toBeLessThan(coluna.width * 0.6);
  expect(b.width).toBeLessThan(coluna.width * 0.6);
}

test("duração: cada bloco vai do início ao término, e o de menos de 30 min ocupa 30 min", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);

  // [dia, título, minuto do topo, minutos da altura]
  const casos: [string, string, number, number][] = [
    [SEG_22_JUN, "Escrever o relatorio", minutos(14), 150],
    [TER_23_JUN, "Aula de ingles", minutos(14), 120],
    [TER_23_JUN, "Cafe com a Ana", minutos(15), 30],
    [QUA_24_JUN, "Consulta", minutos(14), 60],
    [QUA_24_JUN, "Academia", minutos(15), 60],
    // 14:00 – 14:10: a altura mínima, para caber o título.
    [QUI_25_JUN, "Tomar o remedio", minutos(14), 30],
    [QUI_25_JUN, "Leitura", minutos(14, 15), 45],
    [QUI_25_JUN, "Alongamento", minutos(6), 30],
    // As que atravessam a meia-noite: a noite vai até 24:00, e a manhã,
    // de 00:00 ao término, fica na coluna do dia seguinte.
    [QUA_24_JUN, "Plantao", minutos(23), 60],
    [QUI_25_JUN, "Plantao", 0, minutos(7)],
    [SEX_26_JUN, "Revisar as provas", minutos(22), 120],
    [SAB_27_JUN, "Revisar as provas", 0, 60],
    [SAB_27_JUN, "Viagem de onibus", minutos(23), 60],
  ];
  for (const [dia, titulo, topo, altura] of casos) {
    const bloco = grade.tarefa(grade.coluna(dia), titulo);
    await expect(bloco, `${titulo} em ${dia}`).toHaveCount(1);
    expect(await grade.minutoDoTopo(bloco, dia), `topo de ${titulo} em ${dia}`).toBeCloseTo(
      topo,
      0,
    );
    expect(
      await grade.minutosDaAltura(bloco, dia),
      `altura de ${titulo} em ${dia}`,
    ).toBeCloseTo(altura, 0);
  }
  await expect(grade.tarefasEm(grade.colunas)).toHaveCount(casos.length);
});

test("duração: o bloco longo mostra o título e o intervalo em duas linhas, e o curto, o título e o início numa linha", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);

  const longa = grade.tarefa(grade.coluna(SEG_22_JUN), "Escrever o relatorio");
  await expect(longa).toHaveAccessibleName("Escrever o relatorio, 14:00");
  expect(await grade.linhasDoTexto(longa)).toEqual([
    "Escrever o relatorio",
    "14:00 – 16:30",
  ]);

  const curta = grade.tarefa(grade.coluna(QUI_25_JUN), "Tomar o remedio");
  await expect(curta).toHaveAccessibleName("Tomar o remedio, 14:00");
  expect(await grade.linhasDoTexto(curta)).toEqual(["Tomar o remedio, 14:00"]);

  // As duas partes da que atravessa a meia-noite mostram o intervalo inteiro.
  for (const dia of [QUA_24_JUN, QUI_25_JUN]) {
    expect(
      await grade.linhasDoTexto(grade.tarefa(grade.coluna(dia), "Plantao")),
      dia,
    ).toEqual(["Plantao", "23:00 – 07:00"]);
  }
});

test("duração: ficam lado a lado os blocos desenhados que se cruzam, e os que só encostam ficam com a largura toda", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);
  const blocoEm = async (dia: string, titulo: string): Promise<Caixa> =>
    grade.caixa(grade.tarefa(grade.coluna(dia), titulo));

  // 14:00 – 16:00 e 15:00 – 15:30: a duração se cruza.
  esperarLadoALadoNaColuna(
    await blocoEm(TER_23_JUN, "Aula de ingles"),
    await blocoEm(TER_23_JUN, "Cafe com a Ana"),
    await grade.caixa(grade.coluna(TER_23_JUN)),
  );

  // 14:00 – 15:00 e 15:00 – 16:00: encostar não sobrepõe.
  const quarta = await grade.caixa(grade.coluna(QUA_24_JUN));
  for (const titulo of ["Consulta", "Academia"]) {
    expect((await blocoEm(QUA_24_JUN, titulo)).width, titulo).toBeGreaterThan(
      quarta.width * 0.8,
    );
  }

  // 14:00 – 14:10 é desenhada até 14:30 e cruza a das 14:15.
  esperarLadoALadoNaColuna(
    await blocoEm(QUI_25_JUN, "Tomar o remedio"),
    await blocoEm(QUI_25_JUN, "Leitura"),
    await grade.caixa(grade.coluna(QUI_25_JUN)),
  );
});

test("duração: a tarefa que atravessa a meia-noite aparece na noite do dia do início e na manhã do dia seguinte, e a manhã abre os detalhes", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);

  const noite = grade.tarefa(grade.coluna(QUA_24_JUN), "Plantao");
  const manha = grade.tarefa(grade.coluna(QUI_25_JUN), "Plantao");
  await expect(noite).toHaveAccessibleName("Plantao, 23:00");
  await expect(manha).toHaveAccessibleName("Plantao, 23:00");

  // A manhã entra no lado a lado da quinta: o Alongamento (06:00 – 06:30)
  // fica ao lado dela.
  esperarLadoALadoNaColuna(
    await grade.caixa(manha),
    await grade.caixa(grade.tarefa(grade.coluna(QUI_25_JUN), "Alongamento")),
    await grade.caixa(grade.coluna(QUI_25_JUN)),
  );

  await manha.click();
  await expect(new PopoverDetalhes(page).titulo).toHaveText("Plantao");
});

test("duração: a de sábado que atravessa a meia-noite aparece na manhã do domingo da semana seguinte e no Dia do domingo", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/6/21");
  const grade = new GradeHorarios(page);
  await expect(
    grade.tarefa(grade.coluna(SAB_27_JUN), "Viagem de onibus"),
  ).toHaveAccessibleName("Viagem de onibus, 23:00");

  await casca.cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/6/28");
  const domingo = grade.tarefa(grade.coluna(DOM_28_JUN), "Viagem de onibus");
  await expect(domingo).toHaveAccessibleName("Viagem de onibus, 23:00");
  expect(await grade.minutoDoTopo(domingo, DOM_28_JUN)).toBeCloseTo(0, 0);
  expect(await grade.minutosDaAltura(domingo, DOM_28_JUN)).toBeCloseTo(minutos(7), 0);
  await expect(grade.tarefasEm(grade.colunas)).toHaveCount(1);

  await casca.abrir("/dia/2026/6/28");
  const noDia = grade.tarefa(grade.coluna(DOM_28_JUN), "Viagem de onibus");
  await expect(noDia).toHaveAccessibleName("Viagem de onibus, 23:00");
  expect(await grade.minutoDoTopo(noDia, DOM_28_JUN)).toBeCloseTo(0, 0);
  expect(await grade.minutosDaAltura(noDia, DOM_28_JUN)).toBeCloseTo(minutos(7), 0);
  await noDia.click();
  await expect(new PopoverDetalhes(page).titulo).toHaveText("Viagem de onibus");
});

test("duração: o fantasma da criação vai do trecho clicado até 1 h depois, e o das 23:30 continua na manhã do dia seguinte", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const criacao = new PopoverCriacao(page);

  await grade.clicarNoHorario(QUA_07, minutos(15, 40));
  const fantasma = grade.fantasma(grade.coluna(QUA_07));
  await expect(fantasma).toHaveAccessibleName("Nova tarefa: (Sem título), 15:30");
  expect(await grade.minutoDoTopo(fantasma, QUA_07)).toBeCloseTo(minutos(15, 30), 0);
  expect(await grade.minutosDaAltura(fantasma, QUA_07)).toBeCloseTo(60, 0);
  await page.keyboard.press("Escape");
  await expect(criacao.dialogo).toHaveCount(0);

  await grade.rolarAte("20:00");
  await grade.clicarNoHorario(QUA_07, minutos(23, 40));
  const daNoite = grade.fantasma(grade.coluna(QUA_07));
  await expect(daNoite).toHaveAccessibleName("Nova tarefa: (Sem título), 23:30");
  expect(await grade.minutoDoTopo(daNoite, QUA_07)).toBeCloseTo(minutos(23, 30), 0);
  expect(await grade.minutosDaAltura(daNoite, QUA_07)).toBeCloseTo(30, 0);
  const daManha = grade.fantasma(grade.coluna(QUI_08));
  await expect(daManha).toHaveAccessibleName("Nova tarefa: (Sem título), 23:30");
  expect(await grade.minutoDoTopo(daManha, QUI_08)).toBeCloseTo(0, 0);
  expect(await grade.minutosDaAltura(daManha, QUI_08)).toBeCloseTo(30, 0);
});

test("duração: no Mês, a tarefa que atravessa a meia-noite aparece só no dia do início, com a hora de início", async ({
  page,
}) => {
  const casca = await entrar(page, "/mes/2026/6/21");
  const mes = new GradeMensal(page);

  const plantao = mes.tarefa(mes.celula(QUA_24_JUN), "Plantao");
  await expect(plantao).toHaveAccessibleName("Plantao, 23:00");
  await expect(plantao).toHaveText("23:00 Plantao");
  await expect(mes.tarefa(mes.celula(QUI_25_JUN), "Plantao")).toHaveCount(0);
  await expect(
    mes.tarefa(mes.celula(SAB_27_JUN), "Viagem de onibus"),
  ).toHaveAccessibleName("Viagem de onibus, 23:00");
  // O domingo 28/06 está na grade de junho (a última semana): sem a manhã.
  await expect(mes.tarefa(mes.celula(DOM_28_JUN), "Viagem de onibus")).toHaveCount(0);

  // A grade de julho começa no domingo 28/06: a API traz a véspera (o
  // sábado 27/06, que atravessa a meia-noite), e ela não aparece em célula
  // nenhuma.
  await casca.abrir("/mes/2026/7/1");
  await expect(mes.tarefa(mes.celula(DOM_28_JUN), "Desfazer a mala")).toBeVisible();
  await expect(mes.tarefa(mes.grade, "Viagem de onibus")).toHaveCount(0);
});
