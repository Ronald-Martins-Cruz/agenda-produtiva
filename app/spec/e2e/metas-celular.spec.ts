import { expect, test, type Locator, type Page } from "@playwright/test";

import { caixaDe, CELULAR, semRolagemHorizontal } from "./suporte/celular";
import { restaurarMassa } from "./suporte/massa";
import { PaginaMetas, USUARIO_METAS } from "./suporte/Metas";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A tela Metas no compacto (design §5.14), no Pixel 7 (412 × 839), com a
// massa do usuário das metas (api/sql/teste/080-metas.sql). "Hoje" é terça,
// 06/10/2026. O cenário do formulário grava: cada cenário começa da massa, e
// o arquivo a devolve no fim.
test.use(CELULAR);

const ATIVIDADE_FISICA = "Saúde › Atividade física · 3 vezes por semana";
/** A margem da tela dos dois lados, no compacto. */
const MARGEM_PX = 16;
/** O ⋮ de cada cartão, para o dedo. */
const BOTAO_DO_DEDO_PX = 40;
/** A folha pela base não passa de 90 % da altura da tela. */
const ALTURA_MAXIMA_DA_FOLHA = 0.9;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrirMetas(page: Page): Promise<PaginaMetas> {
  await entrar(page, "/metas", USUARIO_METAS);
  const pagina = new PaginaMetas(page);
  await expect(pagina.casca.cabecalho.titulo).toHaveText("Metas");
  await expect(pagina.cartao(ATIVIDADE_FISICA).raiz).toBeVisible();
  return pagina;
}

function tela(page: Page): { width: number; height: number } {
  const tamanho = page.viewportSize();
  if (tamanho === null) {
    throw new Error("a página não tem janela");
  }
  return tamanho;
}

/** Espera o elemento terminar de entrar (a folha sobe pela base, animada). */
async function esperarAnimacoes(alvo: Locator): Promise<void> {
  await alvo.evaluate((elemento) =>
    Promise.all(elemento.getAnimations().map((animacao) => animacao.finished)).then(
      () => undefined,
    ),
  );
}

/**
 * A janela é uma folha pela base: a caixa encosta na base da tela, vai de
 * uma borda à outra e não passa de 90 % da altura.
 */
async function conferirFolhaNaBase(page: Page, janela: Locator): Promise<void> {
  await expect(janela).toBeVisible();
  await esperarAnimacoes(janela);
  const caixa = await caixaDe(janela);
  const { width, height } = tela(page);
  expect(caixa.x, "a folha começa na borda esquerda").toBeCloseTo(0, 0);
  expect(caixa.width, "a folha vai de lado a lado").toBeCloseTo(width, 0);
  expect(caixa.y + caixa.height, "a folha encosta na base").toBeCloseTo(height, 0);
  expect(caixa.height).toBeLessThanOrEqual(height * ALTURA_MAXIMA_DA_FOLHA + 1);
}

test("no celular, a tela tem 16 px de margem dos lados, não rola na horizontal e o ⋮ tem 40 px", async ({
  page,
}) => {
  const pagina = await abrirMetas(page);
  const { width } = tela(page);

  const cartao = pagina.cartao(ATIVIDADE_FISICA);
  const caixa = await caixaDe(cartao.raiz);
  expect(caixa.x, "a margem da esquerda").toBeCloseTo(MARGEM_PX, 0);
  expect(width - (caixa.x + caixa.width), "a margem da direita").toBeCloseTo(MARGEM_PX, 0);
  const acoes = await caixaDe(cartao.acoes);
  expect(acoes.width).toBeCloseTo(BOTAO_DO_DEDO_PX, 0);
  expect(acoes.height).toBeCloseTo(BOTAO_DO_DEDO_PX, 0);
  await semRolagemHorizontal(page);
  await semRolagemHorizontalNoPainel(page);

  // Com o histórico e as encerradas abertos, continua cabendo.
  await cartao.botaoHistorico.tap();
  await expect(cartao.historico).toBeVisible();
  await pagina.botaoEncerradas.tap();
  await expect(pagina.encerradas).toBeVisible();
  await semRolagemHorizontal(page);
  await semRolagemHorizontalNoPainel(page);
});

test("no celular, o formulário da meta e as confirmações abrem numa folha pela base", async ({
  page,
}) => {
  const pagina = await abrirMetas(page);
  const { dialogo } = pagina;

  await pagina.novaMeta.tap();
  await expect(dialogo.titulo).toHaveText("Nova meta");
  await conferirFolhaNaBase(page, dialogo.dialogo);
  await semRolagemHorizontal(page);
  await dialogo.categoria.escolher("Saúde › Alimentação");
  await dialogo.medida("Vezes").tap();
  await dialogo.valor.fill("2");
  await dialogo.periodo("Período fixo").tap();
  await expect(dialogo.de).toBeVisible();
  await semRolagemHorizontal(page);
  await dialogo.periodo("Toda semana").tap();
  await dialogo.salvar.tap();
  await dialogo.esperarFechar();
  const nova = pagina.cartao("Saúde › Alimentação · 2 vezes por semana");
  await expect(nova.progresso).toHaveText("0 de 2 vezes");

  await nova.acoes.tap();
  await nova.itemDoMenu("Editar").tap();
  await expect(dialogo.titulo).toHaveText("Editar meta");
  await conferirFolhaNaBase(page, dialogo.dialogo);
  await dialogo.cancelar.tap();
  await dialogo.esperarFechar();

  await pagina.cartao(ATIVIDADE_FISICA).acoes.tap();
  await pagina.cartao(ATIVIDADE_FISICA).itemDoMenu("Encerrar").tap();
  await expect(dialogo.titulo).toHaveText("Encerrar a meta?");
  await conferirFolhaNaBase(page, dialogo.dialogo);
  await dialogo.cancelar.tap();
  await dialogo.esperarFechar();

  await nova.acoes.tap();
  await nova.itemDoMenu("Excluir").tap();
  await expect(dialogo.titulo).toHaveText("Excluir a meta?");
  await conferirFolhaNaBase(page, dialogo.dialogo);
  await dialogo.excluir.tap();
  await dialogo.esperarFechar();
  await expect(nova.raiz).toHaveCount(0);
});
