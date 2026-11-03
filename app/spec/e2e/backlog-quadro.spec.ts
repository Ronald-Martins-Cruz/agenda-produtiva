import { expect, test, type Page } from "@playwright/test";

import { PaginaBacklog, USUARIO_BACKLOG } from "./suporte/Backlog";
import { CELULAR, semRolagemHorizontal } from "./suporte/celular";
import { restaurarMassa } from "./suporte/massa";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa do usuário do backlog (api/sql/teste/070-backlog.sql). "Hoje" é
// terça, 06/10/2026, em São Paulo. Cinco listas ativas, na ordem da árvore
// (pt-BR): Carreira (azul), Casa (laranja, vazia), FAR (rosa), Lazer (roxo) e
// Saúde (verde). Antigos está arquivada e fica fora do quadro, com o item
// dela. Os cenários da criação gravam itens: cada cenário começa da massa, e
// o arquivo a devolve no fim.
const LISTAS = ["Carreira", "Casa", "FAR", "Lazer", "Saúde"];

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrirBacklog(page: Page): Promise<PaginaBacklog> {
  await entrar(page, "/backlog", USUARIO_BACKLOG);
  const pagina = new PaginaBacklog(page);
  await expect(pagina.casca.cabecalho.titulo).toHaveText("Backlog");
  await expect(pagina.colunas).toHaveCount(LISTAS.length);
  return pagina;
}

test.describe("a tela na casca", () => {
  test("o link Backlog fica na gaveta entre Agenda e Análise e abre /backlog, com só o título no cabeçalho", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/6", USUARIO_BACKLOG);
    const { cabecalho, gaveta } = casca;

    expect(await gaveta.nomesDosLinks()).toEqual([
      "Agenda",
      "Backlog",
      "Metas",
      "Análise",
      "Categorias",
    ]);

    await gaveta.link("Backlog").click();
    await casca.esperarCaminho("/backlog");
    await expect(cabecalho.titulo).toHaveText("Backlog");
    await expect(gaveta.linkAtual).toHaveCount(1);
    await expect(gaveta.link("Backlog")).toHaveAttribute("aria-current", "page");

    await expect(cabecalho.menuPrincipal).toBeVisible();
    await expect(cabecalho.banner.getByText("Agenda", { exact: true })).toBeVisible();
    await expect(cabecalho.avatar).toBeVisible();
    await expect(cabecalho.hoje).toHaveCount(0);
    await expect(cabecalho.anterior).toHaveCount(0);
    await expect(cabecalho.proximo).toHaveCount(0);
    await expect(cabecalho.seletorVisao).toHaveCount(0);
    await expect(new Produtividade(page).indicador).toHaveCount(0);
    await expect(new Produtividade(page).painel).toHaveCount(0);
  });

  test("do Backlog, Análise e Agenda seguem a última agenda aberta na aba", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/11/20", USUARIO_BACKLOG);
    const { cabecalho, gaveta } = casca;

    await gaveta.link("Backlog").click();
    await casca.esperarCaminho("/backlog");
    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/11/20");

    await gaveta.link("Backlog").click();
    await casca.esperarCaminho("/backlog");
    await gaveta.link("Agenda").click();
    await casca.esperarCaminho("/dia/2026/11/20");
    await expect(cabecalho.titulo).toHaveText("20 de novembro de 2026");
  });
});

test.describe("as listas", () => {
  test("uma lista por categoria ativa, na ordem da árvore, com a cor, quantos itens ela tem e a soma dos pesos", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);

    expect(await pagina.nomesDasColunas()).toEqual(LISTAS);
    await expect(pagina.coluna("Antigos").regiao).toHaveCount(0);

    for (const [nome, cor, resumo] of [
      ["Carreira", "azul", "2 itens · 11 pts"],
      ["Casa", "laranja", "0 itens · 0 pts"],
      ["FAR", "rosa", "1 item · 1 pt"],
      ["Lazer", "roxo", "3 itens · 11 pts"],
      ["Saúde", "verde", "3 itens · 16 pts"],
    ] as const) {
      const coluna = pagina.coluna(nome);
      await expect(coluna.titulo).toHaveText(nome);
      await expect(coluna.resumo).toHaveText(resumo);
      expect(await coluna.corDaAmostra()).toBe(await pagina.corDoToken(cor));
    }
  });

  test("os cartões vêm na ordem da lista, com o título, a subcategoria como etiqueta, o peso, a data da entrada e há quanto tempo o item espera", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const saude = pagina.coluna("Saúde");

    expect(await saude.titulos()).toEqual([
      "Marcar o dentista",
      "Trocar o travesseiro",
      "Montar a dieta da semana",
    ]);

    // [lista, título, etiqueta (ou null), peso, entrada, espera]
    for (const [lista, titulo, etiqueta, peso, entrada, espera] of [
      ["Saúde", "Marcar o dentista", null, "8 pts", "24/09/2026", "há 12 dias"],
      // Entrou às 23:00 de 05/10 em São Paulo (já 06/10 em UTC): conta o dia local.
      ["Saúde", "Trocar o travesseiro", "Sono", "3 pts", "05/10/2026", "há 1 dia"],
      ["Saúde", "Montar a dieta da semana", "Alimentação", "5 pts", "06/10/2026", "hoje"],
      ["Carreira", "Estudar direito administrativo", "Concursos", "7 pts", "06/07/2026", "há 3 meses"],
      ["Carreira", "Atualizar o currículo", null, "4 pts", "01/08/2024", "há 2 anos"],
      ["FAR", "Puxar assunto no café", "Habilidades sociais", "1 pt", "06/10/2025", "há 1 ano"],
      ["Lazer", "Ver a série nova", null, "2 pts", "07/09/2026", "há 29 dias"],
      ["Lazer", "Visitar o museu", null, "3 pts", "06/09/2026", "há 1 mês"],
      ["Lazer", "Aprender violão", null, "6 pts", "07/10/2025", "há 12 meses"],
    ] as const) {
      const cartao = pagina.coluna(lista).cartao(titulo);
      await expect(cartao.titulo).toHaveText(titulo);
      await expect(cartao.peso).toHaveText(peso);
      await expect(cartao.entrada).toHaveText(entrada);
      await expect(cartao.espera).toHaveText(espera);
      if (etiqueta === null) {
        await expect(cartao.etiqueta).toHaveCount(0);
      } else {
        await expect(cartao.etiqueta).toHaveText(etiqueta);
      }
      expect(await cartao.riscado()).toBe(false);
    }

    await expect(pagina.coluna("Casa").itens.getByRole("listitem")).toHaveCount(0);
  });
});

test.describe("criar pelo fim da lista", () => {
  test("Enter cria o item no fim da lista, com peso 5, e o resumo da lista sobe; recarregar mantém o item", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const casa = pagina.coluna("Casa");

    await casa.criarComEnter("Consertar a torneira");
    const novo = casa.cartao("Consertar a torneira");
    await expect(novo.raiz).toBeVisible();
    await expect(novo.peso).toHaveText("5 pts");
    await expect(novo.etiqueta).toHaveCount(0);
    await expect(novo.espera).toHaveText("hoje");
    await expect(casa.resumo).toHaveText("1 item · 5 pts");
    // O campo continua aberto e vazio, para o próximo.
    await expect(casa.campoTitulo).toHaveValue("");

    await casa.campoTitulo.fill("Pintar o portão");
    await casa.campoTitulo.press("Enter");
    await expect(casa.cartao("Pintar o portão").raiz).toBeVisible();
    expect(await casa.titulos()).toEqual(["Consertar a torneira", "Pintar o portão"]);
    await expect(casa.resumo).toHaveText("2 itens · 10 pts");

    await page.reload();
    await expect(pagina.colunas).toHaveCount(LISTAS.length);
    expect(await casa.titulos()).toEqual(["Consertar a torneira", "Pintar o portão"]);
    await expect(casa.resumo).toHaveText("2 itens · 10 pts");
    await expect(casa.campoTitulo).toHaveCount(0);
  });

  test("o botão Adicionar cria o item depois dos que a lista já tem, na categoria dela", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const saude = pagina.coluna("Saúde");

    await saude.abrirCampo();
    await saude.campoTitulo.fill("Comprar protetor solar");
    await saude.adicionar.click();

    await expect(saude.cartao("Comprar protetor solar").raiz).toBeVisible();
    expect(await saude.titulos()).toEqual([
      "Marcar o dentista",
      "Trocar o travesseiro",
      "Montar a dieta da semana",
      "Comprar protetor solar",
    ]);
    await expect(saude.cartao("Comprar protetor solar").etiqueta).toHaveCount(0);
    await expect(saude.resumo).toHaveText("4 itens · 21 pts");
    // As outras listas não mudam.
    await expect(pagina.coluna("Casa").resumo).toHaveText("0 itens · 0 pts");
  });
});

test.describe("recolher o campo sem criar", () => {
  test("Esc e o clique fora recolhem o campo sem criar, e o título vazio não cria", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");

    await lazer.abrirCampo();
    await expect(lazer.adicionarUmItem).toHaveCount(0);
    await expect(lazer.adicionar).toBeDisabled();
    await lazer.campoTitulo.fill("   ");
    await expect(lazer.adicionar).toBeDisabled();
    await lazer.campoTitulo.press("Enter");
    await lazer.campoTitulo.fill("Ir ao cinema");
    await expect(lazer.adicionar).toBeEnabled();
    await lazer.campoTitulo.press("Escape");
    await expect(lazer.campoTitulo).toHaveCount(0);
    await expect(lazer.adicionarUmItem).toBeVisible();

    await lazer.abrirCampo();
    await expect(lazer.campoTitulo).toHaveValue("");
    await lazer.campoTitulo.fill("Ir ao teatro");
    await pagina.casca.cabecalho.titulo.click();
    await expect(lazer.campoTitulo).toHaveCount(0);

    await expect(lazer.resumo).toHaveText("3 itens · 11 pts");
    expect(await lazer.titulos()).toEqual([
      "Ver a série nova",
      "Visitar o museu",
      "Aprender violão",
    ]);
  });

  test("se a API recusa, o campo continua aberto com o título e avisa", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const casa = pagina.coluna("Casa");
    await page.route("**/backlog/itens", (rota) =>
      rota.fulfill({ status: 500, body: "{}" }),
    );

    await casa.criarComEnter("Trocar a lâmpada");

    await expect(casa.erro).toHaveText("Não foi possível criar o item.");
    await expect(casa.campoTitulo).toHaveValue("Trocar a lâmpada");
    await expect(casa.itens.getByRole("listitem")).toHaveCount(0);
    await expect(casa.resumo).toHaveText("0 itens · 0 pts");
  });
});

test.describe("a carga do quadro", () => {
  test("se o quadro não recarrega depois de criar, o aviso aparece acima das listas, que ficam como estavam, e some quando a carga seguinte dá certo", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const casa = pagina.coluna("Casa");
    await expect(pagina.erroDaCarga).toHaveCount(0);

    await pagina.falharACarga();
    await casa.criarComEnter("Consertar a torneira");

    await expect(pagina.erroDaCarga).toHaveText(
      "Não foi possível carregar o backlog.",
    );
    // As listas continuam com o último estado carregado, sem o item novo.
    await expect(pagina.colunas).toHaveCount(LISTAS.length);
    await expect(casa.resumo).toHaveText("0 itens · 0 pts");
    expect(await pagina.coluna("Saúde").titulos()).toEqual([
      "Marcar o dentista",
      "Trocar o travesseiro",
      "Montar a dieta da semana",
    ]);
    const aviso = await pagina.erroDaCarga.boundingBox();
    const quadro = await pagina.quadro.boundingBox();
    expect(aviso?.y ?? Infinity).toBeLessThan(quadro?.y ?? -Infinity);

    await pagina.voltarACarregar();
    await casa.campoTitulo.fill("Pintar o portão");
    await casa.campoTitulo.press("Enter");

    await expect(casa.cartao("Pintar o portão").raiz).toBeVisible();
    await expect(pagina.erroDaCarga).toHaveCount(0);
    expect(await casa.titulos()).toEqual(["Consertar a torneira", "Pintar o portão"]);
    await expect(casa.resumo).toHaveText("2 itens · 10 pts");
  });
});

test.describe("concluídos e descartados", () => {
  test("começam recolhidos no fim de cada lista, com quantos são, e abrem e fecham com os cartões esmaecidos e riscados", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const saude = pagina.coluna("Saúde");

    await expect(saude.concluidos).toHaveText("Concluídos (2)");
    await expect(saude.descartados).toHaveText("Descartados (1)");
    await expect(saude.concluidos).toHaveAttribute("aria-expanded", "false");
    await expect(saude.listaConcluidos).toBeHidden();
    await expect(saude.listaDescartados).toBeHidden();
    // Os do quadro não incluem os que saíram dele.
    expect(await saude.titulos()).not.toContain("Fazer o checkup");

    await saude.concluidos.click();
    await expect(saude.concluidos).toHaveAttribute("aria-expanded", "true");
    await expect(saude.listaConcluidos).toBeVisible();
    // O mais recente primeiro (a ordem da API).
    expect(await saude.titulos(saude.listaConcluidos)).toEqual([
      "Fazer o checkup",
      "Comprar o tênis de corrida",
    ]);
    // Esmaecido: o título na cor do texto secundário, e não na do cartão do quadro.
    const corNoQuadro = await saude.cartao("Marcar o dentista").corDoTitulo();
    const tenis = saude.cartao("Comprar o tênis de corrida", saude.listaConcluidos);
    await expect(tenis.etiqueta).toHaveText("Atividade física");
    await expect(tenis.peso).toHaveText("2 pts");
    await expect(tenis.espera).toHaveCount(0);
    expect(await tenis.riscado()).toBe(true);
    expect(await tenis.corDoTitulo()).not.toBe(corNoQuadro);
    await expect(saude.listaDescartados).toBeHidden();

    await saude.descartados.click();
    await expect(saude.listaDescartados).toBeVisible();
    expect(await saude.titulos(saude.listaDescartados)).toEqual(["Nadar às 6h"]);
    const natacao = saude.cartao("Nadar às 6h", saude.listaDescartados);
    expect(await natacao.riscado()).toBe(true);
    expect(await natacao.corDoTitulo()).not.toBe(corNoQuadro);

    await saude.concluidos.click();
    await expect(saude.concluidos).toHaveAttribute("aria-expanded", "false");
    await expect(saude.listaConcluidos).toBeHidden();
    await expect(saude.listaDescartados).toBeVisible();

    // Sem nenhum, a seção fica, desabilitada.
    const carreira = pagina.coluna("Carreira");
    await expect(carreira.concluidos).toHaveText("Concluídos (0)");
    await expect(carreira.concluidos).toBeDisabled();
    await expect(carreira.descartados).toHaveText("Descartados (0)");
    await expect(carreira.descartados).toBeDisabled();
  });
});

test.describe("a rolagem", () => {
  test("quando as listas não cabem, o quadro rola na horizontal, e a página não", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);

    const { conteudo, visivel } = await pagina.larguraDoQuadro();
    expect(conteudo).toBeGreaterThan(visivel);
    await semRolagemHorizontal(page);

    await pagina.rolarQuadroParaOLado(400);
    await expect.poll(() => pagina.rolagemDoQuadro()).toBeGreaterThan(0);
    await semRolagemHorizontal(page);
  });

  test.describe("abaixo de 1024 px", () => {
    test.use({ viewport: CELULAR.viewport });

    test("a página continua sem rolagem horizontal, e o quadro rola por dentro", async ({
      page,
    }) => {
      const pagina = await abrirBacklog(page);

      const { conteudo, visivel } = await pagina.larguraDoQuadro();
      expect(conteudo).toBeGreaterThan(visivel);
      await semRolagemHorizontal(page);
    });
  });
});
