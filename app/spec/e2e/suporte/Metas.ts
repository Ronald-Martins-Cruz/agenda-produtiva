import { expect, type Locator, type Page } from "@playwright/test";

import { CampoCategoria } from "./CampoCategoria";
import { Casca } from "./Casca";
import { lerPortas } from "./portas";

/**
 * O usuário da massa das metas (`api/sql/teste/080-metas.sql`): o usuário 7,
 * com a lista inicial de categorias, tarefas de setembro e outubro de 2026 e
 * oito metas (seis em andamento, uma delas futura, e duas encerradas).
 */
export const USUARIO_METAS = {
  email: "usuario.metas@example.com",
  senha: "senha-correta",
} as const;

/** Os títulos das janelas da tela (o nome acessível do `dialog`). */
const TITULOS_DAS_JANELAS = /^(Nova meta|Editar meta|Encerrar a meta\?|Excluir a meta\?)$/;

/**
 * O formulário da meta e as confirmações (só há uma janela aberta por vez):
 * um `dialog` com o título ("Nova meta", "Editar meta", "Encerrar a meta?",
 * "Excluir a meta?"); no compacto, a mesma janela numa folha pela base.
 *
 * O formulário tem o campo "Categoria" (o da tarefa, com "Todas as tarefas"
 * no topo), a medida e o período (`radio`), o valor (`spinbutton` "Valor"; nas
 * horas, o grupo "Valor" com "Horas" e "Minutos") e, no período fixo, "De" e
 * "Até". A recusa da API é o único `alert` da janela.
 */
export class DialogoMeta {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly categoria: CampoCategoria;
  readonly valor: Locator;
  readonly horas: Locator;
  readonly minutos: Locator;
  readonly de: Locator;
  readonly ate: Locator;
  readonly salvar: Locator;
  readonly cancelar: Locator;
  readonly encerrar: Locator;
  readonly excluir: Locator;
  readonly erro: Locator;

  constructor(readonly page: Page) {
    this.dialogo = page.getByRole("dialog", { name: TITULOS_DAS_JANELAS });
    this.titulo = this.dialogo.getByRole("heading");
    this.categoria = new CampoCategoria(page, this.dialogo);
    this.valor = this.dialogo.getByRole("spinbutton", { name: "Valor", exact: true });
    const grupoDoValor = this.dialogo.getByRole("group", { name: "Valor", exact: true });
    this.horas = grupoDoValor.getByRole("spinbutton", { name: "Horas", exact: true });
    this.minutos = grupoDoValor.getByRole("spinbutton", { name: "Minutos", exact: true });
    this.de = this.dialogo.getByLabel("De", { exact: true });
    this.ate = this.dialogo.getByLabel("Até", { exact: true });
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar", exact: true });
    this.cancelar = this.dialogo.getByRole("button", { name: "Cancelar", exact: true });
    this.encerrar = this.dialogo.getByRole("button", { name: "Encerrar", exact: true });
    this.excluir = this.dialogo.getByRole("button", { name: "Excluir", exact: true });
    this.erro = this.dialogo.getByRole("alert");
  }

  /** A medida ("Produtividade", "Vezes", "Horas"), um `radio` do grupo "Medida". */
  medida(nome: "Produtividade" | "Vezes" | "Horas"): Locator {
    return this.dialogo
      .getByRole("radiogroup", { name: "Medida", exact: true })
      .getByRole("radio", { name: nome, exact: true });
  }

  /** O período ("Toda semana", "Período fixo"), um `radio` do grupo "Período". */
  periodo(nome: "Toda semana" | "Período fixo"): Locator {
    return this.dialogo
      .getByRole("radiogroup", { name: "Período", exact: true })
      .getByRole("radio", { name: nome, exact: true });
  }

  /** Um texto qualquer da janela, inteiro. */
  texto(texto: string): Locator {
    return this.dialogo.getByText(texto, { exact: true });
  }

  /**
   * Espera a janela sumir. Enquanto ela está na tela (inclusive na animação
   * de saída), o resto da página fica `aria-hidden`.
   */
  async esperarFechar(): Promise<void> {
    await expect(this.dialogo).toHaveCount(0);
  }

  /** Clica em Salvar e espera a janela fechar. */
  async salvarEFechar(): Promise<void> {
    await this.salvar.click();
    await this.esperarFechar();
  }
}

/**
 * O cartão de uma meta (um `listitem`, com o nome "Saúde › Atividade física ·
 * 3 vezes por semana"): o alvo (o caminho, com a amostra da cor, ou "Todas as
 * tarefas"), o que ela pede, a barra (`progressbar`), o número do período
 * ("2 de 3 vezes") e o veredito ("✓ Atingida", "✗ Não atingida", "Sem
 * tarefas", "Começa em 01/12", ou vazio em andamento). Na semanal com semanas
 * passadas, o botão "Histórico (N semanas)" mostra e esconde a lista delas.
 * O ⋮ ("Ações da meta") abre o menu.
 */
export class CartaoMeta {
  readonly alvo: Locator;
  readonly pedido: Locator;
  readonly barra: Locator;
  readonly progresso: Locator;
  readonly veredito: Locator;
  readonly botaoHistorico: Locator;
  readonly historico: Locator;
  readonly acoes: Locator;

  constructor(
    readonly page: Page,
    readonly raiz: Locator,
  ) {
    this.alvo = raiz.getByTestId("alvo-da-meta");
    this.pedido = raiz.getByTestId("pedido-da-meta");
    this.barra = raiz.getByRole("progressbar");
    this.progresso = raiz.getByTestId("progresso-da-meta");
    this.veredito = raiz.getByTestId("veredito-da-meta");
    this.botaoHistorico = raiz.getByRole("button", { name: /^Histórico \(/ });
    this.historico = raiz.getByRole("list", { name: "Histórico", exact: true });
    this.acoes = raiz.getByRole("button", { name: "Ações da meta", exact: true });
  }

  /** As linhas do histórico aberto, de cima para baixo ("✓ 20–26 set. · 2 de 2"). */
  async linhasDoHistorico(): Promise<string[]> {
    const linhas = await this.historico.getByRole("listitem").allTextContents();
    return linhas.map((linha) => linha.trim());
  }

  /** A amostra da cor do alvo (só quando o alvo é uma categoria). */
  get amostra(): Locator {
    return this.alvo.getByTestId("amostra-cor");
  }

  /** O item do menu do ⋮ aberto ("Editar", "Encerrar", "Excluir"). */
  itemDoMenu(nome: "Editar" | "Encerrar" | "Excluir"): Locator {
    return this.page.getByRole("menuitem", { name: nome, exact: true });
  }

  /** Os itens do menu aberto, na ordem. */
  async itensDoMenu(): Promise<string[]> {
    const itens = await this.page.getByRole("menuitem").allTextContents();
    return itens.map((item) => item.trim());
  }

  /** Abre o ⋮ e escolhe a ação. */
  async acao(nome: "Editar" | "Encerrar" | "Excluir"): Promise<void> {
    await this.acoes.click();
    await this.itemDoMenu(nome).click();
  }
}

/** O que a tela mostra de um cartão, para conferir de uma vez. */
export type ResumoDoCartao = {
  alvo: string;
  pedido: string;
  progresso: string;
  veredito: string;
};

/**
 * A tela Metas (`/metas`): o botão "Nova meta"; a lista "Metas em andamento"
 * (as em andamento e as futuras, na ordem de criação); abaixo, o botão
 * "Encerradas (N)", recolhido, que mostra e esconde a lista "Metas
 * encerradas". Sem nenhuma meta, "Nenhuma meta ainda.". A carga que falha
 * avisa num `alert`, acima das listas.
 */
export class PaginaMetas {
  readonly casca: Casca;
  readonly novaMeta: Locator;
  readonly emAndamento: Locator;
  readonly botaoEncerradas: Locator;
  readonly encerradas: Locator;
  readonly vazio: Locator;
  readonly erroDaCarga: Locator;
  readonly dialogo: DialogoMeta;

  private readonly base = `http://localhost:${String(lerPortas().api)}`;

  constructor(readonly page: Page) {
    this.casca = new Casca(page);
    this.novaMeta = page.getByRole("button", { name: "Nova meta", exact: true });
    this.emAndamento = page.getByRole("list", { name: "Metas em andamento", exact: true });
    this.botaoEncerradas = page.getByRole("button", { name: /^Encerradas \(\d+\)$/ });
    this.encerradas = page.getByRole("list", { name: "Metas encerradas", exact: true });
    this.vazio = page.getByText("Nenhuma meta ainda.", { exact: true });
    this.erroDaCarga = page.getByRole("main").getByRole("alert");
    this.dialogo = new DialogoMeta(page);
  }

  /** O cartão pelo nome ("Saúde › Atividade física · 3 vezes por semana"), na lista dada. */
  cartao(nome: string, lista: Locator = this.emAndamento): CartaoMeta {
    return new CartaoMeta(this.page, lista.getByRole("listitem", { name: nome, exact: true }));
  }

  /** Os nomes dos cartões de uma lista, na ordem da tela. */
  async nomesDosCartoes(lista: Locator = this.emAndamento): Promise<string[]> {
    return lista
      .locator(":scope > li")
      .evaluateAll((itens) => itens.map((item) => item.getAttribute("aria-label") ?? ""));
  }

  /**
   * O que cada cartão de uma lista mostra, na ordem da tela. A parte que o
   * cartão não tem (o veredito da meta em andamento) sai vazia.
   */
  async resumos(lista: Locator = this.emAndamento): Promise<ResumoDoCartao[]> {
    const texto = async (parte: Locator): Promise<string> =>
      (await parte.allTextContents()).join("").trim();
    const nomes = await this.nomesDosCartoes(lista);
    const resumos: ResumoDoCartao[] = [];
    for (const nome of nomes) {
      const cartao = this.cartao(nome, lista);
      resumos.push({
        alvo: await texto(cartao.alvo),
        pedido: await texto(cartao.pedido),
        progresso: await texto(cartao.progresso),
        veredito: await texto(cartao.veredito),
      });
    }
    return resumos;
  }

  /** Abre a tela pela URL (com sessão já aberta) e espera o título. */
  async abrir(): Promise<void> {
    await this.casca.abrir("/metas");
    await expect(this.casca.cabecalho.titulo).toHaveText("Metas");
  }

  /** A partir daqui, o `GET /metas` responde 500. */
  async falharACarga(): Promise<void> {
    await this.page.route(
      (url) => url.pathname === "/metas",
      async (rota) => {
        if (rota.request().method() === "GET") {
          await rota.fulfill({ status: 500, json: { codigo: "Erro" } });
          return;
        }
        await rota.fallback();
      },
    );
  }

  /**
   * Arquiva uma categoria raiz do usuário da sessão direto na API (como
   * outra aba faria), sem a tela saber: a árvore que ela carregou continua
   * com a categoria.
   */
  async arquivarNaApi(nome: string): Promise<void> {
    const status = await this.page.evaluate(
      async ({ base, nome }) => {
        const lista = await fetch(`${base}/categorias`, { credentials: "include" });
        const categorias = (await lista.json()) as { id: number; nome: string }[];
        const categoria = categorias.find((c) => c.nome === nome);
        if (categoria === undefined) {
          return 404;
        }
        const res = await fetch(`${base}/categorias/${String(categoria.id)}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ arquivada: true }),
        });
        return res.status;
      },
      { base: this.base, nome },
    );
    expect(status, `arquivar "${nome}" na API`).toBe(200);
  }
}
