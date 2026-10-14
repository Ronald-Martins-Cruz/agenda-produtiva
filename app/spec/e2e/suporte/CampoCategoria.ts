import { expect, type Locator, type Page } from "@playwright/test";

/** O que o campo mostra enquanto não há categoria escolhida. */
export const ESCOLHA_A_CATEGORIA = "Escolha a categoria";

/**
 * A categoria que os cenários que não falam de categoria escolhem (o
 * `criar(titulo)` do popover e o `escolherCategoriaPadrao()` da página). É
 * uma das sete em que a massa põe tarefa do usuário 1: o `categorias.spec.ts`
 * exclui Carreira (e as filhas) e Sono esperando sucesso.
 */
export const CATEGORIA_PADRAO_DOS_TESTES = "Saúde › Alimentação";

/**
 * O campo "Categoria" do popover rápido e da página de edição (fase 27): uma
 * caixa de combinação (`combobox` "Categoria") que mostra o caminho da
 * categoria escolhida ("Saúde › Sono"), ou "Escolha a categoria". O clique
 * abre a lista (`listbox` "Categorias", uma `option` por categoria ativa, com
 * o caminho) com o filtro em cima (`combobox` "Filtrar categorias"). A lista
 * abre fora do popover e da página (num portal), por isso é procurada na
 * página inteira.
 */
export class CampoCategoria {
  readonly campo: Locator;
  readonly filtro: Locator;
  readonly lista: Locator;
  readonly opcoes: Locator;

  constructor(page: Page, onde: Locator) {
    this.campo = onde.getByRole("combobox", { name: "Categoria", exact: true });
    this.filtro = page.getByRole("combobox", { name: "Filtrar categorias", exact: true });
    this.lista = page.getByRole("listbox", { name: "Categorias", exact: true });
    this.opcoes = this.lista.getByRole("option");
  }

  /** A opção da lista aberta com o caminho. */
  opcao(caminho: string): Locator {
    return this.lista.getByRole("option", { name: caminho, exact: true });
  }

  /** A cor computada da amostra de uma opção da lista aberta (`rgb(...)`). */
  async corDaOpcao(caminho: string): Promise<string> {
    return this.opcao(caminho)
      .getByTestId("amostra-cor")
      .evaluate((amostra) => getComputedStyle(amostra).backgroundColor);
  }

  /** Abre a lista (se ainda não está aberta). */
  async abrir(): Promise<void> {
    if ((await this.lista.count()) === 0) {
      await this.campo.click();
    }
    await expect(this.lista).toBeVisible();
  }

  /** Abre a lista e digita no filtro. */
  async filtrar(texto: string): Promise<void> {
    await this.abrir();
    await this.filtro.fill(texto);
  }

  /** Escolhe a categoria pelo caminho, com um clique, e espera a lista fechar. */
  async escolher(caminho: string): Promise<void> {
    await this.abrir();
    await this.opcao(caminho).click();
    await expect(this.lista).toHaveCount(0);
    await expect(this.campo).toHaveText(caminho);
  }
}
