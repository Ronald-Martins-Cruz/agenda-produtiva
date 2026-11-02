import { expect, test, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import {
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
} from "./suporte/Backlog";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { lerPortas } from "./suporte/portas";
import { Produtividade } from "./suporte/Produtividade";
import { proximoPatch, proximoPost, segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A duração da tarefa de dia inteiro na tela (escopo v3.2 §1, fase 56): com
// "Dia inteiro", o campo Duração no lugar do Início e do Término (no popover
// rápido, na página de edição e no Agendar do backlog); a faixa e os detalhes
// com a duração; e o "fora" das horas falando das tarefas sem duração.
//
// "Hoje" = terça, 06/10/2026, 10:00 (a criação sugere 11:00). A massa
// (api/sql/teste/010, 020, 040 e 070), sem nenhuma tarefa com duração de dia
// inteiro: o que um cenário precisa ele cria, pela tela ou pela API.
// - C (id 3): ter 06/10, dia inteiro, concluída; E (id 5): qua 07/10, dia
//   inteiro; F (id 6): qui 08/10, dia inteiro, peso 10 (a quinta tem "10 pts");
// - Água nas plantas (id 21): seg, qua e sex, 08:00 – 08:30, de 12 a 30/10;
// - Escrever o relatorio (id 40): seg 22/06, 14:00 – 16:30;
// - o usuário do backlog: "Visitar o museu", em Lazer, sem agenda.
// Os cenários gravam: cada um começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const SEG_22_JUN = "segunda-feira, 22 de junho de 2026";
const TER_23_JUN = "terça-feira, 23 de junho de 2026";
const AGUA = "Água nas plantas";
const RELATORIO = "Escrever o relatorio";
const EDITAR_RECORRENTE = "Editar tarefa recorrente";

/** Minuto do dia de horas e minutos. */
function minutos(horas: number, resto = 0): number {
  return horas * 60 + resto;
}

/**
 * Um pedido à API de dentro da página, com a sessão de quem entrou (o
 * `fetch` do app), para montar o que a tela não monta sozinha. Chame depois
 * de `entrar`, e recarregue a tela depois.
 */
async function pedirNaApi(
  page: Page,
  caminho: string,
  metodo: string,
  corpo: unknown,
): Promise<void> {
  const status = await page.evaluate(
    async ({ url, metodo, corpo }) => {
      const res = await fetch(url, {
        method: metodo,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      return res.status;
    },
    { url: `http://localhost:${String(lerPortas().api)}${caminho}`, metodo, corpo },
  );
  expect(status, `${metodo} ${caminho}`).toBe(200);
}

/** Abre a página de edição de uma tarefa de um dia, pelos detalhes. */
async function editar(page: Page, onde: "coluna" | "faixa", dia: string, titulo: string): Promise<PaginaEdicao> {
  const grade = new GradeHorarios(page);
  const lugar = onde === "coluna" ? grade.coluna(dia) : grade.diaInteiro(dia);
  await grade.tarefa(lugar, titulo).click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

test.describe("criar", () => {
  test("pelo popover rápido, a de dia inteiro com 2 h: o campo começa vazio, a faixa mostra a duração e a carga do dia soma as 2 h", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const quinta = new Produtividade(page).planejadoDoDia(
      casca.areaPrincipal.coluna(QUI_08),
    );
    await expect(quinta).toHaveAccessibleName("Planejado do dia: 10 pts");

    await grade.clicarNaFaixa(QUI_08);
    await expect(criacao.diaInteiro).toBeChecked();
    await expect(criacao.inicio).toHaveCount(0);
    await criacao.duracao.conferir("", "");
    await criacao.titulo.fill("Estudar");
    await criacao.escolherCategoriaPadrao();

    // De 1 min a 23 h 59: fora disso, o aviso e o Salvar desabilitado.
    await criacao.duracao.preencher("0", "0");
    await expect(criacao.duracao.aviso).toBeVisible();
    await expect(criacao.salvar).toBeDisabled();
    await criacao.duracao.preencher("24", "0");
    await expect(criacao.duracao.aviso).toBeVisible();
    await expect(criacao.salvar).toBeDisabled();
    await criacao.duracao.preencher("1", "60");
    await expect(criacao.duracao.aviso).toBeVisible();
    await expect(criacao.salvar).toBeDisabled();

    await criacao.duracao.preencher("2", "");
    await expect(criacao.duracao.aviso).toHaveCount(0);
    const post = proximoPost(page);
    await criacao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({
      data: "2026-10-08",
      hora: null,
      horaFim: null,
      duracaoMinutos: 120,
    });

    await expect(grade.tarefa(grade.diaInteiro(QUI_08), "Estudar")).toHaveText(
      "Estudar · 2 h",
    );
    await expect(quinta).toHaveAccessibleName("Planejado do dia: 15 pts · 2 h");
    await expect(quinta).toHaveAttribute(
      "title",
      "Planejado: 15 pontos e 2 h. Horas: só tarefas com duração (1 sem duração fora).",
    );
  });

  test("sem duração, a de dia inteiro continua fora das horas, e o POST leva a duração nula", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNaFaixa(QUI_08);
    await criacao.titulo.fill("Ler");
    await criacao.escolherCategoriaPadrao();
    const post = proximoPost(page);
    await criacao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({ hora: null, duracaoMinutos: null });
    await expect(grade.tarefa(grade.diaInteiro(QUI_08), "Ler")).toHaveText("Ler");
  });
});

test.describe("a página de edição", () => {
  test("mudar só a duração conta como mudança, e o PATCH leva a duração com a hora e o término nulos", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    const edicao = await editar(page, "faixa", QUI_08, "F");
    await expect(edicao.diaInteiro).toBeChecked();
    await edicao.duracao.conferir("", "");
    await edicao.duracao.preencher("1", "30");
    await edicao.fechar.click();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.continuarEditando.click();

    const patch = proximoPatch(page);
    await edicao.salvar.click();
    expect((await patch).postDataJSON()).toEqual({
      hora: null,
      horaFim: null,
      duracaoMinutos: 90,
    });
    await casca.esperarCaminho("/semana/2026/10/8");
    await expect(grade.tarefa(grade.diaInteiro(QUI_08), "F")).toHaveText("F · 1 h 30");

    const reaberta = await editar(page, "faixa", QUI_08, "F");
    await reaberta.duracao.conferir("1", "30");
  });

  test("numa repetida, a duração oferece os três escopos, e com \"Todas\" ela vai com a hora e o término nulos", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);

    // A de quarta vai sozinha para o dia inteiro, com a duração dela (30 min).
    const edicao = await editar(page, "coluna", QUA_14, AGUA);
    await edicao.diaInteiro.check();
    await edicao.duracao.conferir("0", "30");
    let patch = proximoPatch(page);
    await edicao.salvar.click();
    await escopo.escolher("Esta tarefa");
    expect((await patch).postDataJSON()).toEqual({
      hora: null,
      horaFim: null,
      duracaoMinutos: 30,
      escopo: "esta",
      dataOriginal: "2026-10-14",
    });
    await casca.esperarCaminho("/semana/2026/10/14");
    await expect(grade.tarefa(grade.diaInteiro(QUA_14), AGUA)).toHaveText(
      `${AGUA} · 30 min`,
    );
    await expect(grade.tarefa(grade.coluna(SEG_12), AGUA)).toHaveAccessibleName(
      `${AGUA}, 08:00`,
    );

    // Só a duração dela muda, e "Todas" leva a série inteira para o dia
    // inteiro com 1 h: a hora da série (08:00) não vai junto com a duração.
    const deNovo = await editar(page, "faixa", QUA_14, AGUA);
    await deNovo.duracao.conferir("0", "30");
    await deNovo.duracao.preencher("1", "0");
    patch = proximoPatch(page);
    await deNovo.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Todas as tarefas");
    const pedido = await patch;
    expect(pedido.postDataJSON()).toEqual({
      hora: null,
      horaFim: null,
      duracaoMinutos: 60,
      escopo: "todas",
      dataOriginal: "2026-10-14",
    });
    expect((await pedido.response())?.ok()).toBe(true);
    await casca.esperarCaminho("/semana/2026/10/14");
    for (const dia of [SEG_12, QUA_14, SEX_16]) {
      await expect(grade.tarefa(grade.diaInteiro(dia), AGUA)).toHaveText(`${AGUA} · 1 h`);
    }
  });
});

test.describe("marcar e desmarcar \"Dia inteiro\" na página de edição", () => {
  test("marcar \"Dia inteiro\" numa de 14:00 a 16:30 dá a Duração de 2 h 30, e desmarcar devolve o término", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);

    const edicao = await editar(page, "coluna", SEG_22_JUN, RELATORIO);
    await expect(edicao.duracao.grupo).toHaveCount(0);
    await edicao.diaInteiro.check();
    await expect(edicao.inicio).toHaveCount(0);
    await edicao.duracao.conferir("2", "30");
    await edicao.diaInteiro.uncheck();
    await expect(edicao.duracao.grupo).toHaveCount(0);
    await expect(edicao.inicio).toHaveValue("14:00");
    await expect(edicao.termino).toHaveValue("16:30");

    // Gravada de dia inteiro com 2 h 30 e reaberta, desmarcar põe o término
    // no início (o sugerido, 11:00) mais 2 h 30.
    await edicao.diaInteiro.check();
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    expect((await patch).postDataJSON()).toEqual({
      hora: null,
      horaFim: null,
      duracaoMinutos: 150,
    });
    await casca.esperarCaminho("/semana/2026/6/22");
    await expect(grade.tarefa(grade.diaInteiro(SEG_22_JUN), RELATORIO)).toHaveText(
      `${RELATORIO} · 2 h 30`,
    );

    const reaberta = await editar(page, "faixa", SEG_22_JUN, RELATORIO);
    await reaberta.duracao.conferir("2", "30");
    await reaberta.diaInteiro.uncheck();
    await expect(reaberta.inicio).toHaveValue("11:00");
    await expect(reaberta.termino).toHaveValue("13:30");
  });
});

test.describe("o arraste", () => {
  test("levado à faixa, o bloco mostra a duração; de volta à grade, o solto tem a duração enquanto a API responde", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/6/21");
    const grade = new GradeHorarios(page);
    const naFaixa = grade.tarefa(grade.diaInteiro(TER_23_JUN), RELATORIO);

    const ida = await segurarResposta(page, "**/tarefas/40", "PATCH");
    await arrastar(
      page,
      grade.pega(grade.tarefa(grade.coluna(SEG_22_JUN), RELATORIO)),
      grade.diaInteiro(TER_23_JUN),
    );
    await ida.pedido;
    // Enquanto a API responde, a faixa já mostra a duração que a tarefa leva.
    await expect(naFaixa).toHaveText(`${RELATORIO} · 2 h 30`);
    ida.liberar();
    await page.reload();
    await expect(naFaixa).toHaveText(`${RELATORIO} · 2 h 30`);

    const volta = await segurarResposta(page, "**/tarefas/40", "PATCH");
    await arrastar(page, grade.pega(naFaixa), await grade.noHorario(TER_23_JUN, minutos(9, 5)));
    await volta.pedido;
    const deVolta = grade.tarefa(grade.coluna(TER_23_JUN), RELATORIO);
    await expect(deVolta).toHaveAccessibleName(`${RELATORIO}, 09:00`);
    expect(await grade.minutosDaAltura(deVolta, TER_23_JUN)).toBeCloseTo(150, 0);
    expect(await grade.linhasDoTexto(deVolta)).toEqual([RELATORIO, "09:00 – 11:30"]);
    volta.liberar();
    await page.reload();
    await expect(deVolta).toHaveAccessibleName(`${RELATORIO}, 09:00`);
    expect(await grade.minutosDaAltura(deVolta, TER_23_JUN)).toBeCloseTo(150, 0);
  });
});

test.describe("os detalhes", () => {
  test("a de dia inteiro com duração diz a duração depois da data; sem duração, só a data", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    await pedirNaApi(page, "/tarefas/3", "PATCH", { duracaoMinutos: 120 });
    await page.reload();
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.tarefa(grade.diaInteiro(TER_06), "C").click();
    await expect(detalhes.texto("terça-feira, 6 de outubro · 2 h")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    await grade.tarefa(grade.diaInteiro(QUA_07), "E").click();
    await expect(detalhes.texto("quarta-feira, 7 de outubro")).toBeVisible();
  });
});

test.describe("o Agendar do backlog", () => {
  test("com \"Dia inteiro\", a Duração começa vazia e vai no agendar; a tarefa ligada mostra a duração na faixa", async ({
    page,
  }) => {
    await entrar(page, "/backlog", USUARIO_BACKLOG);
    const pagina = new PaginaBacklog(page);
    const detalhes = new DialogoItemBacklog(page);
    const museu = pagina.coluna("Lazer").cartao("Visitar o museu");

    await museu.abrir();
    await detalhes.agendar.click();
    await expect(detalhes.diaInteiro).toBeChecked();
    await expect(detalhes.inicio).toHaveCount(0);
    await detalhes.duracao.conferir("", "");
    await detalhes.data.fill("2026-10-08");
    await detalhes.duracao.preencher("0", "45");

    // Sem "Dia inteiro", o término fica a duração depois do início sugerido.
    await detalhes.diaInteiro.uncheck();
    await expect(detalhes.inicio).toHaveValue("11:00");
    await expect(detalhes.termino).toHaveValue("11:45");
    await detalhes.diaInteiro.check();
    await detalhes.duracao.conferir("0", "45");

    const agendar = page.waitForRequest(
      (pedido) => pedido.method() === "POST" && pedido.url().endsWith("/agendar"),
    );
    await detalhes.salvarAgendamento.click();
    expect((await agendar).postDataJSON()).toEqual({
      data: "2026-10-08",
      hora: null,
      horaFim: null,
      duracaoMinutos: 45,
    });
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await museu.abrir();
    await detalhes.verNaAgenda.click();
    await pagina.casca.esperarCaminho("/semana/2026/10/8");
    const grade = new GradeHorarios(page);
    await expect(grade.tarefa(grade.diaInteiro(QUI_08), "Visitar o museu")).toHaveText(
      "Visitar o museu · 45 min",
    );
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

  test("o campo Duração fica na folha da criação, sem rolagem horizontal", async ({
    page,
  }) => {
    // A sexta não tem tarefa de dia inteiro: o toque cai no espaço livre.
    await entrar(page, "/dia/2026/10/9");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.tocarNaFaixa(SEX_09);
    await expect(criacao.duracao.grupo).toBeVisible();
    const folha = await caixaDe(criacao.dialogo);
    const campo = await caixaDe(criacao.duracao.grupo);
    expect(campo.x).toBeGreaterThanOrEqual(folha.x);
    expect(campo.x + campo.width).toBeLessThanOrEqual(folha.x + folha.width);
    await semRolagemHorizontal(page);

    await criacao.titulo.fill("Estudar");
    await criacao.escolherCategoriaPadrao();
    await criacao.duracao.preencher("1", "15");
    await criacao.salvar.tap();
    await expect(grade.tarefa(grade.diaInteiro(SEX_09), "Estudar")).toHaveText(
      "Estudar · 1 h 15",
    );
  });
});
