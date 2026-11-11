import { expect, test } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { Produtividade } from "./suporte/Produtividade";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// O ícone da tarefa vira o botão que alterna a situação (ajuste da v2.1): a
// pendente mostra o círculo vazio, a concluída o círculo com o ✓ e a "Não
// fiz" o ✕. Um clique leva a pendente a concluída, a concluída a "Não fiz" e
// a "Não fiz" de volta a pendente, sem abrir os detalhes. A massa (api/sql/
// teste/007 a 040) e "hoje" = terça, 06/10/2026, 10:00. As tarefas que estes
// cenários usam, todas do usuário ativo:
// - o exemplo do design §4.1, semana de 04 a 10/10, 5 de 8 pontos (62%) às
//   10:00 de terça (conta só o que já terminou: a A e a B): B (seg 05, sem
//   hora, peso 3, pendente, atrasada), C (ter 06, sem hora, peso 8,
//   concluída; só conta quando a terça acaba) e D (ter 06, 14:00 – 14:30,
//   peso 2, pendente; a tarefa 4);
// - seg 12/10: Água nas plantas (08:00, série de seg, qua e sex de 12 a
//   30/10), entre as seis do dia.
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const AGUA = "Água nas plantas";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test("o ícone do bloco leva a pendente a concluída, a concluída a \"Não fiz\" e a \"Não fiz\" de volta a pendente, sem abrir os detalhes", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const avisos = new AvisoDesfazer(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");
  const alternador = grade.alternador(d);

  await expect(d).toHaveAccessibleName("D, 14:00");
  await expect(grade.iconePendente(d)).toBeVisible();
  await expect(grade.iconeConcluida(d)).toHaveCount(0);
  await expect(alternador).toHaveAccessibleName("Concluir");

  await alternador.click();
  await expect(d).toHaveAccessibleName("D, 14:00, concluída");
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(grade.iconeConcluida(d)).toBeVisible();
  await expect(grade.iconePendente(d)).toHaveCount(0);
  await expect(alternador).toHaveAccessibleName("Marcar como não feita");

  await alternador.click();
  await expect(d).toHaveAccessibleName("D, 14:00, não feita");
  await expect(avisos.aviso).toContainText("Tarefa marcada como não feita");
  await expect(grade.marcaNaoFiz(d)).toBeVisible();
  await expect(grade.iconeConcluida(d)).toHaveCount(0);
  await expect(alternador).toHaveAccessibleName("Marcar como pendente");

  await alternador.click();
  await expect(d).toHaveAccessibleName("D, 14:00");
  await expect(avisos.aviso).toContainText("Tarefa marcada como pendente");
  await expect(grade.iconePendente(d)).toBeVisible();
  await expect(grade.marcaNaoFiz(d)).toHaveCount(0);
  await expect(alternador).toHaveAccessibleName("Concluir");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("clicar fora do ícone continua abrindo os detalhes", async ({ page }) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");

  await d.click();

  await expect(page.getByRole("dialog", { name: "Detalhes da tarefa" })).toBeVisible();
  await expect(d).toHaveAccessibleName("D, 14:00");
});

test("na faixa \"dia inteiro\", concluir pelo ícone leva a semana de 62% a 100%, e o Desfazer a devolve", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const avisos = new AvisoDesfazer(page);
  const produtividade = new Produtividade(page);
  const b = grade.tarefa(grade.diaInteiro(SEG_05), "B");
  const c = grade.tarefa(grade.diaInteiro(TER_06), "C");
  await expect(produtividade.indicador).toHaveText("62%");
  await expect(grade.iconePendente(b)).toBeVisible();
  await expect(grade.iconeConcluida(c)).toBeVisible();
  await expect(grade.alternador(c)).toHaveAccessibleName("Marcar como não feita");

  await grade.alternador(b).click();

  await expect(b).toHaveAccessibleName("B, concluída");
  // A B já terminou (é de segunda): 8 de 8 pontos (design §4.1).
  await expect(produtividade.indicador).toHaveText("100%");
  await expect(produtividade.pontosDoPainel).toHaveText("8 de 8 pontos");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await avisos.desfazer.click();
  await expect(b).toHaveAccessibleName("B");
  await expect(produtividade.indicador).toHaveText("62%");
});

test("numa repetida, o ícone vale só para a ocorrência, sem perguntar o escopo", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/12");
  const grade = new GradeHorarios(page);
  const segunda = grade.tarefa(grade.coluna(SEG_12), AGUA);

  await grade.alternador(segunda).click();

  await expect(segunda).toHaveAccessibleName(`${AGUA}, 08:00, concluída`);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(grade.tarefa(grade.coluna(QUA_14), AGUA)).toHaveAccessibleName(
    `${AGUA}, 08:00`,
  );
});

test("se a API recusa, a tarefa fica como estava e o canto avisa a falha", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  await page.route("**/tarefas/4/conclusao", (rota) => rota.abort());
  const grade = new GradeHorarios(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");

  await grade.alternador(d).click();

  await expect(new AvisoDesfazer(page).aviso).toContainText(
    "Não foi possível alterar a tarefa.",
  );
  await expect(d).toHaveAccessibleName("D, 14:00");
  await expect(grade.alternador(d)).toHaveAccessibleName("Concluir");
});

test("enquanto a API não responde, outro clique no ícone não faz nada, e o Desfazer volta à pendente", async ({
  page,
}) => {
  await entrar(page, "/semana/2026/10/6");
  const grade = new GradeHorarios(page);
  const avisos = new AvisoDesfazer(page);
  const d = grade.tarefa(grade.coluna(TER_06), "D");
  const put = await segurarResposta(page, "**/tarefas/4/conclusao", "PUT");

  await grade.alternador(d).click();
  await put.pedido;
  await grade.alternador(d).click();
  put.liberar();

  await expect(d).toHaveAccessibleName("D, 14:00, concluída");
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  // Um segundo pedido seria outra conclusão, a última alteração: desfazê-la
  // deixaria a tarefa concluída.
  await avisos.desfazer.click();
  await expect(d).toHaveAccessibleName("D, 14:00");
});
