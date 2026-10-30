import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import {
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
  type ColunaBacklog,
} from "./suporte/Backlog";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { Dedo } from "./suporte/dedo";
import { restaurarMassa } from "./suporte/massa";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";
import {
  DoisDedos,
  segurarEArrastar,
  tocarESegurar,
  TOQUE_LONGO_MS,
} from "./suporte/toque";

// O Backlog no celular (escopo v3.1 §6, fase 51), no Pixel 7 (412 × 839): as
// listas lado a lado, cada uma com quase a largura da tela, e o quadro rola
// para o lado, parando no começo de cada lista; os detalhes abrem numa folha
// pela base; o toque longo (`TOQUE_LONGO_MS`) arrasta um cartão, e perto das
// bordas o quadro (para o lado) e a lista (para baixo) rolam sozinhos. O
// último describe é o largo, com o mouse: a rolagem das bordas do quadro vale
// também para ele.
//
// A massa do usuário do backlog (api/sql/teste/070-backlog.sql), na ordem do
// quadro: Carreira ("Estudar direito administrativo", Concursos, 7 pts;
// "Atualizar o currículo", 4 pts), Casa (vazia), FAR, Lazer e Saúde ("Marcar
// o dentista", "Trocar o travesseiro" e "Montar a dieta da semana"). Os
// cenários gravam: cada um começa da massa, e o arquivo a devolve no fim.
test.use(CELULAR);

const ESTUDAR = "Estudar direito administrativo";
const ATUALIZAR = "Atualizar o currículo";
const CARREIRA = [ESTUDAR, ATUALIZAR];
const SAUDE = ["Marcar o dentista", "Trocar o travesseiro", "Montar a dieta da semana"];
/** "Quase a largura da tela": a lista em foco tem pelo menos isto da janela. */
const QUASE_A_TELA = 0.85;
/** A largura mínima de uma lista no compacto (fase 51). */
const LARGURA_MINIMA_DA_LISTA_PX = 300;
/** O recuo do quadro (`p-4`): a lista em que a rolagem para começa a 16 px da borda dele. */
const RECUO_DO_QUADRO_PX = 16;
/** Onde o ponteiro fica, perto de uma borda: dentro da faixa `BORDA_ROLAGEM_ARRASTE_PX` (48). */
const PERTO_DA_BORDA_PX = 20;
/** Tempo de relógio com o ponteiro parado perto da borda. */
const UM_SEGUNDO_MS = 1000;
/**
 * Quanto o dedo anda antes do tempo do toque longo: mais que o
 * `LIMIAR_ARRASTE_PX` (5) e menos que a folga do toque do Chromium (uns 15 px).
 */
const DENTRO_DA_FOLGA_PX = 8;
/** Quanto o dedo anda para o lado para rolar o quadro: mais que meia lista. */
const DEDO_PARA_O_LADO_PX = 250;
/**
 * Onde o segundo dedo pousa: no pedaço da lista seguinte (Casa) à vista, a
 * esta distância da borda direita da tela.
 */
const NO_PEDACO_DA_SEGUINTE_PX = 10;
/** Quanto o segundo dedo anda, para baixo. */
const ANDAR_DO_SEGUNDO_PX = 20;
/**
 * Onde o dedo pega o cartão, a partir da borda esquerda dele: com a lista em
 * foco, o cartão começa a 24 px da borda do quadro, e o dedo fica dentro da
 * faixa da rolagem das bordas (`BORDA_ROLAGEM_ARRASTE_PX`, 48).
 */
const NA_FAIXA_DA_BORDA_PX = 6;
/** A folha pela base não passa de 90 % da altura da tela. */
const ALTURA_MAXIMA_DA_FOLHA = 0.9;
/** Uma tela baixa, em que a lista de Carreira não cabe e rola por dentro. */
const ALTURA_BAIXA_PX = 400;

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
  await expect(pagina.coluna("Carreira").cartao(ESTUDAR).raiz).toBeVisible();
  return pagina;
}

function tela(page: Page): { width: number; height: number } {
  const tamanho = page.viewportSize();
  if (tamanho === null) {
    throw new Error("a página não tem janela");
  }
  return tamanho;
}

/** Onde a lista começa, contado da borda esquerda do quadro (a rolagem muda isto). */
async function inicioNoQuadro(pagina: PaginaBacklog, coluna: ColunaBacklog): Promise<number> {
  const quadro = await caixaDe(pagina.quadro);
  const lista = await caixaDe(coluna.regiao);
  return lista.x - quadro.x;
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

/** O toque no meio do elemento chega a ele (nada o cobre). */
async function porCima(alvo: Locator): Promise<boolean> {
  return alvo.evaluate((elemento) => {
    const caixa = elemento.getBoundingClientRect();
    const tocado = document.elementFromPoint(
      caixa.x + caixa.width / 2,
      caixa.y + caixa.height / 2,
    );
    return tocado !== null && elemento.contains(tocado);
  });
}

/**
 * Toca no fundo escurecido, acima da folha. Com o relógio parado, o Radix só
 * ouve o toque fora depois de o relógio andar: ande-o (`runFor(1)`) logo
 * depois de a folha abrir, antes de qualquer toque nela (handoff 42).
 */
async function tocarAcimaDaFolha(page: Page, folha: Locator): Promise<void> {
  const caixa = await caixaDe(folha);
  await page.touchscreen.tap(caixa.width / 2, caixa.y / 2);
}

test.describe("o quadro no compacto", () => {
  test("a primeira lista ocupa quase a largura da tela, com um pedaço da seguinte; só o quadro rola para o lado", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const { width } = tela(page);

    const carreira = await caixaDe(pagina.coluna("Carreira").regiao);
    const casa = await caixaDe(pagina.coluna("Casa").regiao);
    expect(carreira.x, "a primeira lista começa à vista").toBeGreaterThanOrEqual(0);
    expect(carreira.x + carreira.width, "e cabe inteira").toBeLessThanOrEqual(width);
    expect(carreira.width, "quase a largura da tela").toBeGreaterThanOrEqual(
      width * QUASE_A_TELA,
    );
    expect(carreira.width).toBeGreaterThanOrEqual(LARGURA_MINIMA_DA_LISTA_PX);
    expect(casa.x, "um pedaço da seguinte aparece").toBeLessThan(width);
    expect(casa.x + casa.width, "mas não ela inteira").toBeGreaterThan(width);

    const { conteudo, visivel } = await pagina.larguraDoQuadro();
    expect(conteudo).toBeGreaterThan(visivel);
    await semRolagemHorizontal(page);
    await semRolagemHorizontalNoPainel(page, pagina.quadro);
  });

  test("o dedo que anda para o lado antes do toque longo rola o quadro, sem arrastar nem abrir nada", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const reordenar = pagina.pedidosDeReordenar();
    const cartao = await caixaDe(pagina.coluna("Carreira").cartao(ATUALIZAR).raiz);

    const dedo = await Dedo.pousar(
      page,
      cartao.x + cartao.width / 2,
      cartao.y + cartao.height / 2,
    );
    // Passado o limiar, mas antes da folga do navegador (que ainda não rolou
    // nem cancelou o toque), o tempo do toque longo passa: nada se arma.
    await dedo.andar(-DENTRO_DA_FOLGA_PX, 0);
    await page.clock.runFor(TOQUE_LONGO_MS);
    await expect(pagina.fantasma).toHaveCount(0);
    await dedo.andar(DENTRO_DA_FOLGA_PX - DEDO_PARA_O_LADO_PX, 0);
    await dedo.levantar();

    expect(await pagina.rolagemDoQuadro(), "o quadro rolou com o dedo").toBeGreaterThan(0);
    await expect(pagina.fantasma).toHaveCount(0);
    await expect(new DialogoItemBacklog(page).dialogo).toHaveCount(0);
    expect(await pagina.coluna("Carreira").titulos()).toEqual(CARREIRA);
    expect(reordenar).toEqual([]);
  });

  test("a rolagem para o lado para no começo da lista seguinte", async ({ page }) => {
    const pagina = await abrirBacklog(page);

    // A roda para o lado: o dedo do CDP rola o quadro, mas o Chromium emulado
    // não faz a rolagem do dedo parar no começo da lista (handoff da fase 51).
    await pagina.rolarQuadroParaOLado(DEDO_PARA_O_LADO_PX);

    await expect
      .poll(() => inicioNoQuadro(pagina, pagina.coluna("Casa")))
      .toBeCloseTo(RECUO_DO_QUADRO_PX, 0);
    await semRolagemHorizontal(page);
  });
});

test.describe("os detalhes numa folha pela base", () => {
  test("o toque simples num cartão abre os detalhes numa folha pela base; salvar muda o cartão, o Agendar e o Excluir também são folhas, e o toque fora fecha", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const detalhes = new DialogoItemBacklog(page);
    const novo = "Atualizar o currículo e o portfólio";

    await carreira.cartao(ATUALIZAR).tocar();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await expect(detalhes.titulo).toHaveValue(ATUALIZAR);
    await detalhes.titulo.fill(novo);
    await detalhes.salvar.tap();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(carreira.cartao(novo).raiz).toBeVisible();

    await carreira.cartao(novo).tocar();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    // O Radix só ouve o toque fora depois disto (antes de tocar na folha).
    await page.clock.runFor(1);
    await detalhes.agendar.tap();
    await conferirFolhaNaBase(page, detalhes.formulario);
    await detalhes.cancelarAgendamento.tap();
    await detalhes.excluir.tap();
    await conferirFolhaNaBase(page, detalhes.confirmacao);
    await detalhes.confirmacao.getByRole("button", { name: "Cancelar", exact: true }).tap();
    await conferirFolhaNaBase(page, detalhes.dialogo);

    await tocarAcimaDaFolha(page, detalhes.dialogo);
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(carreira.cartao(novo).raiz).toBeVisible();
  });

  test("com o aviso de desfazer na tela, a folha deixa a base livre para ele, e tocar nele não a fecha", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const detalhes = new DialogoItemBacklog(page);
    // Com a folha aberta (modal), o aviso fica fora da árvore de acessibilidade.
    const aviso = page.getByRole("alert", { includeHidden: true }).filter({
      hasText: "Item concluído",
    });

    await carreira.cartao(ESTUDAR).tocar();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await detalhes.concluir.tap();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(aviso).toBeVisible();

    await carreira.cartao(ATUALIZAR).tocar();
    await conferirFolhaNaBase(page, detalhes.dialogo);
    await page.clock.runFor(1);
    // "Agendar" é a última das ações, na linha de baixo da folha.
    expect(await porCima(detalhes.agendar), "as ações, acima do aviso").toBe(true);
    expect(await porCima(aviso), "o aviso, por cima da folha").toBe(true);

    await aviso.getByRole("button", { name: "Desfazer", includeHidden: true }).tap();
    await expect(aviso).toHaveCount(0);
    await expect(detalhes.dialogo).toHaveAttribute("data-state", "open");
    await expect(detalhes.titulo).toHaveValue(ATUALIZAR);
  });
});

test.describe("arrastar pelo toque longo", () => {
  test("segurar o cartão por TOQUE_LONGO_MS arma o arraste, e andar para baixo e soltar muda a ordem da lista", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const gravou = pagina.proximaReordenacao();

    await segurarEArrastar(page, carreira.cartao(ESTUDAR).raiz, carreira.adicionarUmItem, {
      antesDeSoltar: async () => {
        await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
        await expect(pagina.pontosDeQueda).toHaveCount(1);
        expect(await pagina.rolagemDoQuadro(), "o quadro não rola com o dedo").toBe(0);
      },
    });

    const nova = [ATUALIZAR, ESTUDAR];
    await expect.poll(() => carreira.titulos()).toEqual(nova);
    await expect(pagina.fantasma).toHaveCount(0);
    expect((await gravou).ok()).toBe(true);

    await page.reload();
    await expect.poll(() => new PaginaBacklog(page).coluna("Carreira").titulos()).toEqual(nova);
  });

  test("segurar sem andar e soltar não abre os detalhes nem muda nada, e o toque seguinte abre", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const detalhes = new DialogoItemBacklog(page);
    const reordenar = pagina.pedidosDeReordenar();

    const dedo = await tocarESegurar(page, carreira.cartao(ESTUDAR).raiz);
    await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
    await dedo.levantar();

    await expect(pagina.fantasma).toHaveCount(0);
    await expect(detalhes.dialogo).toHaveCount(0);
    expect(await carreira.titulos()).toEqual(CARREIRA);
    expect(reordenar).toEqual([]);

    await carreira.cartao(ESTUDAR).tocar();
    await expect(detalhes.titulo).toHaveValue(ESTUDAR);
  });

});

test.describe("um dedo de cada vez", () => {
  test("um segundo dedo na tela não move nem solta o cartão do primeiro, e o arraste do primeiro termina certo", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const casa = pagina.coluna("Casa");
    const { width } = tela(page);
    const reordenar = pagina.pedidosDeReordenar();
    const gravou = pagina.proximaReordenacao();
    const origem = await caixaDe(carreira.cartao(ESTUDAR).raiz);
    const fim = await caixaDe(carreira.adicionarUmItem);
    const pouso = { x: origem.x + origem.width / 2, y: origem.y + origem.height / 2 };

    const dedos = await DoisDedos.segurar(page, carreira.cartao(ESTUDAR).raiz);
    await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
    const antes = await caixaDe(pagina.fantasma);
    // O segundo dedo pousa no pedaço de Casa à vista e anda.
    await dedos.pousarOSegundo(width - NO_PEDACO_DA_SEGUINTE_PX, pouso.y);
    await dedos.andar("segundo", 0, ANDAR_DO_SEGUNDO_PX);
    expect(await caixaDe(pagina.fantasma), "o fantasma fica com o primeiro dedo").toEqual(antes);
    await dedos.andar("primeiro", 0, fim.y + fim.height / 2 - pouso.y);
    // O segundo dedo levanta antes (em Casa), e o primeiro, no fim de Carreira.
    await dedos.levantar();

    await expect.poll(() => carreira.titulos()).toEqual([ATUALIZAR, ESTUDAR]);
    expect(await casa.titulos()).toEqual([]);
    expect((await gravou).ok()).toBe(true);
    expect(reordenar).toHaveLength(1);
  });

  test("segurar outro cartão com o segundo dedo não começa outro arraste", async ({ page }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const reordenar = pagina.pedidosDeReordenar();
    const outro = await caixaDe(carreira.cartao(ATUALIZAR).raiz);

    const dedos = await DoisDedos.segurar(page, carreira.cartao(ESTUDAR).raiz);
    await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
    await dedos.pousarOSegundo(outro.x + outro.width / 2, outro.y + outro.height / 2);
    await page.clock.runFor(TOQUE_LONGO_MS);

    await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
    expect(await carreira.cartao(ATUALIZAR).opacidade(), "o outro cartão não esmaece").toBe(1);
    expect(await carreira.cartao(ESTUDAR).opacidade(), "o do primeiro dedo, sim").toBeLessThan(1);
    await dedos.levantar();

    await expect(pagina.fantasma).toHaveCount(0);
    expect(await carreira.titulos()).toEqual(CARREIRA);
    expect(reordenar).toEqual([]);

    // Os dois dedos saíram: um toque longo novo volta a arrastar.
    const dedo = await tocarESegurar(page, carreira.cartao(ATUALIZAR).raiz);
    await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ATUALIZAR}`);
    await dedo.levantar();
    await expect(pagina.fantasma).toHaveCount(0);
  });
});

test.describe("a borda só rola na direção do ponteiro", () => {
  test("o toque longo que começa na faixa da borda esquerda e desce uma posição não rola o quadro, e o item muda de lugar na lista", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    await lazer.trazerParaAVista();
    await expect.poll(() => inicioNoQuadro(pagina, lazer)).toBeCloseTo(RECUO_DO_QUADRO_PX, 0);
    const rolagem = await pagina.rolagemDoQuadro();
    const cartao = await caixaDe(lazer.cartao("Ver a série nova").raiz);
    const gravou = pagina.proximaReordenacao();

    await segurarEArrastar(
      page,
      {
        locator: lazer.cartao("Ver a série nova").raiz,
        posicao: { x: NA_FAIXA_DA_BORDA_PX, y: cartao.height / 2 },
      },
      // Para baixo, sem andar para o lado: logo antes de "Aprender violão".
      { locator: lazer.cartao("Aprender violão").raiz, posicao: { x: NA_FAIXA_DA_BORDA_PX, y: 4 } },
      {
        antesDeSoltar: async () => {
          await page.clock.runFor(UM_SEGUNDO_MS);
          expect(await pagina.rolagemDoQuadro(), "o quadro não rolou").toBe(rolagem);
        },
      },
    );

    await expect
      .poll(() => lazer.titulos())
      .toEqual(["Visitar o museu", "Ver a série nova", "Aprender violão"]);
    expect((await gravou).ok()).toBe(true);
    expect(await pagina.rolagemDoQuadro()).toBe(rolagem);
  });
});

test.describe("a rolagem perto das bordas", () => {
  test("perto da borda direita, o quadro rola sozinho até a lista vizinha, e soltar nela troca a categoria", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const casa = pagina.coluna("Casa");
    const { width } = tela(page);
    await expect(carreira.cartao(ESTUDAR).etiqueta).toHaveText("Concursos");
    const gravou = pagina.proximaReordenacao();

    const origem = await caixaDe(carreira.cartao(ESTUDAR).raiz);
    const pouso = { x: origem.x + origem.width / 2, y: origem.y + origem.height / 2 };
    const dedo = await tocarESegurar(page, carreira.cartao(ESTUDAR).raiz);
    const naBorda = width - PERTO_DA_BORDA_PX;
    await dedo.andar(naBorda - pouso.x, 0);
    await page.clock.runFor(UM_SEGUNDO_MS);

    expect(await pagina.rolagemDoQuadro(), "o quadro rolou").toBeGreaterThan(0);
    const lista = await caixaDe(casa.regiao);
    const aVista = { de: Math.max(0, lista.x), ate: Math.min(width, lista.x + lista.width) };
    expect(aVista.ate - aVista.de, "a lista vizinha apareceu").toBeGreaterThan(width / 2);
    const botao = await caixaDe(casa.adicionarUmItem);
    await dedo.andar(
      (aVista.de + aVista.ate) / 2 - naBorda,
      botao.y + botao.height / 2 - pouso.y,
    );
    await dedo.levantar();

    await expect.poll(() => casa.titulos()).toEqual([ESTUDAR]);
    await expect(casa.cartao(ESTUDAR).etiqueta).toHaveCount(0);
    expect(await carreira.titulos()).toEqual([ATUALIZAR]);
    await expect(casa.resumo).toHaveText("1 item · 7 pts");
    expect((await gravou).ok()).toBe(true);
    // Solto o cartão, a rolagem volta a parar no começo de uma lista: a de Casa.
    await expect.poll(() => inicioNoQuadro(pagina, casa)).toBeCloseTo(RECUO_DO_QUADRO_PX, 0);
  });

  test.describe("numa tela baixa", () => {
    test.use({ viewport: { width: CELULAR.viewport.width, height: ALTURA_BAIXA_PX } });

    test("perto da base da lista, ela rola sozinha para baixo", async ({ page }) => {
      const pagina = await abrirBacklog(page);
      const carreira = pagina.coluna("Carreira");
      expect(await carreira.rolagemMaxima(), "a lista não cabe e rola").toBeGreaterThan(0);
      const area = await carreira.caixaDaRolagem();

      const origem = await caixaDe(carreira.cartao(ESTUDAR).raiz);
      const dedo = await tocarESegurar(page, carreira.cartao(ESTUDAR).raiz);
      await dedo.andar(
        0,
        area.y + area.height - PERTO_DA_BORDA_PX - (origem.y + origem.height / 2),
      );
      expect(await carreira.rolagemDaLista()).toBe(0);
      await page.clock.runFor(UM_SEGUNDO_MS);

      expect(await carreira.rolagemDaLista(), "a lista rolou para baixo").toBeGreaterThan(0);
      expect(await pagina.rolagemDoQuadro(), "o quadro não rolou para o lado").toBe(0);
      await expect(pagina.fantasma).toHaveAccessibleName(`Movendo: ${ESTUDAR}`);
      await dedo.levantar();
      await expect.poll(() => carreira.titulos()).toEqual([ATUALIZAR, ESTUDAR]);
    });
  });
});

test.describe("no largo, com o mouse", () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test("perto da borda direita do quadro, ele rola sozinho até Saúde, e soltar nela troca a categoria", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const carreira = pagina.coluna("Carreira");
    const saude = pagina.coluna("Saúde");
    const quadro = await caixaDe(pagina.quadro);
    const fimDoQuadro = quadro.x + quadro.width;
    const antes = await caixaDe(saude.regiao);
    expect(antes.x + antes.width, "Saúde começa quase toda fora da vista").toBeGreaterThan(
      fimDoQuadro,
    );
    const cartao = await caixaDe(carreira.cartao(ESTUDAR).raiz);
    const gravou = pagina.proximaReordenacao();

    await arrastar(
      page,
      carreira.cartao(ESTUDAR).raiz,
      {
        locator: pagina.quadro,
        posicao: { x: quadro.width - PERTO_DA_BORDA_PX, y: cartao.y - quadro.y },
      },
      {
        antesDeSoltar: async () => {
          await page.clock.runFor(UM_SEGUNDO_MS);
          const lista = await caixaDe(saude.regiao);
          expect(lista.x + lista.width, "Saúde entrou na vista").toBeLessThanOrEqual(
            fimDoQuadro,
          );
          const fim = await caixaDe(saude.adicionarUmItem);
          await page.mouse.move(fim.x + fim.width / 2, fim.y + fim.height / 2, { steps: 5 });
        },
      },
    );

    await expect.poll(() => saude.titulos()).toEqual([...SAUDE, ESTUDAR]);
    await expect(saude.cartao(ESTUDAR).etiqueta).toHaveCount(0);
    expect(await carreira.titulos()).toEqual([ATUALIZAR]);
    expect((await gravou).ok()).toBe(true);
  });
});
