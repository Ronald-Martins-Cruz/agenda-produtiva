import { expect, test, type Page } from "@playwright/test";

import type { Casca } from "./suporte/Casca";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { segurarResposta } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar, USUARIO_ATIVO } from "./suporte/sessao";

// Ninguém da massa tem preferência gravada (api/sql/teste): a raiz abre a
// semana de hoje (terça, 06/10/2026, o relógio fixo). Os cenários gravam a
// preferência do usuário ativo: cada um começa da massa, e o arquivo a
// devolve no fim, para os outros specs abrirem a raiz na semana.
const SEMANA_DE_HOJE = "/semana/2026/10/6";
const DIA_DE_HOJE = "/dia/2026/10/6";
const DIA_08 = "/dia/2026/10/8";
// A tarefa avulsa "D", do usuário ativo, na terça 06/10 às 14:00.
const EDITAR_D = "/tarefas/4/editar";

// Outro usuário da massa com senha (api/sql/teste/050-analise.sql).
const USUARIO_ANALISE = {
  email: "usuario.analise@example.com",
  senha: "senha-correta",
} as const;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Entra (num dia que não é o de hoje na semana) e grava a visão inicial pela tela. */
async function entrarEGravar(page: Page, visao: "Dia"): Promise<Casca> {
  const casca = await entrar(page, DIA_08);
  const dialogo = await casca.cabecalho.abrirPreferencias();
  await dialogo.salvarVisao(visao);
  return casca;
}

test("sem preferência gravada, a raiz abre a semana de hoje, e o diálogo mostra Semana", async ({
  page,
}) => {
  const casca = await entrar(page, "/");

  await casca.esperarCaminho(SEMANA_DE_HOJE);
  const dialogo = await casca.cabecalho.abrirPreferencias();
  await expect(dialogo.titulo).toBeVisible();
  await expect(dialogo.visaoInicial).toBeVisible();
  await expect(dialogo.opcao("Semana")).toBeChecked();
  await expect(dialogo.opcao("Dia")).not.toBeChecked();
});

test("o diálogo oferece só Dia e Semana", async ({ page }) => {
  const casca = await entrar(page, DIA_08);

  const dialogo = await casca.cabecalho.abrirPreferencias();

  await expect(dialogo.opcoes).toHaveCount(2);
  await expect(dialogo.opcoes.nth(0)).toHaveAccessibleName("Dia");
  await expect(dialogo.opcoes.nth(1)).toHaveAccessibleName("Semana");
});

test("escolher Dia e salvar não muda a tela aberta; a raiz passa a abrir o dia de hoje", async ({
  page,
}) => {
  const casca = await entrar(page, "/semana/2026/10/20");
  const dialogo = await casca.cabecalho.abrirPreferencias();

  await dialogo.salvarVisao("Dia");

  await casca.esperarCaminho("/semana/2026/10/20");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  await casca.abrir("/");
  await casca.esperarCaminho(DIA_DE_HOJE);
  await expect(casca.cabecalho.titulo).toHaveText("6 de outubro de 2026");
  // O endereço do Mês, que saiu, com uma data que não vale, também passa
  // pela raiz (navegacao.spec.ts): abre a visão escolhida.
  await casca.abrir("/mes/2026/13/1");
  await casca.esperarCaminho(DIA_DE_HOJE);
});

test("salvar vale já nesta sessão: a Agenda da gaveta, sem agenda aberta na aba, abre o dia", async ({
  page,
}) => {
  const casca = await entrar(page, "/categorias");
  const dialogo = await casca.cabecalho.abrirPreferencias();

  await dialogo.salvarVisao("Dia");
  await casca.esperarCaminho("/categorias");
  await casca.gaveta.link("Agenda").click();

  await casca.esperarCaminho(DIA_DE_HOJE);
});

test("Cancelar não grava; voltar para Semana grava", async ({ page }) => {
  const casca = await entrarEGravar(page, "Dia");

  let dialogo = await casca.cabecalho.abrirPreferencias();
  await expect(dialogo.opcao("Dia")).toBeChecked();
  await dialogo.escolher("Semana");
  await dialogo.cancelar.click();
  await dialogo.esperarFechar();
  await casca.abrir("/");
  await casca.esperarCaminho(DIA_DE_HOJE);

  dialogo = await casca.cabecalho.abrirPreferencias();
  await expect(dialogo.opcao("Dia")).toBeChecked();
  await dialogo.salvarVisao("Semana");
  await casca.abrir("/");
  await casca.esperarCaminho(SEMANA_DE_HOJE);
});

test("a escolha sobrevive a sair e entrar", async ({ page }) => {
  const casca = await entrarEGravar(page, "Dia");

  await casca.cabecalho.sair();
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await entrar(page, "/semana/2026/10/20");

  const dialogo = await casca.cabecalho.abrirPreferencias();
  await expect(dialogo.opcao("Dia")).toBeChecked();
  await dialogo.cancelar.click();
  await casca.abrir("/");
  await casca.esperarCaminho(DIA_DE_HOJE);
});

test("a volta do login sem tela guardada abre a visão escolhida", async ({ page }) => {
  const casca = await entrarEGravar(page, "Dia");
  await casca.cabecalho.sair();

  const login = new PaginaLogin(page);
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await login.entrar(USUARIO_ATIVO.email, USUARIO_ATIVO.senha);

  await casca.esperarCaminho(DIA_DE_HOJE);
  await expect(casca.cabecalho.titulo).toHaveText("6 de outubro de 2026");
});

test("a escolha é de quem salvou: outro usuário que entra depois abre na semana", async ({
  page,
}) => {
  const casca = await entrarEGravar(page, "Dia");
  await casca.cabecalho.sair();

  await new PaginaLogin(page).entrar(USUARIO_ANALISE.email, USUARIO_ANALISE.senha);

  await casca.esperarCaminho(SEMANA_DE_HOJE);
  const dialogo = await casca.cabecalho.abrirPreferencias();
  await expect(dialogo.opcao("Semana")).toBeChecked();
});

test("a falha ao salvar mostra o erro no diálogo, que continua aberto, e nada é gravado", async ({
  page,
}) => {
  const casca = await entrar(page, DIA_08);
  await page.route("**/preferencias", async (rota) => {
    if (rota.request().method() === "PATCH") {
      await rota.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ codigo: "ErroInesperado", errors: ["Erro inesperado"] }),
      });
      return;
    }
    await rota.continue();
  });
  const dialogo = await casca.cabecalho.abrirPreferencias();

  await dialogo.escolher("Dia");
  await dialogo.salvar.click();

  await expect(dialogo.erro).toHaveText("Não foi possível salvar as preferências.");
  await expect(dialogo.dialogo).toBeVisible();
  await expect(dialogo.opcao("Dia")).toBeChecked();
  await dialogo.cancelar.click();
  await dialogo.esperarFechar();
  await casca.esperarCaminho(DIA_08);
  await casca.abrir("/");
  await casca.esperarCaminho(SEMANA_DE_HOJE);
});

test("a raiz espera as preferências: abre direto no dia, sem passar pela semana", async ({
  page,
}) => {
  const casca = await entrarEGravar(page, "Dia");
  const caminhos: string[] = [];
  page.on("framenavigated", (quadro) => {
    if (quadro === page.mainFrame()) {
      caminhos.push(new URL(quadro.url()).pathname);
    }
  });
  const segura = await segurarResposta(page, "**/preferencias", "GET");

  await page.goto("/");
  await segura.pedido;
  await expect(page).toHaveURL((url) => url.pathname === "/");
  segura.liberar();

  await casca.esperarCaminho(DIA_DE_HOJE);
  expect(caminhos).not.toContain(SEMANA_DE_HOJE);
});

test("se as preferências não carregam, a raiz abre a semana de hoje", async ({ page }) => {
  const casca = await entrarEGravar(page, "Dia");
  await page.route("**/preferencias", async (rota) => {
    if (rota.request().method() === "GET") {
      await rota.abort();
      return;
    }
    await rota.continue();
  });

  await casca.abrir("/");

  await casca.esperarCaminho(SEMANA_DE_HOJE);
});

test("a página de edição aberta pelo endereço volta, sem origem, à visão escolhida", async ({
  page,
}) => {
  const casca = await entrarEGravar(page, "Dia");
  const edicao = new PaginaEdicao(page);

  await page.goto(EDITAR_D);
  await edicao.esperar();
  await expect(edicao.titulo).toHaveValue("D");
  await edicao.fechar.click();
  await casca.esperarCaminho(DIA_DE_HOJE);

  await page.goto(EDITAR_D);
  await edicao.esperar();
  await expect(edicao.titulo).toHaveValue("D");
  await edicao.titulo.fill("D revisada");
  await edicao.salvar.click();
  await casca.esperarCaminho(DIA_DE_HOJE);
});
