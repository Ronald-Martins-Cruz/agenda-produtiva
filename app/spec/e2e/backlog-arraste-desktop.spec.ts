import { expect, test, type Page } from "@playwright/test";

import { arrastar, pressionarEAndar } from "./suporte/arrastar";
import {
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
} from "./suporte/Backlog";
import { restaurarMassa } from "./suporte/massa";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa do usuário do backlog (api/sql/teste/070-backlog.sql), na janela
// de 1440 px, com a gaveta aberta: Carreira, Casa, FAR e Lazer cabem à vista
// (Saúde fica quase toda fora, à direita).
// - Carreira: "Estudar direito administrativo" (Concursos, 7) e "Atualizar o
//   currículo" (4), 2 itens · 11 pts;
// - Casa: vazia, 0 itens · 0 pts;
// - Lazer: "Ver a série nova" (2), "Visitar o museu" (3) e "Aprender violão"
//   (6), 3 itens · 11 pts.
// Arrastar grava a ordem: cada cenário começa da massa, e o arquivo a devolve
// no fim.
const LAZER = ["Ver a série nova", "Visitar o museu", "Aprender violão"];
const CARREIRA = ["Estudar direito administrativo", "Atualizar o currículo"];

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
  await expect(pagina.colunas).toHaveCount(5);
  return pagina;
}

/** Recarrega a página e espera o quadro voltar, com o que a API guardou. */
async function recarregar(page: Page): Promise<PaginaBacklog> {
  await page.reload();
  const pagina = new PaginaBacklog(page);
  await expect(pagina.colunas).toHaveCount(5);
  return pagina;
}

test.describe("na mesma lista", () => {
  test("o primeiro cartão arrastado para a terceira posição fica lá, também depois de recarregar", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const gravou = pagina.proximaReordenacao();

    await arrastar(page, lazer.cartao("Ver a série nova").raiz, lazer.adicionarUmItem);

    const nova = ["Visitar o museu", "Aprender violão", "Ver a série nova"];
    await expect.poll(() => lazer.titulos()).toEqual(nova);
    await expect(lazer.resumo).toHaveText("3 itens · 11 pts");
    expect((await gravou).ok()).toBe(true);

    const depois = (await recarregar(page)).coluna("Lazer");
    await expect.poll(() => depois.titulos()).toEqual(nova);
  });

  test("o último cartão solto no topo do primeiro passa a ser o primeiro", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const gravou = pagina.proximaReordenacao();

    await arrastar(
      page,
      lazer.cartao("Aprender violão").raiz,
      lazer.cartao("Ver a série nova").topo(),
    );

    const nova = ["Aprender violão", "Ver a série nova", "Visitar o museu"];
    await expect.poll(() => lazer.titulos()).toEqual(nova);
    await gravou;

    const depois = (await recarregar(page)).coluna("Lazer");
    await expect.poll(() => depois.titulos()).toEqual(nova);
  });

  test("uma carga que chega no meio do arraste vale na soltura: o cartão vai para depois do item que ela trouxe", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    // Criar recarrega o quadro; a carga fica presa até o arraste começar.
    const carga = await pagina.segurarACarga();
    await lazer.criarComEnter("Ler um livro");
    await carga.pedido;
    await expect(lazer.cartao("Ler um livro").raiz).toHaveCount(0);
    const fim = await pagina.abaixoDa(lazer);
    const gravou = pagina.proximaReordenacao();

    await arrastar(page, lazer.cartao("Ver a série nova").raiz, fim, {
      antesDeSoltar: async () => {
        await expect(pagina.fantasma).toBeVisible();
        carga.liberar();
        await expect(lazer.cartao("Ler um livro").raiz).toHaveCount(1);
      },
    });

    const nova = ["Visitar o museu", "Aprender violão", "Ler um livro", "Ver a série nova"];
    await expect.poll(() => lazer.titulos()).toEqual(nova);
    await gravou;

    const depois = (await recarregar(page)).coluna("Lazer");
    await expect.poll(() => depois.titulos()).toEqual(nova);
  });
});

test.describe("para outra lista", () => {
  test("o cartão vai para a categoria da lista, sem a subcategoria, e os dois topos se refazem na hora", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const lazer = pagina.coluna("Lazer");
    const estudar = "Estudar direito administrativo";
    await expect(carreira.cartao(estudar).etiqueta).toHaveText("Concursos");
    const { pedido, liberar } = await pagina.segurarReordenacao();

    await arrastar(page, carreira.cartao(estudar).raiz, lazer.cartao("Visitar o museu").topo());
    await pedido;

    // Antes de a API responder.
    const nova = ["Ver a série nova", estudar, "Visitar o museu", "Aprender violão"];
    await expect.poll(() => lazer.titulos()).toEqual(nova);
    await expect(lazer.cartao(estudar).etiqueta).toHaveCount(0);
    expect(await carreira.titulos()).toEqual(["Atualizar o currículo"]);
    await expect(carreira.resumo).toHaveText("1 item · 4 pts");
    await expect(lazer.resumo).toHaveText("4 itens · 18 pts");

    // Enquanto a API não responde, outro arraste não começa.
    await arrastar(page, lazer.cartao("Aprender violão").raiz, carreira.adicionarUmItem, {
      antesDeSoltar: async () => {
        await expect(pagina.fantasma).toHaveCount(0);
      },
    });

    liberar();
    expect((await (await pedido).response())?.ok()).toBe(true);

    const depois = await recarregar(page);
    const lazerDepois = depois.coluna("Lazer");
    await expect.poll(() => lazerDepois.titulos()).toEqual(nova);
    await expect(lazerDepois.cartao(estudar).etiqueta).toHaveCount(0);
    await expect(lazerDepois.resumo).toHaveText("4 itens · 18 pts");
    await expect(depois.coluna("Carreira").resumo).toHaveText("1 item · 4 pts");
  });

  test("o cartão solto numa lista vazia fica sozinho nela", async ({ page }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const casa = pagina.coluna("Casa");
    await expect(casa.resumo).toHaveText("0 itens · 0 pts");
    const gravou = pagina.proximaReordenacao();

    await arrastar(page, carreira.cartao("Atualizar o currículo").raiz, casa.adicionarUmItem);

    await expect.poll(() => casa.titulos()).toEqual(["Atualizar o currículo"]);
    await expect(casa.resumo).toHaveText("1 item · 4 pts");
    await expect(carreira.resumo).toHaveText("1 item · 7 pts");
    await gravou;

    const depois = await recarregar(page);
    await expect.poll(() => depois.coluna("Casa").titulos()).toEqual(["Atualizar o currículo"]);
    await expect(depois.coluna("Carreira").resumo).toHaveText("1 item · 7 pts");
  });
});

test("durante o arraste, o fantasma segue o ponteiro, o original esmaece e uma linha marca onde o cartão vai entrar", async ({
  page,
}) => {
  const pagina = await abrirBacklog(page);
  const lazer = pagina.coluna("Lazer");
  const carreira = pagina.coluna("Carreira");
  const serie = lazer.cartao("Ver a série nova");
  const estudar = carreira.cartao("Estudar direito administrativo");
  const curriculo = carreira.cartao("Atualizar o currículo");

  await arrastar(page, serie.raiz, curriculo.topo(), {
    antesDeSoltar: async () => {
      await expect(pagina.fantasma).toHaveAccessibleName("Movendo: Ver a série nova");
      const caixaDoCurriculo = await curriculo.raiz.boundingBox();
      const fantasma = await pagina.fantasma.boundingBox();
      if (caixaDoCurriculo === null || fantasma === null) {
        throw new Error("sem caixa para o fantasma ou o cartão de destino");
      }
      // O ponteiro está a (20, 4) do canto do cartão de destino, e o fantasma, debaixo dele.
      const ponteiro = { x: caixaDoCurriculo.x + 20, y: caixaDoCurriculo.y + 4 };
      expect(fantasma.x).toBeLessThanOrEqual(ponteiro.x);
      expect(fantasma.x + fantasma.width).toBeGreaterThanOrEqual(ponteiro.x);
      expect(fantasma.y).toBeLessThanOrEqual(ponteiro.y);
      expect(fantasma.y + fantasma.height).toBeGreaterThanOrEqual(ponteiro.y);

      expect(await serie.opacidade()).toBeLessThan(1);
      expect(await curriculo.cursor()).toBe("grabbing");

      await expect(pagina.pontosDeQueda).toHaveCount(1);
      await expect(carreira.pontoDeQueda).toBeVisible();
      const linha = await carreira.pontoDeQueda.boundingBox();
      const deCima = await estudar.raiz.boundingBox();
      if (linha === null || deCima === null) {
        throw new Error("sem caixa para a linha ou o cartão de cima");
      }
      expect(linha.y).toBeGreaterThanOrEqual(deCima.y + deCima.height);
      expect(linha.y + linha.height).toBeLessThanOrEqual(caixaDoCurriculo.y);
    },
  });

  await expect
    .poll(() => carreira.titulos())
    .toEqual(["Estudar direito administrativo", "Ver a série nova", "Atualizar o currículo"]);
  await expect(pagina.fantasma).toHaveCount(0);
  await expect(pagina.pontosDeQueda).toHaveCount(0);
  expect(await carreira.cartao("Ver a série nova").opacidade()).toBe(1);
});

test.describe("cancelar o arraste", () => {
  const cancelamentos = [
    {
      caso: "Esc",
      cancelar: async (page: Page) => {
        await page.keyboard.press("Escape");
      },
    },
    {
      caso: "um pointercancel",
      cancelar: async (page: Page) => {
        await page.evaluate(() => {
          window.dispatchEvent(new PointerEvent("pointercancel"));
        });
      },
    },
  ] as const;

  for (const { caso, cancelar } of cancelamentos) {
    test(`${caso} durante o arraste devolve o cartão ao lugar, sem chamar a API`, async ({
      page,
    }) => {
      const pagina = await abrirBacklog(page);
      const lazer = pagina.coluna("Lazer");
      const carreira = pagina.coluna("Carreira");
      const pedidos = pagina.pedidosDeReordenar();

      await arrastar(
        page,
        lazer.cartao("Ver a série nova").raiz,
        carreira.cartao("Atualizar o currículo").topo(),
        {
          antesDeSoltar: async () => {
            await expect(pagina.fantasma).toBeVisible();
            await cancelar(page);
            await expect(pagina.fantasma).toHaveCount(0);
            await expect(pagina.pontosDeQueda).toHaveCount(0);
          },
        },
      );

      expect(await lazer.titulos()).toEqual(LAZER);
      expect(await carreira.titulos()).toEqual(CARREIRA);
      await expect(lazer.resumo).toHaveText("3 itens · 11 pts");
      await expect(carreira.resumo).toHaveText("2 itens · 11 pts");
      expect(await lazer.cartao("Ver a série nova").opacidade()).toBe(1);
      expect(pedidos).toEqual([]);
    });
  }

  test("soltar fora do quadro devolve o cartão ao lugar, sem chamar a API", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const pedidos = pagina.pedidosDeReordenar();

    await arrastar(page, lazer.cartao("Ver a série nova").raiz, pagina.casca.cabecalho.titulo, {
      antesDeSoltar: async () => {
        await expect(pagina.fantasma).toBeVisible();
        await expect(pagina.pontosDeQueda).toHaveCount(0);
      },
    });

    await expect(pagina.fantasma).toHaveCount(0);
    expect(await lazer.titulos()).toEqual(LAZER);
    expect(await lazer.cartao("Ver a série nova").opacidade()).toBe(1);
    expect(pedidos).toEqual([]);
  });
});

test.describe("o clique no cartão", () => {
  test("sem passar do limiar, o clique chega ao cartão, e nada se arrasta nem vai para a API", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const serie = lazer.cartao("Ver a série nova");
    const pedidos = pagina.pedidosDeReordenar();
    await serie.contarCliques();

    await pressionarEAndar(page, serie.raiz, 4);
    // O clique abre os detalhes do item (fase 49), modais: fechados, o
    // cartão volta à vista.
    const detalhes = new DialogoItemBacklog(page);
    await expect(detalhes.dialogo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);

    expect(await serie.cliques()).toBe(1);
    await expect(pagina.fantasma).toHaveCount(0);
    expect(await lazer.titulos()).toEqual(LAZER);
    expect(pedidos).toEqual([]);
  });

  test("solto no mesmo lugar, o arraste não vai para a API e engole o clique do fim; o clique seguinte chega", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const serie = lazer.cartao("Ver a série nova");
    const pedidos = pagina.pedidosDeReordenar();
    await serie.contarCliques();

    await pressionarEAndar(page, serie.raiz, 6);

    expect(await serie.cliques()).toBe(0);
    expect(await lazer.titulos()).toEqual(LAZER);
    expect(pedidos).toEqual([]);

    await serie.raiz.click();
    // O clique abre os detalhes do item (fase 49), modais: fechados, o
    // cartão volta à vista.
    const detalhes = new DialogoItemBacklog(page);
    await expect(detalhes.dialogo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);
    expect(await serie.cliques()).toBe(1);
  });
});

test("se a API recusa, o cartão volta ao lugar e o aviso aparece; o próximo arraste que dá certo o tira", async ({
  page,
}) => {
  const pagina = await abrirBacklog(page);
  const lazer = pagina.coluna("Lazer");
  const carreira = pagina.coluna("Carreira");
  await pagina.recusarReordenacao();

  await arrastar(page, lazer.cartao("Ver a série nova").raiz, carreira.adicionarUmItem);

  await expect(pagina.erroDoArraste).toBeVisible();
  await expect.poll(() => lazer.titulos()).toEqual(LAZER);
  expect(await carreira.titulos()).toEqual(CARREIRA);
  await expect(lazer.resumo).toHaveText("3 itens · 11 pts");
  await expect(carreira.resumo).toHaveText("2 itens · 11 pts");

  await pagina.voltarACarregar();
  await arrastar(page, lazer.cartao("Ver a série nova").raiz, lazer.adicionarUmItem);

  await expect
    .poll(() => lazer.titulos())
    .toEqual(["Visitar o museu", "Aprender violão", "Ver a série nova"]);
  await expect(pagina.erroDoArraste).toHaveCount(0);
});
