import { expect, test, type Locator, type Page } from "@playwright/test";

import { ESCOLHA_A_CATEGORIA } from "./suporte/CampoCategoria";
import { lerTokenDaCategoria } from "./suporte/cor";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { proximoPatch, proximoPost } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// "Hoje" = terça, 06/10/2026, 10:00. A massa dá ao usuário ativo a lista
// inicial de categorias (api/sql/teste/007-categorias.sql) e põe
// (api/sql/teste/010 e 020):
// - B (id 2): avulsa, seg 05/10, dia inteiro, em "Saúde › Atividade física";
// - D (id 4): avulsa, ter 06/10 às 14:00, em "FAR › Habilidades sociais";
// - Água nas plantas (id 21): seg, qua e sex às 08:00, de 12 a 30/10, em
//   "Saúde" (direto na categoria).
// Cada cenário começa da massa, e o arquivo a devolve no fim.
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const SEG_12 = "segunda-feira, 12 de outubro de 2026";
const QUA_14 = "quarta-feira, 14 de outubro de 2026";
const SEX_16 = "sexta-feira, 16 de outubro de 2026";
const AGUA = "Água nas plantas";
const EDITAR_RECORRENTE = "Editar tarefa recorrente";

/** As ativas do usuário 1, na ordem da árvore (a da API, em pt-BR). */
const ATIVAS = [
  "Carreira",
  "Carreira › Concursos",
  "Carreira › Faculdade",
  "Carreira › Trabalho",
  "FAR",
  "FAR › Aparência",
  "FAR › Habilidades sociais",
  "Saúde",
  "Saúde › Alimentação",
  "Saúde › Atividade física",
  "Saúde › Sono",
  "Saúde › Tratamento da dor",
];
const SAUDE_E_AS_FILHAS = ATIVAS.filter((caminho) => caminho.startsWith("Saúde"));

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

/** Abre a página de edição de uma tarefa, pelos detalhes. */
async function editar(page: Page, tarefa: Locator): Promise<PaginaEdicao> {
  await tarefa.click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

/** Confere a categoria com que a página de edição da tarefa abre, e fecha a página sem mudar nada. */
async function esperarCategoriaGravada(
  page: Page,
  tarefa: Locator,
  categoria: string,
): Promise<void> {
  const edicao = await editar(page, tarefa);
  await expect(edicao.categoria.campo).toHaveText(categoria);
  await edicao.fechar.click();
  await expect(edicao.pagina).toHaveCount(0);
}

/** Arquiva categorias pela tela Categorias e volta à agenda em `caminho`. */
async function arquivar(page: Page, nomes: string[], caminho: string): Promise<void> {
  await entrar(page, "/categorias");
  const categorias = new PaginaCategorias(page);
  for (const nome of nomes) {
    await categorias.acao(nome, "Arquivar");
    await expect(categorias.linha(nome)).toHaveCount(0);
  }
  await page.goto(caminho);
  await expect(new GradeHorarios(page).colunas.first()).toBeVisible();
}

test.describe("o campo Categoria", () => {
  test("começa vazio, e Salvar fica desabilitado sem categoria, no popover e na página nova", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const criacao = new PopoverCriacao(page);

    await new GradeHorarios(page).clicarNoHorario(QUA_07, minutos("15:40"));
    await expect(criacao.categoria.campo).toHaveText(ESCOLHA_A_CATEGORIA);
    await criacao.titulo.fill("Dormir cedo");
    await expect(criacao.salvar).toBeDisabled();
    await criacao.categoria.escolher("Saúde › Sono");
    await expect(criacao.salvar).toBeEnabled();

    await page.goto("/tarefas/nova");
    const edicao = new PaginaEdicao(page);
    await edicao.esperar();
    await expect(edicao.categoria.campo).toHaveText(ESCOLHA_A_CATEGORIA);
    await edicao.titulo.fill("Dormir cedo");
    await expect(edicao.salvar).toBeDisabled();
    await edicao.categoria.escolher("Saúde › Sono");
    await expect(edicao.salvar).toBeEnabled();
  });

  test("Enter escolhe a primeira da lista filtrada sem salvar, e Esc fecha só a lista", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const criacao = new PopoverCriacao(page);
    const { categoria } = criacao;
    await new GradeHorarios(page).clicarNoHorario(QUA_07, minutos("15:40"));
    await criacao.titulo.fill("Dormir cedo");

    await categoria.filtrar("sono");
    await categoria.filtro.press("Enter");
    await expect(categoria.lista).toHaveCount(0);
    await expect(categoria.campo).toHaveText("Saúde › Sono");
    await expect(criacao.dialogo).toBeVisible();
    await expect(criacao.salvar).toBeEnabled();

    await categoria.abrir();
    await page.keyboard.press("Escape");
    await expect(categoria.lista).toHaveCount(0);
    await expect(criacao.dialogo).toBeVisible();
    await expect(categoria.campo).toHaveText("Saúde › Sono");
  });

});

test.describe("a lista do campo", () => {
  test("a lista tem as ativas na ordem da árvore, com a cor de cada uma, e digitar filtra por um trecho do caminho, sem diferença de maiúsculas e acentos", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/6");
    const { categoria } = new PopoverCriacao(page);
    await new GradeHorarios(page).clicarNoHorario(QUA_07, minutos("15:40"));

    await categoria.abrir();
    await expect(categoria.opcoes).toHaveText(ATIVAS);
    expect(await categoria.corDaOpcao("Saúde › Sono")).toBe(
      (await lerTokenDaCategoria(page, "verde")).fundo,
    );
    expect(await categoria.corDaOpcao("FAR")).toBe((await lerTokenDaCategoria(page, "rosa")).fundo);
    expect(await categoria.corDaOpcao("Carreira › Trabalho")).toBe(
      (await lerTokenDaCategoria(page, "azul")).fundo,
    );

    // "so" está em "Sono", e também em "sociais" e em "Concursos".
    await categoria.filtrar("so");
    await expect(categoria.opcoes).toHaveText([
      "Carreira › Concursos",
      "FAR › Habilidades sociais",
      "Saúde › Sono",
    ]);
    // O caminho inteiro conta: "sau" traz Saúde e as filhas.
    await categoria.filtrar("saú");
    await expect(categoria.opcoes).toHaveText(SAUDE_E_AS_FILHAS);
    await categoria.filtrar("sau");
    await expect(categoria.opcoes).toHaveText(SAUDE_E_AS_FILHAS);
    await categoria.filtrar("SONO");
    await expect(categoria.opcoes).toHaveText(["Saúde › Sono"]);
    await categoria.filtrar("xyz");
    await expect(categoria.opcoes).toHaveCount(0);
    await expect(categoria.lista).toContainText("Nenhuma categoria encontrada.");
  });

  test("a categoria arquivada, e a subcategoria de uma arquivada, ficam fora da lista", async ({
    page,
  }) => {
    await arquivar(page, ["Sono", "FAR"], "/semana/2026/10/6");
    const { categoria } = new PopoverCriacao(page);
    await new GradeHorarios(page).clicarNoHorario(QUA_07, minutos("15:40"));

    await categoria.abrir();
    await expect(categoria.opcoes).toHaveText(
      ATIVAS.filter((caminho) => caminho !== "Saúde › Sono" && !caminho.startsWith("FAR")),
    );
  });
});

test.describe("criar", () => {
  test("cria numa subcategoria e numa categoria", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUA_07, minutos("15:40"));
    await criacao.titulo.fill("Dormir cedo");
    await criacao.categoria.escolher("Saúde › Sono");
    const post = proximoPost(page);
    await criacao.salvar.click();
    expect((await post).postDataJSON()).toMatchObject({ categoriaId: expect.any(Number) });
    await expect(criacao.dialogo).toHaveCount(0);

    await grade.clicarNoHorario(QUA_07, minutos("18:10"));
    await criacao.titulo.fill("Jantar com amigos");
    await criacao.categoria.escolher("FAR");
    await criacao.salvar.click();
    await expect(criacao.dialogo).toHaveCount(0);

    const naQuarta = grade.coluna(QUA_07);
    await esperarCategoriaGravada(page, grade.tarefa(naQuarta, "Dormir cedo"), "Saúde › Sono");
    await esperarCategoriaGravada(page, grade.tarefa(naQuarta, "Jantar com amigos"), "FAR");
  });

  test("Mais opções leva a categoria para a página, que a salva", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const criacao = new PopoverCriacao(page);

    await grade.clicarNoHorario(QUA_07, minutos("15:40"));
    await criacao.titulo.fill("Cortar o cabelo");
    await criacao.categoria.escolher("FAR › Aparência");
    await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();

    const edicao = new PaginaEdicao(page);
    await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
    await expect(edicao.categoria.campo).toHaveText("FAR › Aparência");
    await edicao.salvar.click();

    await expect(edicao.pagina).toHaveCount(0);
    await esperarCategoriaGravada(page, grade.tarefa(grade.coluna(QUA_07), "Cortar o cabelo"), "FAR › Aparência");
  });
});

test.describe("editar", () => {
  test("muda a categoria de uma avulsa: sair sem salvar pergunta, e o PATCH leva só ela", async ({ page }) => {
    await entrar(page, "/semana/2026/10/6");
    const grade = new GradeHorarios(page);
    const d = grade.tarefa(grade.coluna(TER_06), "D");

    const edicao = await editar(page, d);
    await expect(edicao.categoria.campo).toHaveText("FAR › Habilidades sociais");
    await edicao.categoria.escolher("Saúde › Alimentação");
    // Mudar só a categoria já conta como mudança: sair pergunta.
    await edicao.fechar.click();
    await expect(edicao.dialogoDescartar).toBeVisible();
    await edicao.continuarEditando.click();
    const patch = proximoPatch(page);
    await edicao.salvar.click();

    expect((await patch).postDataJSON()).toEqual({ categoriaId: expect.any(Number) });
    await expect(edicao.pagina).toHaveCount(0);
    await esperarCategoriaGravada(page, d, "Saúde › Alimentação");
  });

  test("muda a categoria de uma ocorrência com Esta tarefa e com Todas, que os três escopos oferecem", async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/12");
    const grade = new GradeHorarios(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const agua = (dia: string): Locator => grade.tarefa(grade.coluna(dia), AGUA);

    let edicao = await editar(page, agua(QUA_14));
    await expect(edicao.categoria.campo).toHaveText("Saúde");
    await edicao.categoria.escolher("Saúde › Alimentação");
    await edicao.salvar.click();
    // Como o peso: mudar a categoria não tira "Esta tarefa".
    await expect(escopo.opcoes).toHaveCount(3);
    await expect(escopo.opcao("Esta tarefa")).toBeVisible();
    let patch = proximoPatch(page);
    await escopo.escolher("Esta tarefa");
    expect((await patch).postDataJSON()).toEqual({
      categoriaId: expect.any(Number),
      escopo: "esta",
      dataOriginal: "2026-10-14",
    });
    await expect(edicao.pagina).toHaveCount(0);
    await esperarCategoriaGravada(page, agua(QUA_14), "Saúde › Alimentação");
    await esperarCategoriaGravada(page, agua(SEX_16), "Saúde");

    edicao = await editar(page, agua(SEX_16));
    await edicao.categoria.escolher("FAR › Aparência");
    await edicao.salvar.click();
    patch = proximoPatch(page);
    await escopo.escolher("Todas as tarefas");
    expect((await patch).postDataJSON()).toEqual({
      categoriaId: expect.any(Number),
      escopo: "todas",
      dataOriginal: "2026-10-16",
    });
    await expect(edicao.pagina).toHaveCount(0);
    await esperarCategoriaGravada(page, agua(SEG_12), "FAR › Aparência");
    await esperarCategoriaGravada(page, agua(SEX_16), "FAR › Aparência");
  });

  test("a tarefa numa categoria arquivada abre a página com ela, fora da lista, e salva outro campo sem trocá-la", async ({
    page,
  }) => {
    await arquivar(page, ["Atividade física"], "/semana/2026/10/6");
    const grade = new GradeHorarios(page);

    const edicao = await editar(page, grade.tarefa(grade.diaInteiro(SEG_05), "B"));
    await expect(edicao.categoria.campo).toHaveText("Saúde › Atividade física (arquivada)");
    await edicao.categoria.abrir();
    await expect(edicao.categoria.opcoes).toHaveText(
      ATIVAS.filter((caminho) => caminho !== "Saúde › Atividade física"),
    );
    await page.keyboard.press("Escape");
    await expect(edicao.categoria.lista).toHaveCount(0);

    await edicao.titulo.fill("B revisada");
    const patch = proximoPatch(page);
    await edicao.salvar.click();

    expect((await patch).postDataJSON()).toEqual({ titulo: "B revisada" });
    await expect(edicao.pagina).toHaveCount(0);
    await esperarCategoriaGravada(page, grade.tarefa(grade.diaInteiro(SEG_05), "B revisada"), "Saúde › Atividade física (arquivada)");
  });
});
