import { expect, type Locator, type Page } from "@playwright/test";

import { Grafico } from "./Grafico";

export type NomePeriodo = "Semana" | "Mês" | "Ano" | "Personalizado";
export type NomeUnidade = "Pontos" | "Horas";
export type NomeColuna = "Planejado" | "Até agora" | "Concluído" | "Cumprimento";
export type NomePizza = "Planejado" | "Concluído";

/**
 * Índice de cada coluna de números numa linha (depois da coluna da categoria).
 * Com período encerrado há 3 colunas (sem "Até agora"); com período em aberto,
 * há 4. Índices negativos a partir do fim acham Concluído e Cumprimento nos
 * dois casos.
 */
const INDICE_DA_COLUNA: Record<NomeColuna, number> = {
  Planejado: 0,
  "Até agora": 1,
  Concluído: -2,
  Cumprimento: -1,
};

/**
 * A tela de Análise. O cabeçalho é o da casca (page object `Cabecalho`: Hoje,
 * ‹ › e o título do período); aqui ficam o que é só dela:
 * - o seletor de período no cabeçalho (`button` "Período: Semana", com os
 *   itens Semana, Mês, Ano e Personalizado);
 * - o Personalizado (grupo "Período personalizado"): os campos "De" e "Até"
 *   em dd/mm/aaaa, o seletor de data de cada um e o erro (`alert`);
 * - o alternador Pontos | Horas (`radio` "Pontos" e "Horas");
 * - a tabela "Análise por categoria": uma linha por categoria e por
 *   subcategoria, achada pelo nome do cabeçalho da linha ("Carreira",
 *   "Carreira (geral)", "Concursos", "Total"), com as colunas Planejado,
 *   Concluído e Cumprimento; o detalhe de cada coluna e o de cada
 *   cumprimento ficam no `title`;
 * - o texto do período sem tarefas e o da carga que falhou;
 * - os gráficos (page object `Grafico`): as pizzas do planejado e do
 *   concluído, lado a lado ("Planejado · 4–10 out.", "Concluído · 4–10
 *   out."), e as barras do concluído pelo período ("Concluído por dia ·
 *   4–10 out."), com as fatias e os segmentos clicáveis (`button`) no nível
 *   das categorias;
 * - o detalhe de uma categoria: as pizzas e as barras passam às
 *   subcategorias dela (as marcas viram `img`), "Todas as categorias" volta,
 *   e a linha da categoria na tabela fica marcada (`aria-current`).
 */
export class PaginaAnalise {
  readonly seletorPeriodo: Locator;
  readonly alternador: Locator;
  readonly tabela: Locator;
  readonly vazio: Locator;
  readonly falha: Locator;
  readonly personalizado: Locator;
  readonly de: Locator;
  readonly ate: Locator;
  readonly erro: Locator;
  readonly barras: Grafico;
  readonly todasAsCategorias: Locator;

  constructor(private readonly page: Page) {
    this.seletorPeriodo = page
      .getByRole("banner")
      .getByRole("button", { name: /^Período:/ });
    this.alternador = page.getByRole("radiogroup", { name: "Pontos ou horas" });
    this.tabela = page.getByRole("table", { name: "Análise por categoria" });
    this.vazio = page.getByText("Nenhuma tarefa neste período.", {
      exact: true,
    });
    this.falha = page.getByText("Não foi possível carregar a Análise.", {
      exact: true,
    });
    this.personalizado = page.getByRole("group", {
      name: "Período personalizado",
    });
    this.de = this.personalizado.getByLabel("De", { exact: true });
    this.ate = this.personalizado.getByLabel("Até", { exact: true });
    this.erro = this.personalizado.getByRole("alert");
    const main = page.getByRole("main");
    this.barras = new Grafico(
      main.getByRole("figure", { name: /^Concluído por / }),
    );
    this.todasAsCategorias = main.getByRole("button", {
      name: "Todas as categorias",
      exact: true,
    });
  }

  /** A pizza do planejado ou a do concluído, no painel da Análise. */
  pizza(nome: NomePizza): Grafico {
    return new Grafico(
      this.page
        .getByRole("main")
        .getByRole("figure", { name: new RegExp(`^${nome} · `) }),
    );
  }

  /** Abre o seletor de período, escolhe e confere que o menu fechou. */
  async escolherPeriodo(nome: NomePeriodo): Promise<void> {
    await this.seletorPeriodo.click();
    await this.page.getByRole("menuitemradio", { name: nome }).click();
    await expect(this.page.getByRole("menu")).toHaveCount(0);
  }

  /** O botão do alternador ("Pontos" ou "Horas"). */
  unidade(nome: NomeUnidade): Locator {
    return this.alternador.getByRole("radio", { name: nome, exact: true });
  }

  async mostrar(nome: NomeUnidade): Promise<void> {
    await this.unidade(nome).click();
    await expect(this.unidade(nome)).toHaveAttribute("aria-checked", "true");
  }

  /** O cabeçalho de uma coluna de números ("Planejado · 4–10 out."). */
  coluna(nome: NomeColuna): Locator {
    return this.tabela.getByRole("columnheader", {
      name: new RegExp(`^${nome}`),
    });
  }

  /** A linha cujo cabeçalho tem exatamente este nome. */
  linha(nome: string): Locator {
    return this.tabela.getByRole("row").filter({
      has: this.page.getByRole("rowheader", { name: nome, exact: true }),
    });
  }

  /** O cabeçalho de uma linha (o nome, com a cor na categoria). */
  cabecalhoDaLinha(nome: string): Locator {
    return this.tabela.getByRole("rowheader", { name: nome, exact: true });
  }

  /** A célula de uma coluna de números numa linha. */
  celula(linha: string, coluna: NomeColuna): Locator {
    return this.linha(linha).getByRole("cell").nth(INDICE_DA_COLUNA[coluna]);
  }

  /** Confere os números de uma linha: 3 no período encerrado, 4 no em aberto. */
  async esperarValores(
    linha: string,
    valores:
      | readonly [string, string, string]
      | readonly [string, string, string, string],
  ): Promise<void> {
    await expect(this.linha(linha).getByRole("cell")).toHaveText([...valores]);
  }

  /** Os nomes das linhas, de cima para baixo (categorias, subcategorias e o Total). */
  nomesDasLinhas(): Locator {
    return this.tabela.getByRole("rowheader");
  }

  /** A posição horizontal do nome de uma linha (o recuo das subcategorias). */
  async xDoNome(nome: string): Promise<number> {
    const caixa = await this.cabecalhoDaLinha(nome)
      .getByText(nome, { exact: true })
      .boundingBox();
    if (caixa === null) {
      throw new Error(`o nome da linha "${nome}" não tem caixa`);
    }
    return caixa.x;
  }

  /** A cor computada da amostra de uma linha. */
  async corDaLinha(nome: string): Promise<string> {
    return this.cabecalhoDaLinha(nome)
      .getByTestId("amostra-cor")
      .evaluate((amostra) => getComputedStyle(amostra).backgroundColor);
  }

  /** O seletor de data aberto (popover com o mês, como o do Google). */
  seletor(): Locator {
    return this.page.getByRole("dialog", { name: /^Escolher a data/ });
  }

  /** O dia de hoje no seletor de data aberto (o botão com `aria-current="date"`). */
  hojeNoSeletor(): Locator {
    return this.seletor().locator('[aria-current="date"]');
  }

  /** Abre o seletor de data ao lado do campo "De" (ou "Até"). */
  async abrirSeletor(campo: "De" | "Até"): Promise<void> {
    await this.personalizado
      .getByRole("button", { name: `Escolher a data: ${campo}` })
      .click();
  }
}
