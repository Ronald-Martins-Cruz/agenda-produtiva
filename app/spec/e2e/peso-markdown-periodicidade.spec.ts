import { expect, test } from "@playwright/test";

import {
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
} from "./suporte/Backlog";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { NAO_SE_REPETE, PERSONALIZAR, PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const QUI_15 = "quinta-feira, 15 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";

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

test.describe("peso decimal e sem limite superior", () => {
  test("cria tarefa com peso decimal e edita para peso alto sem limite superior", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const detalhes = new PopoverDetalhes(page);
    const edicao = new PaginaEdicao(page);
    const produtividade = new Produtividade(page);

    await grade.clicarNoHorario(QUI_15, minutos("10:00"));
    await criacao.titulo.fill("Estudar calculo");
    await criacao.escolherCategoriaPadrao();
    await criacao.peso.fill("0");
    await expect(criacao.avisoDoPeso).toBeVisible();
    await expect(criacao.salvar).toBeDisabled();

    await criacao.peso.fill("1,2345");
    await expect(criacao.avisoDoPeso).toBeVisible();
    await expect(criacao.salvar).toBeDisabled();

    await criacao.peso.fill("2,5");
    await expect(criacao.avisoDoPeso).toHaveCount(0);
    await expect(criacao.salvar).toBeEnabled();
    await criacao.salvar.click();
    await expect(criacao.dialogo).toHaveCount(0);

    const carga = produtividade.planejadoDoDia(casca.areaPrincipal.coluna(QUI_15));
    await expect(carga).toHaveText(/2,5 pts/);

    const tarefa = grade.tarefa(grade.coluna(QUI_15), "Estudar calculo");
    await tarefa.click();
    await expect(detalhes.texto("Peso 2,5")).toBeVisible();
    await detalhes.editar.click();
    await edicao.esperar();
    await expect(edicao.peso).toHaveValue("2,5");

    await edicao.peso.fill("1000");
    await edicao.salvar.click();
    await expect(grade.tarefa(grade.coluna(QUI_15), "Estudar calculo")).toBeVisible();
    await expect(carga).toHaveText(/1000 pts/);

    await grade.tarefa(grade.coluna(QUI_15), "Estudar calculo").click();
    await expect(detalhes.texto("Peso 1000")).toBeVisible();
  });

  test("no backlog, aceita peso decimal e alto nos detalhes do item", async ({ page }) => {
    await entrar(page, "/backlog", USUARIO_BACKLOG);
    const pagina = new PaginaBacklog(page);
    const detalhes = new DialogoItemBacklog(page);

    const saude = pagina.coluna("Saúde");
    const cartao = saude.cartao("Marcar o dentista");
    await cartao.abrir();
    await expect(detalhes.dialogo).toBeVisible();

    await detalhes.peso.fill("100,5");
    await detalhes.salvar.click();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(cartao.peso).toHaveText("100,5 pts");
  });
});

test.describe("descrição em Markdown", () => {
  test("pré-visualiza Markdown na criação e renderiza formatado nos detalhes da tarefa", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/14");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const detalhes = new PopoverDetalhes(page);

    const markdown = [
      "# Roteiro",
      "",
      "Texto **forte**, *italico* e `codigo` com [referencia](https://exemplo.com).",
      "",
      "- Primeiro passo",
      "- [x] Passo concluido",
    ].join("\n");

    await grade.clicarNoHorario(SEX_16, minutos("11:00"));
    await criacao.titulo.fill("Revisao com markdown");
    await criacao.escolherCategoriaPadrao();
    await criacao.descricao.fill(markdown);

    await criacao.visualizarDescricao.click();
    await expect(criacao.dialogo.getByRole("heading", { name: "Roteiro" })).toBeVisible();
    await expect(criacao.dialogo.locator("strong", { hasText: "forte" })).toBeVisible();
    await criacao.escreverDescricao.click();
    await expect(criacao.descricao).toHaveValue(markdown);

    await criacao.salvar.click();
    await expect(criacao.dialogo).toHaveCount(0);

    await grade.tarefa(grade.coluna(SEX_16), "Revisao com markdown").click();
    await expect(detalhes.titulo).toHaveText("Revisao com markdown");
    await expect(detalhes.dialogo.getByRole("heading", { name: "Roteiro" })).toBeVisible();
    await expect(detalhes.dialogo.locator("strong", { hasText: "forte" })).toBeVisible();
    await expect(detalhes.dialogo.locator("em", { hasText: "italico" })).toBeVisible();
    await expect(detalhes.dialogo.locator("code", { hasText: "codigo" })).toBeVisible();
    const link = detalhes.dialogo.getByRole("link", { name: "referencia" });
    await expect(link).toHaveAttribute("href", "https://exemplo.com");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(detalhes.dialogo.getByRole("listitem")).toHaveCount(2);
    await expect(detalhes.dialogo.getByRole("checkbox")).toBeChecked();
  });
});

test.describe("periodicidade no modal de criação", () => {
  test("cria uma tarefa recorrente por atalho direto no modal de criação", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const detalhes = new PopoverDetalhes(page);

    await grade.clicarNoHorario(QUA_07, minutos("08:00"));
    await expect(criacao.repeticao).toHaveValue(NAO_SE_REPETE);
    await criacao.escolherRepeticao("Diariamente");
    await expect(criacao.repeticao).toHaveValue("Diariamente");
    await criacao.criar("Beber agua");
    await expect(criacao.dialogo).toHaveCount(0);

    await expect(grade.tarefa(grade.coluna(QUA_07), "Beber agua")).toBeVisible();
    await expect(grade.tarefa(grade.coluna(QUI_08), "Beber agua")).toBeVisible();
    await expect(grade.tarefa(grade.coluna(SEX_09), "Beber agua")).toBeVisible();
    await expect(grade.tarefa(grade.coluna(SAB_10), "Beber agua")).toBeVisible();

    await grade.tarefa(grade.coluna(QUI_08), "Beber agua").click();
    await expect(detalhes.texto("Diariamente")).toBeVisible();
  });

  test("personaliza a repetição no modal sem fechá-lo e leva a escolha para Mais opções", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);
    const personalizar = new DialogoPersonalizar(page);
    const edicao = new PaginaEdicao(page);

    await grade.clicarNoHorario(QUA_07, minutos("16:00"));
    await criacao.titulo.fill("Alongamento");
    await criacao.escolherCategoriaPadrao();
    await criacao.escolherRepeticao(PERSONALIZAR);

    await expect(personalizar.dialogo).toBeVisible();
    await personalizar.intervalo.fill("2");
    await personalizar.apos.check();
    await personalizar.ocorrencias.fill("3");
    await personalizar.concluir.click();

    await expect(personalizar.dialogo).toHaveCount(0);
    await expect(criacao.dialogo).toBeVisible();
    await expect(criacao.repeticao).toHaveValue(
      "A cada 2 semanas: cada quarta-feira, 3 vezes",
    );

    await criacao.maisOpcoes.click();
    await edicao.esperar();
    await expect(edicao.repeticao).toHaveValue(
      "A cada 2 semanas: cada quarta-feira, 3 vezes",
    );
  });
});
