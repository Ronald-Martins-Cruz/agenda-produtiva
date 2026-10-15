import type { Locator, Page } from "@playwright/test";

/**
 * A produtividade na tela:
 * - o indicador do cabeçalho (`status` "Produtividade do período"), com o
 *   percentual como texto ("78%" ou "—") e a dica ("18 de 23 pontos") no
 *   `title`, na Agenda e na Análise;
 * - o painel "Produtividade" da gaveta, na Agenda (região recolhível): o
 *   percentual, a barra (`progressbar`) e "18 de 23 pontos" do período
 *   exibido (grupo "Período exibido"). A calculadora de período saiu dele na
 *   fase 30 e virou o Personalizado da Análise (page object `PaginaAnalise`);
 * - o % de cada dia (`img` "Produtividade do dia: 80%"), dentro do
 *   `columnheader` (Dia e Semana, só nos dias antes de hoje) ou da célula
 *   (Mês, até hoje);
 * - a carga planejada de cada dia (`img` "Planejado do dia: 10 pts · 30 min",
 *   o detalhe no `title`), dentro do `columnheader` do Dia e da Semana, de
 *   hoje em diante (fase 36). Os pontos e as horas são duas partes, que
 *   quebram em duas linhas quando a coluna é estreita.
 */
export class Produtividade {
  readonly indicador: Locator;
  readonly painel: Locator;
  readonly alternarPainel: Locator;
  readonly percentualDoPainel: Locator;
  readonly barra: Locator;
  readonly pontosDoPainel: Locator;

  constructor(page: Page) {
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
  }

  /** O % de um dia dentro de `onde` (cabeçalho da coluna ou célula do Mês). */
  doDia(onde: Locator): Locator {
    return onde.getByRole("img", { name: /^Produtividade do dia/ });
  }

  /** A carga planejada de um dia dentro de `onde` (o cabeçalho da coluna). */
  planejadoDoDia(onde: Locator): Locator {
    return onde.getByRole("img", { name: /^Planejado do dia/ });
  }

  /** Uma parte da carga ("10 pts" ou "30 min"), pelo texto. */
  parteDoPlanejado(planejado: Locator, texto: string): Locator {
    return planejado.getByText(texto, { exact: true });
  }

  /** A opacidade computada (1 = sem esmaecer). */
  async opacidade(elemento: Locator): Promise<number> {
    return elemento.evaluate((el) => Number(getComputedStyle(el).opacity));
  }
}
