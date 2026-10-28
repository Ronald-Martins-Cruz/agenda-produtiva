import { expect, test, type Locator, type Page } from "@playwright/test";

import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { DialogoPreferencias } from "./suporte/DialogoPreferencias";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// Categorias e as Preferências no celular (escopo v3 §5), no Pixel 7: a
// árvore, o ⋮, os diálogos e o diálogo das Preferências cabem na tela e
// funcionam no toque. A massa dá ao usuário ativo a lista inicial
// (api/sql/teste/007-categorias.sql), em ordem de pt-BR. Os cenários alteram
// as categorias e a preferência: cada um começa da massa, e o arquivo a
// devolve no fim.
test.use(CELULAR);

const LISTA_INICIAL = [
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

/** 40 caracteres: o máximo do nome (`NOME_CATEGORIA_MAXIMO`). */
const NOME_COM_40 = "Leituras e estudos para o fim de semana!";

/** A margem lateral do conteúdo no compacto (a da Análise também). */
const MARGEM_DO_COMPACTO = 16;
/** O lado mínimo de um alvo de toque pequeno, como o ⋮. */
const ALVO_DE_TOQUE = 40;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrir(page: Page): Promise<PaginaCategorias> {
  await entrar(page, "/categorias");
  const pagina = new PaginaCategorias(page);
  await expect(pagina.casca.cabecalho.titulo).toHaveText("Categorias");
  await expect(pagina.ativas).toBeVisible();
  return pagina;
}

/** Nem a página nem o painel rolam na horizontal. */
async function semRolagem(page: Page): Promise<void> {
  await semRolagemHorizontal(page);
  await semRolagemHorizontalNoPainel(page);
}

/**
 * A caixa de `alvo` cabe inteira na largura da tela. Mede depois de acabarem
 * as animações dele e de quem o contém (a entrada do menu e do diálogo do
 * Radix aumenta a caixa de 95 % a 100 %): medida no meio delas, uma caixa que
 * passasse alguns pixels da tela ainda caberia.
 */
async function esperarNaLarguraDaTela(alvo: Locator): Promise<void> {
  await alvo.evaluate(async (elemento) => {
    const animacoes: Animation[] = [];
    for (let atual: Element | null = elemento; atual !== null; atual = atual.parentElement) {
      animacoes.push(...atual.getAnimations());
    }
    await Promise.all(
      animacoes.map((animacao) => animacao.finished.catch(() => undefined)),
    );
  });
  const caixa = await caixaDe(alvo);
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(CELULAR.viewport.width);
}

test.describe("Categorias no celular", () => {
  test("a árvore cabe na tela, com a margem do compacto, e o ⋮ de cada linha é um alvo de toque inteiro na tela", async ({
    page,
  }) => {
    const pagina = await abrir(page);

    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL);
    expect((await caixaDe(pagina.novaCategoria)).x).toBe(MARGEM_DO_COMPACTO);
    for (const nome of ["Carreira", "Habilidades sociais", "Tratamento da dor"]) {
      const acoes = pagina.botaoAcoes(nome);
      await esperarNaLarguraDaTela(acoes);
      const caixa = await caixaDe(acoes);
      expect(caixa.width).toBeGreaterThanOrEqual(ALVO_DE_TOQUE);
      expect(caixa.height).toBeGreaterThanOrEqual(ALVO_DE_TOQUE);
    }
    await esperarNaLarguraDaTela(pagina.novaSubcategoria("Saúde"));
    await semRolagem(page);
  });

  test("o ⋮ de uma categoria abre o menu, e Renomear funciona no toque", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.botaoAcoes("FAR").tap();
    await esperarNaLarguraDaTela(page.getByRole("menu"));
    await pagina.itemDoMenu("Renomear").tap();

    await expect(dialogo.titulo).toHaveText('Renomear "FAR"');
    await esperarNaLarguraDaTela(dialogo.dialogo);
    await dialogo.nome.fill("Social");
    await dialogo.salvar.tap();
    await dialogo.esperarFechar();

    await expect
      .poll(() => pagina.arvore())
      .toEqual([
        "Carreira",
        "Carreira › Concursos",
        "Carreira › Faculdade",
        "Carreira › Trabalho",
        "Saúde",
        "Saúde › Alimentação",
        "Saúde › Atividade física",
        "Saúde › Sono",
        "Saúde › Tratamento da dor",
        "Social",
        "Social › Aparência",
        "Social › Habilidades sociais",
      ]);
    await semRolagem(page);
  });

  test("Nova subcategoria funciona no toque, e o diálogo de trocar a cor cabe com as dez cores", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.novaSubcategoria("Saúde").tap();
    await expect(dialogo.titulo).toHaveText("Nova subcategoria em Saúde");
    await esperarNaLarguraDaTela(dialogo.dialogo);
    await dialogo.nome.fill("Leitura");
    await dialogo.salvar.tap();
    await dialogo.esperarFechar();
    await expect
      .poll(() => pagina.arvore())
      .toContain("Saúde › Leitura");

    await pagina.botaoAcoes("Saúde").tap();
    await pagina.itemDoMenu("Trocar a cor").tap();
    await esperarNaLarguraDaTela(dialogo.dialogo);
    await expect(dialogo.cores).toHaveCount(10);
    for (const cor of await dialogo.cores.all()) {
      await esperarNaLarguraDaTela(cor);
    }
    await dialogo.cor("Roxo").tap();
    await expect(dialogo.cor("Roxo")).toBeChecked();
    await dialogo.cancelar.tap();
    await dialogo.esperarFechar();
    await semRolagem(page);
  });
});

test.describe("um nome longo no celular", () => {
  test("uma categoria com o nome de 40 caracteres cabe na árvore e no detalhe da Análise, sem rolar na horizontal", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;
    await pagina.botaoAcoes("Saúde").tap();
    await pagina.itemDoMenu("Renomear").tap();
    await dialogo.nome.fill(NOME_COM_40);
    await dialogo.salvar.tap();
    await dialogo.esperarFechar();
    await expect(pagina.linha(NOME_COM_40)).toBeVisible();
    await esperarNaLarguraDaTela(pagina.botaoAcoes(NOME_COM_40));
    await semRolagem(page);

    // As tarefas do usuário ativo ficam em Saúde e em FAR (api/sql/teste).
    await pagina.casca.abrir("/analise/semana/2026/10/6");
    const analise = new PaginaAnalise(page);
    await analise.linha(NOME_COM_40).tap();
    await expect(analise.todasAsCategorias).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("heading", { name: NOME_COM_40 }),
    ).toBeVisible();
    await esperarNaLarguraDaTela(analise.todasAsCategorias);
    await semRolagem(page);
  });
});

test.describe("as Preferências no celular", () => {
  test("o avatar abre o diálogo, que cabe na tela; escolher a outra opção e salvar grava a escolha", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6");
    const preferencias = new DialogoPreferencias(page);

    async function abrirPreferencias(): Promise<void> {
      await casca.cabecalho.avatar.tap();
      await page.getByRole("menuitem", { name: "Preferências" }).tap();
      await expect(preferencias.dialogo).toBeVisible();
    }

    await abrirPreferencias();
    await esperarNaLarguraDaTela(preferencias.dialogo);
    await expect(preferencias.opcoes.first()).toBeVisible();
    // A outra opção, qualquer que seja a lista: a primeira que não está marcada.
    const marcadas = await preferencias.opcoes.evaluateAll((opcoes) =>
      opcoes.map((opcao) => opcao.getAttribute("aria-checked") === "true"),
    );
    expect(marcadas.length).toBeGreaterThan(1);
    const outra = preferencias.opcoes.nth(marcadas.indexOf(false));
    for (const opcao of await preferencias.opcoes.all()) {
      await esperarNaLarguraDaTela(opcao);
    }
    await esperarNaLarguraDaTela(preferencias.salvar);
    await outra.tap();
    await expect(outra).toBeChecked();
    await preferencias.salvar.tap();
    await preferencias.esperarFechar();

    await abrirPreferencias();
    await expect(outra).toBeChecked();
    await preferencias.cancelar.tap();
    await preferencias.esperarFechar();
  });
});
