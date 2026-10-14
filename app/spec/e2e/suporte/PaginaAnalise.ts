import { expect, type Locator, type Page } from "@playwright/test";

export type NomePeriodo = "Semana" | "Mês" | "Ano" | "Personalizado";
export type NomeUnidade = "Pontos" | "Horas";
export type NomeColuna = "Planejado" | "Concluído" | "Cumprimento";

/** A ordem das colunas de números na tabela (depois da coluna da categoria). */
const COLUNAS: readonly NomeColuna[] = ["Planejado", "Concluído", "Cumprimento"];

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
 * - o texto do período sem tarefas e o da carga que falhou.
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
    return this.linha(linha).getByRole("cell").nth(COLUNAS.indexOf(coluna));
  }

  /** Confere os três números de uma linha: planejado, concluído e cumprimento. */
  async esperarValores(
    linha: string,
    valores: readonly [string, string, string],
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
