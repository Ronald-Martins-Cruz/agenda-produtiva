import { expect, type Locator, type Page } from "@playwright/test";

/** O texto da opção do seletor de repetição que abre o diálogo "Repetição personalizada". */
export const PERSONALIZAR = "Personalizar…";
/** O texto da opção do seletor de repetição de uma tarefa avulsa. */
export const NAO_SE_REPETE = "Não se repete";

/**
 * A página de edição (`/tarefas/:id/editar`, com `?data=` numa ocorrência de
 * série) e a de criação completa (`/tarefas/nova`, o "Mais opções" do
 * popover rápido), no molde da página "Mais opções" do Google. É o
 * `main` da página, com o nome "Editar tarefa" ou "Nova tarefa":
 * - no topo, "Fechar" (o ×), o "Título" e "Salvar";
 * - "Data" (`AAAA-MM-DD`), "Hora" (`HH:mm`; some com "Dia inteiro") e a
 *   caixa "Dia inteiro";
 * - "Repetição": um seletor cujas opções são os textos dos atalhos, na ordem
 *   do design §3 ("Não se repete", "Diariamente", "Semanal: cada
 *   terça-feira"… "Personalizar…"); o valor de cada opção é o próprio texto,
 *   então `toHaveValue` confere o que aparece selecionado;
 * - "Peso" (1 a 10) e "Descrição".
 *
 * Sair com mudança não salva (o "Fechar", ou o voltar do navegador) abre o
 * diálogo "Descartar alterações não salvas?", com "Continuar editando" e
 * "Descartar".
 */
export class PaginaEdicao {
  readonly pagina: Locator;
  readonly fechar: Locator;
  readonly titulo: Locator;
  readonly salvar: Locator;
  readonly data: Locator;
  readonly hora: Locator;
  readonly diaInteiro: Locator;
  readonly repeticao: Locator;
  readonly peso: Locator;
  readonly descricao: Locator;
  readonly erro: Locator;
  readonly descartar: Locator;
  readonly continuarEditando: Locator;
  readonly dialogoDescartar: Locator;

  constructor(readonly page: Page) {
    this.pagina = page.getByRole("main", { name: /^(Editar|Nova) tarefa$/ });
    this.fechar = this.pagina.getByRole("button", { name: "Fechar", exact: true });
    this.titulo = this.pagina.getByRole("textbox", { name: "Título", exact: true });
    this.salvar = this.pagina.getByRole("button", { name: "Salvar", exact: true });
    this.data = this.pagina.getByLabel("Data", { exact: true });
    this.hora = this.pagina.getByLabel("Hora", { exact: true });
    this.diaInteiro = this.pagina.getByRole("checkbox", {
      name: "Dia inteiro",
      exact: true,
    });
    this.repeticao = this.pagina.getByRole("combobox", {
      name: "Repetição",
      exact: true,
    });
    this.peso = this.pagina.getByRole("combobox", { name: "Peso", exact: true });
    this.descricao = this.pagina.getByRole("textbox", {
      name: "Descrição",
      exact: true,
    });
    this.erro = this.pagina.getByRole("alert");
    this.dialogoDescartar = page.getByRole("dialog", {
      name: "Descartar alterações não salvas?",
      exact: true,
    });
    this.descartar = this.dialogoDescartar.getByRole("button", {
      name: "Descartar",
      exact: true,
    });
    this.continuarEditando = this.dialogoDescartar.getByRole("button", {
      name: "Continuar editando",
      exact: true,
    });
  }

  /** Espera a página carregada (o título já preenchido com o da tarefa, se houver). */
  async esperar(): Promise<void> {
    await expect(this.titulo).toBeVisible();
  }

  /** Os textos das opções do seletor de repetição, na ordem. */
  async opcoesDeRepeticao(): Promise<string[]> {
    return this.repeticao.getByRole("option").allTextContents();
  }

  /** Escolhe uma opção do seletor de repetição pelo texto. */
  async escolherRepeticao(texto: string): Promise<void> {
    await this.repeticao.selectOption({ label: texto });
  }
}
