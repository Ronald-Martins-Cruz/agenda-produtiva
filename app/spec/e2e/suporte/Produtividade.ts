import type { Locator, Page } from "@playwright/test";

/**
 * A produtividade na tela:
 * - o indicador do cabeçalho (`status` "Produtividade do período"), com o
 *   percentual como texto ("78%" ou "—") e a dica ("18 de 23 pontos") no
 *   `title`;
 * - o painel "Produtividade" da gaveta, na Agenda (região recolhível): o
 *   percentual, a barra (`progressbar`) e "18 de 23 pontos" do período
 *   exibido (grupo "Período exibido"), e a calculadora do período
 *   personalizado (grupo "Período personalizado", com os campos "De" e "Até"
 *   em dd/mm/aaaa, o resultado e o erro);
 * - o % de cada dia (`img` "Produtividade do dia: 80%"), dentro do
 *   `columnheader` (Dia e Semana) ou da célula (Mês).
 */
export class Produtividade {
  readonly indicador: Locator;
  readonly painel: Locator;
  readonly alternarPainel: Locator;
  readonly percentualDoPainel: Locator;
  readonly barra: Locator;
  readonly pontosDoPainel: Locator;
  readonly calculadora: Locator;
  readonly de: Locator;
  readonly ate: Locator;
  readonly resultado: Locator;
  readonly pontosDoResultado: Locator;
  readonly erro: Locator;

  constructor(private readonly page: Page) {
    this.indicador = page
      .getByRole("banner")
      .getByRole("status", { name: "Produtividade do período" });
    this.painel = page
      .getByRole("navigation", { name: "Gaveta de navegação" })
      .getByRole("region", { name: "Produtividade", exact: true });
    this.alternarPainel = this.painel.getByRole("button", {
      name: "Produtividade",
      exact: true,
    });
    const exibido = this.painel.getByRole("group", {
      name: "Período exibido",
    });
    this.percentualDoPainel = exibido.getByRole("status", {
      name: "Produtividade do período",
    });
    this.barra = exibido.getByRole("progressbar");
    this.pontosDoPainel = exibido.getByText(/ pontos?$/);
    this.calculadora = this.painel.getByRole("group", {
      name: "Período personalizado",
    });
    this.de = this.calculadora.getByLabel("De", { exact: true });
    this.ate = this.calculadora.getByLabel("Até", { exact: true });
    this.resultado = this.calculadora.getByRole("status", {
      name: "Resultado do período personalizado",
    });
    this.pontosDoResultado = this.calculadora.getByText(/ pontos?$/);
    this.erro = this.calculadora.getByRole("alert");
  }

  /** O % de um dia dentro de `onde` (cabeçalho da coluna ou célula do Mês). */
  doDia(onde: Locator): Locator {
    return onde.getByRole("img", { name: /^Produtividade do dia/ });
  }

  /** O seletor de data (popover com o mês, como o do Google). */
  seletor(): Locator {
    return this.page.getByRole("dialog", { name: /^Escolher a data/ });
  }

  /** O dia de hoje no seletor de data aberto (o botão com `aria-current="date"`). */
  hojeNoSeletor(): Locator {
    return this.seletor().locator('[aria-current="date"]');
  }

  /** Abre o seletor de data ao lado do campo "De" (ou "Até"). */
  async abrirSeletor(campo: "De" | "Até"): Promise<void> {
    await this.calculadora
      .getByRole("button", { name: `Escolher a data: ${campo}` })
      .click();
  }

  /** A opacidade computada (1 = sem esmaecer). */
  async opacidade(elemento: Locator): Promise<number> {
    return elemento.evaluate((el) => Number(getComputedStyle(el).opacity));
  }
}
