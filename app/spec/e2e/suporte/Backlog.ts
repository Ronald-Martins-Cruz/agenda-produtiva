import {
  expect,
  type Locator,
  type Page,
  type Request,
  type Response,
} from "@playwright/test";

import type { PontoDeArraste } from "./arrastar";
import { Casca } from "./Casca";
import type { CorDaPaleta } from "./PaginaCategorias";
import { lerTokenDaCategoria } from "./cor";
import { segurarResposta, type RespostaSegura } from "./rede";

/**
 * O usuário da massa do quadro (`api/sql/teste/070-backlog.sql`): o usuário
 * 6, com cinco listas ativas (Carreira, Casa, FAR, Lazer e Saúde) e uma
 * categoria arquivada (Antigos), fora do quadro.
 */
export const USUARIO_BACKLOG = {
  email: "usuario.backlog@example.com",
  senha: "senha-correta",
} as const;

/** O endereço do reordenar (fase 50): o `POST` que o quadro manda ao soltar um cartão. */
function ehReordenar(url: string): boolean {
  return new URL(url).pathname === "/backlog/reordenar";
}

/**
 * Um cartão do quadro (um `listitem`): o título (`h3`), a subcategoria como
 * etiqueta, o peso ("5 pts") e há quanto tempo o item espera ("há 12 dias").
 * Nos concluídos e nos descartados, o título vem riscado.
 */
export class CartaoBacklog {
  readonly titulo: Locator;
  /** A subcategoria do item; o item da própria categoria não tem. */
  readonly etiqueta: Locator;
  readonly peso: Locator;
  readonly espera: Locator;

  constructor(readonly raiz: Locator) {
    this.titulo = raiz.getByRole("heading", { level: 3 });
    this.etiqueta = raiz.getByTestId("etiqueta-subcategoria");
    this.peso = raiz.getByTestId("peso-do-item");
    this.espera = raiz.getByTestId("espera-do-item");
  }

  /** O título está riscado (`text-decoration-line: line-through`). */
  async riscado(): Promise<boolean> {
    return this.titulo.evaluate((titulo) =>
      getComputedStyle(titulo).textDecorationLine.includes("line-through"),
    );
  }

  /** A cor computada do texto do título. */
  async corDoTitulo(): Promise<string> {
    return this.titulo.evaluate((titulo) => getComputedStyle(titulo).color);
  }

  /**
   * Um ponto perto do topo do cartão, acima do meio dele: soltar ali põe o
   * cartão arrastado logo antes deste.
   */
  topo(): PontoDeArraste {
    return { locator: this.raiz, posicao: { x: 20, y: 4 } };
  }

  /** A opacidade computada do cartão (o original esmaece durante o arraste). */
  async opacidade(): Promise<number> {
    return this.raiz.evaluate((cartao) => Number(getComputedStyle(cartao).opacity));
  }

  /** O cursor computado sobre o cartão. */
  async cursor(): Promise<string> {
    return this.raiz.evaluate((cartao) => getComputedStyle(cartao).cursor);
  }

  /**
   * Passa a contar os `click` que chegam ao cartão. Enquanto os detalhes do
   * item (fase 49) não existem, é o jeito de ver que o clique passa e que o
   * do fim de um arraste é engolido.
   */
  async contarCliques(): Promise<void> {
    await this.raiz.evaluate((cartao) => {
      cartao.dataset.cliques = "0";
      cartao.addEventListener("click", () => {
        cartao.dataset.cliques = String(Number(cartao.dataset.cliques) + 1);
      });
    });
  }

  /** Quantos `click` chegaram ao cartão desde o `contarCliques`. */
  async cliques(): Promise<number> {
    return Number(await this.raiz.getAttribute("data-cliques"));
  }
}

/**
 * Uma lista do quadro, a de uma categoria ativa: a região com o nome dela. No
 * topo, a cor (a amostra), o nome (`h2`) e o resumo ("3 itens · 16 pts"); no
 * meio, os cartões do quadro; no fim, "Adicionar um item" e as seções
 * recolhidas "Concluídos (N)" e "Descartados (N)".
 */
export class ColunaBacklog {
  readonly regiao: Locator;
  readonly titulo: Locator;
  readonly resumo: Locator;
  readonly amostra: Locator;
  /** A lista dos cartões do quadro ("Itens de Saúde"). */
  readonly itens: Locator;
  readonly adicionarUmItem: Locator;
  /** O campo do título do item novo, aberto pelo "Adicionar um item". */
  readonly campoTitulo: Locator;
  readonly adicionar: Locator;
  /** A recusa da criação, embaixo do campo. */
  readonly erro: Locator;
  readonly concluidos: Locator;
  readonly descartados: Locator;
  readonly listaConcluidos: Locator;
  readonly listaDescartados: Locator;
  /** A linha que marca, durante o arraste, onde o cartão vai entrar nesta lista. */
  readonly pontoDeQueda: Locator;

  constructor(
    quadro: Locator,
    readonly nome: string,
  ) {
    this.regiao = quadro.getByRole("region", { name: nome, exact: true });
    this.titulo = this.regiao.getByRole("heading", { level: 2 });
    this.resumo = this.regiao.getByTestId("resumo-da-lista");
    this.amostra = this.regiao.getByTestId("amostra-cor");
    this.itens = this.regiao.getByRole("list", {
      name: `Itens de ${nome}`,
      exact: true,
    });
    this.adicionarUmItem = this.regiao.getByRole("button", {
      name: "Adicionar um item",
      exact: true,
    });
    this.campoTitulo = this.regiao.getByRole("textbox", {
      name: "Título do item",
      exact: true,
    });
    this.adicionar = this.regiao.getByRole("button", {
      name: "Adicionar",
      exact: true,
    });
    this.erro = this.regiao.getByRole("alert");
    this.concluidos = this.regiao.getByRole("button", {
      name: /^Concluídos \(\d+\)$/,
    });
    this.descartados = this.regiao.getByRole("button", {
      name: /^Descartados \(\d+\)$/,
    });
    this.listaConcluidos = this.regiao.getByRole("list", {
      name: `Concluídos de ${nome}`,
      exact: true,
      includeHidden: true,
    });
    this.listaDescartados = this.regiao.getByRole("list", {
      name: `Descartados de ${nome}`,
      exact: true,
      includeHidden: true,
    });
    this.pontoDeQueda = this.regiao.getByTestId("ponto-de-queda");
  }

  /** O cartão de um item, pelo título, na lista dada (padrão: a do quadro). */
  cartao(titulo: string, lista: Locator = this.itens): CartaoBacklog {
    return new CartaoBacklog(
      lista.getByRole("listitem").filter({
        has: lista.page().getByRole("heading", {
          level: 3,
          name: titulo,
          exact: true,
        }),
      }),
    );
  }

  /** Os títulos dos cartões de uma lista, na ordem da tela. */
  async titulos(lista: Locator = this.itens): Promise<string[]> {
    return lista.getByRole("heading", { level: 3 }).allTextContents();
  }

  /** Abre o campo pelo "Adicionar um item" e confere que ele apareceu. */
  async abrirCampo(): Promise<void> {
    await this.adicionarUmItem.click();
    await expect(this.campoTitulo).toBeVisible();
  }

  /** Cria um item pelo campo do fim da lista, com Enter. */
  async criarComEnter(titulo: string): Promise<void> {
    await this.abrirCampo();
    await this.campoTitulo.fill(titulo);
    await this.campoTitulo.press("Enter");
  }

  /** A cor computada da amostra da lista. */
  async corDaAmostra(): Promise<string> {
    return this.amostra.evaluate(
      (amostra) => getComputedStyle(amostra).backgroundColor,
    );
  }
}

/**
 * A tela do Backlog (`/backlog`): o quadro, com uma lista por categoria
 * ativa, lado a lado, na ordem da árvore. Quando as listas não cabem, o
 * quadro rola na horizontal, e a página não.
 */
export class PaginaBacklog {
  readonly casca: Casca;
  readonly quadro: Locator;
  /** As listas do quadro, na ordem da tela. */
  readonly colunas: Locator;
  /**
   * O aviso de que a última carga do quadro falhou, acima das listas. É o
   * único alerta do painel enquanto nenhuma lista recusou uma criação (o
   * dessa recusa fica na lista, em `ColunaBacklog.erro`).
   */
  readonly erroDaCarga: Locator;
  /** O cartão que segue o ponteiro durante o arraste ("Movendo: título"). */
  readonly fantasma: Locator;
  /** As linhas de ponto de inserção no quadro inteiro (no máximo uma). */
  readonly pontosDeQueda: Locator;
  /** O aviso de que o reordenar falhou, acima das listas. */
  readonly erroDoArraste: Locator;

  constructor(readonly page: Page) {
    this.casca = new Casca(page);
    this.quadro = page.getByRole("region", {
      name: "Quadro do backlog",
      exact: true,
    });
    this.colunas = this.quadro.getByRole("region");
    this.erroDaCarga = page.getByRole("main").getByRole("alert");
    this.fantasma = page.getByRole("img", { name: /^Movendo: / });
    this.pontosDeQueda = this.quadro.getByTestId("ponto-de-queda");
    this.erroDoArraste = page
      .getByRole("main")
      .getByRole("alert")
      .filter({ hasText: "Não foi possível mover o item." });
  }

  /** Os endereços de todo `POST /backlog/reordenar` que a página mandar daqui em diante. */
  pedidosDeReordenar(): string[] {
    const pedidos: string[] = [];
    this.page.on("request", (pedido) => {
      if (pedido.method() === "POST" && ehReordenar(pedido.url())) {
        pedidos.push(pedido.url());
      }
    });
    return pedidos;
  }

  /**
   * A resposta do próximo reordenar (crie a promessa antes de soltar): para
   * recarregar a página só depois de a API gravar.
   */
  proximaReordenacao(): Promise<Response> {
    return this.page.waitForResponse(
      (resposta) =>
        resposta.request().method() === "POST" && ehReordenar(resposta.url()),
    );
  }

  /** Segura o reordenar até `liberar()`, para ver a tela antes de a API responder. */
  segurarReordenacao(): Promise<RespostaSegura> {
    return segurarResposta(this.page, "**/backlog/reordenar", "POST");
  }

  /**
   * Segura o `GET /backlog` (a carga do quadro) até `liberar()`, para uma
   * carga chegar no meio de um arraste. As cargas depois de `liberar()`
   * passam direto.
   */
  async segurarACarga(): Promise<RespostaSegura> {
    let liberar: () => void = () => undefined;
    const liberado = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    let avisar: (pedido: Request) => void = () => undefined;
    const pedido = new Promise<Request>((resolver) => {
      avisar = resolver;
    });
    await this.page.route(
      (url) => url.pathname === "/backlog",
      async (rota) => {
        avisar(rota.request());
        await liberado;
        await rota.continue();
      },
    );
    return { pedido, liberar };
  }

  /**
   * Um ponto no vazio do quadro, abaixo da lista, no meio dela na horizontal
   * (a 24 px do fim do quadro): soltar ali põe o cartão no fim da lista, quantos
   * cartões ela tiver quando o mouse subir. Medido agora.
   */
  async abaixoDa(coluna: ColunaBacklog): Promise<PontoDeArraste> {
    const quadro = await this.quadro.boundingBox();
    const lista = await coluna.regiao.boundingBox();
    if (quadro === null || lista === null) {
      throw new Error(`abaixoDa: sem caixa para o quadro ou a lista ${coluna.nome}`);
    }
    return {
      locator: this.quadro,
      posicao: { x: lista.x - quadro.x + lista.width / 2, y: quadro.height - 24 },
    };
  }

  /** Faz o reordenar responder 500 de agora em diante; `voltarACarregar` desfaz. */
  async recusarReordenacao(): Promise<void> {
    await this.page.route(
      (url) => ehReordenar(url.href),
      (rota) => rota.fulfill({ status: 500, body: "{}" }),
    );
  }

  /**
   * Faz o `GET /backlog` responder 500 de agora em diante (a criação, em
   * `/backlog/itens`, continua indo à API); `voltarACarregar` desfaz.
   */
  async falharACarga(): Promise<void> {
    await this.page.route(
      (url) => url.pathname === "/backlog",
      (rota) => rota.fulfill({ status: 500, body: "{}" }),
    );
  }

  async voltarACarregar(): Promise<void> {
    await this.page.unrouteAll({ behavior: "wait" });
  }

  coluna(nome: string): ColunaBacklog {
    return new ColunaBacklog(this.quadro, nome);
  }

  /** Os nomes das listas, na ordem da tela. */
  async nomesDasColunas(): Promise<string[]> {
    return this.colunas
      .getByRole("heading", { level: 2 })
      .allTextContents();
  }

  /** A cor `fundo` do token da paleta, no tema em vigor (formato `rgb(...)`). */
  async corDoToken(cor: CorDaPaleta): Promise<string> {
    return (await lerTokenDaCategoria(this.page, cor)).fundo;
  }

  /** A largura do conteúdo do quadro e a da parte à vista, em px. */
  async larguraDoQuadro(): Promise<{ conteudo: number; visivel: number }> {
    return this.quadro.evaluate((quadro) => ({
      conteudo: quadro.scrollWidth,
      visivel: quadro.clientWidth,
    }));
  }

  /**
   * Gira a roda do mouse para o lado sobre o quadro (no canto de cima, à
   * esquerda, no vão antes da primeira lista): só rola se ele rolar na
   * horizontal.
   */
  async rolarQuadroParaOLado(px: number): Promise<void> {
    await this.quadro.hover({ position: { x: 4, y: 4 } });
    await this.page.mouse.wheel(px, 0);
  }

  /** Quanto o quadro rolou para o lado, em px. */
  async rolagemDoQuadro(): Promise<number> {
    return this.quadro.evaluate((quadro) => quadro.scrollLeft);
  }
}
