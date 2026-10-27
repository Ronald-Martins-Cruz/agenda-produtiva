import { expect, test } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// O bloco agrupado (ajuste da v2.1): as tarefas da mesma categoria (a
// subcategoria conta como a categoria dela) cujos blocos se cruzam só pela
// altura mínima, sem coincidir no horário, viram um bloco só, com os títulos
// ligados por " + ". O clique nele abre um popover com uma linha por tarefa.
// A massa (api/sql/teste/060), na semana de 17 a 23/05/2026, todas
// pendentes, e "hoje" = terça, 06/10/2026, 10:00 (a grade abre rolada com
// 09:00 no topo):
// - ter 19/05: Alongar, 06:00 – 06:10 (Saúde › Atividade física),
//   Vitaminas, 06:15 – 06:20 (Saúde › Alimentação), e Meditar, 06:25 –
//   06:40 (Saúde), desenhadas de 06:00 a 06:55; e Ler as noticias, 06:30 –
//   06:40 (FAR › Habilidades sociais);
// - qua 20/05: Faxina, 09:00 – 12:00 (FAR › Aparência), e Ligar para a mae,
//   10:00 – 10:10 (FAR › Habilidades sociais), que coincidem no horário.
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_19_MAI = "terça-feira, 19 de maio de 2026";
const QUA_20_MAI = "quarta-feira, 20 de maio de 2026";
const ROTINA = ["Alongar", "Vitaminas", "Meditar"] as const;

/** Minuto do dia de uma hora: `minutos(16, 30)` = 990. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test("as curtas da mesma categoria que só se cruzam pela altura mínima viram um bloco, com os títulos ligados por \"+\", e a de outra categoria fica ao lado dele", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/5/19");
  const grade = new GradeHorarios(page);
  const terca = grade.coluna(TER_19_MAI);
  const grupo = grade.grupo(terca, ROTINA);

  await expect(grupo).toHaveAccessibleName("Alongar + Vitaminas + Meditar, 06:00");
  // Desenhado de 06:00 a 06:55, cabe em duas linhas: os títulos e o
  // intervalo, do início da primeira ao término da última.
  expect(await grade.linhasDoTexto(grupo)).toEqual([
    "Alongar + Vitaminas + Meditar",
    "06:00 – 06:40",
  ]);
  expect(await grade.minutoDoTopo(grupo, TER_19_MAI)).toBeCloseTo(minutos(6), 0);
  expect(await grade.minutosDaAltura(grupo, TER_19_MAI)).toBeCloseTo(55, 0);
  for (const titulo of ROTINA) {
    await expect(grade.tarefa(terca, titulo), titulo).toHaveCount(0);
  }

  const noticias = grade.tarefa(terca, "Ler as noticias");
  await expect(noticias).toHaveAccessibleName("Ler as noticias, 06:30");
  await expect(grade.tarefasEm(terca)).toHaveCount(2);
  const [coluna, doGrupo, dasNoticias] = await Promise.all([
    grade.caixa(terca),
    grade.caixa(grupo),
    grade.caixa(noticias),
  ]);
  expect(doGrupo.x + doGrupo.width).toBeLessThanOrEqual(dasNoticias.x + 0.5);
  expect(doGrupo.width).toBeLessThan(coluna.width * 0.6);
  expect(dasNoticias.width).toBeLessThan(coluna.width * 0.6);
});

test("as da mesma categoria que coincidem no horário continuam lado a lado, cada uma no seu bloco", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/5/19");
  const grade = new GradeHorarios(page);
  const quarta = grade.coluna(QUA_20_MAI);
  const faxina = grade.tarefa(quarta, "Faxina");
  const ligar = grade.tarefa(quarta, "Ligar para a mae");

  await expect(faxina).toHaveAccessibleName("Faxina, 09:00");
  await expect(ligar).toHaveAccessibleName("Ligar para a mae, 10:00");
  await expect(grade.tarefasEm(quarta)).toHaveCount(2);
  const [coluna, daFaxina, deLigar] = await Promise.all([
    grade.caixa(quarta),
    grade.caixa(faxina),
    grade.caixa(ligar),
  ]);
  expect(daFaxina.x + daFaxina.width).toBeLessThanOrEqual(deLigar.x + 0.5);
  expect(daFaxina.width).toBeLessThan(coluna.width * 0.6);
});

test("o clique no bloco agrupado abre um popover com uma linha por tarefa, e o ícone de cada uma alterna a situação dela, que o bloco mostra no título", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/5/19");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const grupo = grade.grupo(grade.coluna(TER_19_MAI), ROTINA);

  await grupo.click();

  const popover = grade.popoverDoGrupo(ROTINA);
  await expect(popover).toBeVisible();
  await expect(detalhes.dialogo).toHaveCount(0);
  const vitaminas = grade.tarefa(popover, "Vitaminas");
  await expect(grade.tarefa(popover, "Alongar")).toHaveAccessibleName("Alongar, 06:00");
  await expect(vitaminas).toHaveAccessibleName("Vitaminas, 06:15");
  await expect(grade.tarefa(popover, "Meditar")).toHaveAccessibleName("Meditar, 06:25");

  await grade.alternador(vitaminas).click();
  await expect(vitaminas).toHaveAccessibleName("Vitaminas, 06:15, concluída");
  await expect(popover).toBeVisible();
  await expect(detalhes.dialogo).toHaveCount(0);
  expect(await grade.traco(grade.tituloNoGrupo(grupo, "Vitaminas"))).toContain(
    "line-through",
  );
  expect(await grade.traco(grade.tituloNoGrupo(grupo, "Alongar"))).not.toContain(
    "line-through",
  );

  await grade.alternador(vitaminas).click();
  await expect(vitaminas).toHaveAccessibleName("Vitaminas, 06:15, não feita");
  await expect(grade.marcaNaoFiz(grupo)).toHaveCount(1);
  expect(await grade.traco(grade.tituloNoGrupo(grupo, "Vitaminas"))).not.toContain(
    "line-through",
  );

  await grade.fechar(popover).click();
  await expect(popover).toHaveCount(0);
});

test("o clique numa tarefa do popover fecha o popover e abre os detalhes dela ao lado do bloco agrupado", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/5/19");
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const grupo = grade.grupo(grade.coluna(TER_19_MAI), ROTINA);

  await grupo.click();
  await grade.tarefa(grade.popoverDoGrupo(ROTINA), "Meditar").click();

  await expect(detalhes.dialogo).toBeVisible();
  await expect(detalhes.titulo).toHaveText("Meditar");
  await expect(grade.popoverDoGrupo(ROTINA)).toHaveCount(0);
  // À direita do bloco, a 8 px, como os detalhes de uma tarefa sozinha.
  const [doGrupo, dosDetalhes] = await Promise.all([
    grade.caixa(grupo),
    grade.caixa(detalhes.dialogo),
  ]);
  expect(Math.abs(dosDetalhes.x - (doGrupo.x + doGrupo.width + 8))).toBeLessThanOrEqual(1);
});

test("arrastar uma tarefa do popover fecha o popover e a leva ao horário de destino, fora do grupo", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/5/19");
  const grade = new GradeHorarios(page);
  const terca = grade.coluna(TER_19_MAI);
  await grade.rolarAte("05:00");
  await grade.grupo(terca, ROTINA).click();
  const popover = grade.popoverDoGrupo(ROTINA);

  await arrastar(
    page,
    grade.pega(grade.tarefa(popover, "Meditar")),
    await grade.noHorario(TER_19_MAI, minutos(8)),
  );

  await expect(popover).toHaveCount(0);
  const meditar = grade.tarefa(terca, "Meditar");
  await expect(meditar).toHaveAccessibleName("Meditar, 08:00");
  expect(await grade.minutoDoTopo(meditar, TER_19_MAI)).toBeCloseTo(minutos(8), 0);
  await expect(grade.grupo(terca, ["Alongar", "Vitaminas"])).toHaveAccessibleName(
    "Alongar + Vitaminas, 06:00",
  );

  await page.reload();
  await expect(grade.tarefa(terca, "Meditar")).toHaveAccessibleName("Meditar, 08:00");
});
