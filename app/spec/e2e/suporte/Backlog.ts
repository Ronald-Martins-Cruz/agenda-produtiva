import {
  expect,
  type Locator,
  type Page,
  type Request,
  type Response,
} from "@playwright/test";

import type { PontoDeArraste } from "./arrastar";
import { CampoCategoria } from "./CampoCategoria";
import { CampoDuracao } from "./CampoDuracao";
import { Casca } from "./Casca";
import type { CorDaPaleta } from "./PaginaCategorias";
import { lerTokenDaCategoria } from "./cor";
import { lerPortas } from "./portas";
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
 * etiqueta, o peso ("5 pts"), a data da entrada ("24/09/2026") e há quanto
 * tempo o item espera ("há 12 dias"). Nos concluídos e nos descartados, o
 * título vem riscado.
 */
export class CartaoBacklog {
  readonly titulo: Locator;
  /** A subcategoria do item; o item da própria categoria não tem. */
  readonly etiqueta: Locator;
  readonly peso: Locator;
  readonly entrada: Locator;
  readonly espera: Locator;
  /**
   * A marca da agenda (fase 49): "qui, 08/10 · 14:00" (agendado), "Atrasado
   * desde seg, 05/10" ou "Não fiz em seg, 05/10"; sem agenda, não há.
   */
  readonly marca: Locator;

  constructor(readonly raiz: Locator) {
    this.titulo = raiz.getByRole("heading", { level: 3 });
    this.etiqueta = raiz.getByTestId("etiqueta-subcategoria");
    this.peso = raiz.getByTestId("peso-do-item");
    this.entrada = raiz.getByTestId("entrada-do-item");
    this.espera = raiz.getByTestId("espera-do-item");
    this.marca = raiz.getByTestId("marca-da-agenda");
  }

  /** O clique no cartão abre os detalhes do item (fase 49). */
  async abrir(): Promise<void> {
    await this.titulo.click();
  }

  /** O toque simples no cartão (no celular, fase 51): também abre os detalhes. */
  async tocar(): Promise<void> {
    await this.titulo.tap();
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
   * Passa a contar os `click` que chegam ao cartão: o jeito de ver que o
   * clique passa e que o do fim de um arraste é engolido. O clique também abre
   * os detalhes do item (fase 49), que são modais: feche-os antes de ler.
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

  /**
   * A parte da lista que rola na vertical (os cartões, "Adicionar um item" e
   * as seções, abaixo do topo): a caixa na janela, em px.
   */
  async caixaDaRolagem(): Promise<{ x: number; y: number; width: number; height: number }> {
    return this.itens.evaluate((lista) => {
      const caixa = (lista.parentElement ?? lista).getBoundingClientRect();
      return { x: caixa.x, y: caixa.y, width: caixa.width, height: caixa.height };
    });
  }

  /** Quanto a lista rolou para baixo, em px (a parte que rola, `caixaDaRolagem`). */
  async rolagemDaLista(): Promise<number> {
    return this.itens.evaluate((lista) => (lista.parentElement ?? lista).scrollTop);
  }

  /**
   * Rola o quadro até a lista ficar no começo da parte à vista (no compacto,
   * onde a rolagem para no começo de cada lista, ela fica em foco).
   */
  async trazerParaAVista(): Promise<void> {
    await this.regiao.evaluate((lista) => {
      lista.scrollIntoView({ inline: "start", block: "nearest" });
    });
  }

  /** Quanto a lista ainda pode rolar para baixo, desde o topo: 0 se ela cabe. */
  async rolagemMaxima(): Promise<number> {
    return this.itens.evaluate((lista) => {
      const area = lista.parentElement ?? lista;
      return area.scrollHeight - area.clientHeight;
    });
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

/** Os nomes da janela dos detalhes em cada etapa (fase 49). */
const NOME_DOS_DETALHES = "Detalhes do item";
const NOME_DO_AGENDAMENTO = /^(Agendar|Não fiz e agendar de novo)$/;
const NOME_DA_EXCLUSAO = "Excluir item?";

/**
 * Os detalhes de um item (fase 49), abertos pelo clique no cartão: o `dialog`
 * "Detalhes do item", com o título, a descrição, o peso e a categoria
 * editáveis e "Salvar"; "Entrou em 24/09/2026 (há 12 dias)"; o histórico de
 * agendamentos; e as ações. "Agendar" e "Não fiz e agendar de novo" trocam o
 * conteúdo pelo formulário (o `dialog` passa a se chamar como a ação), e
 * "Excluir" pela confirmação ("Excluir item?").
 */
export class DialogoItemBacklog {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly descricao: Locator;
  readonly peso: Locator;
  readonly categoria: CampoCategoria;
  readonly salvar: Locator;
  readonly fechar: Locator;
  /** "Entrou em 24/09/2026 (há 12 dias)". */
  readonly entrada: Locator;
  /** A lista do histórico, o agendamento mais recente primeiro. */
  readonly historico: Locator;
  readonly agendar: Locator;
  readonly naoFizEAgendar: Locator;
  readonly concluir: Locator;
  readonly descartar: Locator;
  readonly restaurar: Locator;
  readonly excluir: Locator;
  readonly verNaAgenda: Locator;
  /** Por que "Descartar" está desabilitado (com uma tarefa agendada). */
  readonly motivoDoDescarte: Locator;
  /** A recusa de uma ação, em qualquer etapa da janela. */
  readonly erro: Locator;
  /** O formulário do agendamento ("Agendar" ou "Não fiz e agendar de novo"). */
  readonly formulario: Locator;
  readonly data: Locator;
  readonly diaInteiro: Locator;
  readonly inicio: Locator;
  readonly termino: Locator;
  /** A duração, com "Dia inteiro" (fase 56). */
  readonly duracao: CampoDuracao;
  readonly salvarAgendamento: Locator;
  readonly cancelarAgendamento: Locator;
  /** A confirmação de "Excluir". */
  readonly confirmacao: Locator;
  readonly confirmarExclusao: Locator;

  constructor(readonly page: Page) {
    const botao = (onde: Locator, nome: string): Locator =>
      onde.getByRole("button", { name: nome, exact: true });
    this.dialogo = page.getByRole("dialog", { name: NOME_DOS_DETALHES, exact: true });
    this.titulo = this.dialogo.getByRole("textbox", { name: "Título", exact: true });
    this.descricao = this.dialogo.getByRole("textbox", { name: "Descrição", exact: true });
    this.peso = this.dialogo.getByRole("combobox", { name: "Peso", exact: true });
    this.categoria = new CampoCategoria(page, this.dialogo);
    this.salvar = botao(this.dialogo, "Salvar");
    this.fechar = botao(this.dialogo, "Fechar");
    this.entrada = this.dialogo.getByText(/^Entrou em /);
    this.historico = this.dialogo.getByRole("list", {
      name: "Histórico de agendamentos",
      exact: true,
    });
    this.agendar = botao(this.dialogo, "Agendar");
    this.naoFizEAgendar = botao(this.dialogo, "Não fiz e agendar de novo");
    this.concluir = botao(this.dialogo, "Concluir");
    this.descartar = botao(this.dialogo, "Descartar");
    this.restaurar = botao(this.dialogo, "Restaurar");
    this.excluir = botao(this.dialogo, "Excluir");
    this.verNaAgenda = botao(this.dialogo, "Ver na agenda");
    this.motivoDoDescarte = this.dialogo.getByText(
      "Com uma tarefa agendada, o item não se descarta.",
      { exact: true },
    );
    this.erro = page.getByRole("dialog").getByRole("alert");
    this.formulario = page.getByRole("dialog", { name: NOME_DO_AGENDAMENTO });
    this.data = this.formulario.getByLabel("Data", { exact: true });
    this.diaInteiro = this.formulario.getByRole("checkbox", {
      name: "Dia inteiro",
      exact: true,
    });
    this.inicio = this.formulario.getByLabel("Início", { exact: true });
    this.termino = this.formulario.getByLabel("Término", { exact: true });
    this.duracao = new CampoDuracao(this.formulario, "Duração");
    this.salvarAgendamento = botao(this.formulario, "Salvar");
    this.cancelarAgendamento = botao(this.formulario, "Cancelar");
    this.confirmacao = page.getByRole("dialog", { name: NOME_DA_EXCLUSAO, exact: true });
    this.confirmarExclusao = botao(this.confirmacao, "Excluir");
  }

  /**
   * Os textos das linhas do histórico, na ordem da tela, depois que ele
   * chega (os detalhes o pedem ao abrir).
   */
  async linhasDoHistorico(): Promise<string[]> {
    await expect(this.historico).toBeVisible();
    return this.historico.getByRole("listitem").allTextContents();
  }

  /**
   * Preenche o formulário aberto (a data e, com `horario`, o início e o
   * término, sem "Dia inteiro"), salva e espera a janela fechar.
   */
  async agendarPara(
    data: string,
    horario?: { inicio: string; termino: string },
  ): Promise<void> {
    await expect(this.formulario).toBeVisible();
    await this.data.fill(data);
    if (horario !== undefined) {
      await this.diaInteiro.uncheck();
      await this.inicio.fill(horario.inicio);
      await this.termino.fill(horario.termino);
    }
    await this.salvarAgendamento.click();
    await expect(this.page.getByRole("dialog")).toHaveCount(0);
  }
}

/** Um item como o `GET /backlog` o dá, só com o que os specs usam. */
type ItemCru = { id: number; titulo: string };
type ColunaCrua = { itens: ItemCru[]; concluidos?: ItemCru[]; descartados?: ItemCru[] };
type Resposta = { ok: boolean; status: number; corpo: unknown };

/**
 * A API chamada de dentro da página, com a sessão de quem entrou (o `fetch`
 * do app), para montar o que um cenário pede e a tela não monta sozinha: a
 * tarefa ligada atrasada (agendada antes de hoje) e a "Não fiz". Chame depois
 * de `entrar`, e recarregue a tela depois.
 */
export class ApiDoBacklog {
  private readonly base = `http://localhost:${String(lerPortas().api)}`;

  constructor(private readonly page: Page) {}

  private async pedir(caminho: string, metodo = "GET", corpo?: unknown): Promise<unknown> {
    const resposta: Resposta = await this.page.evaluate(
      async ({ url, metodo, corpo }) => {
        const res = await fetch(url, {
          method: metodo,
          credentials: "include",
          headers: corpo === undefined ? {} : { "Content-Type": "application/json" },
          body: corpo === undefined ? null : JSON.stringify(corpo),
        });
        const texto = await res.text();
        return {
          ok: res.ok,
          status: res.status,
          corpo: texto === "" ? null : (JSON.parse(texto) as unknown),
        };
      },
      { url: `${this.base}${caminho}`, metodo, corpo },
    );
    if (!resposta.ok) {
      throw new Error(`${metodo} ${caminho} respondeu ${String(resposta.status)}`);
    }
    return resposta.corpo;
  }

  /** O id do item com o título, em qualquer situação. */
  async idDoItem(titulo: string): Promise<number> {
    const colunas = (await this.pedir(
      "/backlog?incluirConcluidos=true&incluirDescartados=true",
    )) as ColunaCrua[];
    const item = colunas
      .flatMap((coluna) => [
        ...coluna.itens,
        ...(coluna.concluidos ?? []),
        ...(coluna.descartados ?? []),
      ])
      .find((cru) => cru.titulo === titulo);
    if (item === undefined) {
      throw new Error(`Item não encontrado: ${titulo}`);
    }
    return item.id;
  }

  /** Agenda o item (`POST /backlog/itens/:id/agendar`); devolve o id da tarefa. */
  async agendar(
    titulo: string,
    horario: { data: string; hora?: string; horaFim?: string },
  ): Promise<number> {
    const id = await this.idDoItem(titulo);
    const corpo = (await this.pedir(
      `/backlog/itens/${String(id)}/agendar`,
      "POST",
      horario,
    )) as { tarefa: { id: number } };
    return corpo.tarefa.id;
  }

  /** Marca "Não fiz" na tarefa (`PUT /tarefas/:id/nao-feita`). */
  async marcarNaoFeita(tarefaId: number): Promise<void> {
    await this.pedir(`/tarefas/${String(tarefaId)}/nao-feita`, "PUT", {
      naoFeita: true,
    });
  }
}
