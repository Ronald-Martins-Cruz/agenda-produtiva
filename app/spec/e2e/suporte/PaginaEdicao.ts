import { expect, type Locator, type Page } from "@playwright/test";

import { CampoCategoria, CATEGORIA_PADRAO_DOS_TESTES } from "./CampoCategoria";
import { CampoDuracao } from "./CampoDuracao";
import { AVISO_DO_TERMINO, TEXTO_DIA_SEGUINTE } from "./PopoverCriacao";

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
 * - "Data" (`AAAA-MM-DD`), "Início" e "Término" (`HH:mm`; somem com "Dia
 *   inteiro", com "(dia seguinte)" e o aviso do término igual ao início, como
 *   no popover rápido) e a caixa "Dia inteiro"; com ela, a "Duração"
 *   (`CampoDuracao`, fase 56); na concluída com duração, o "Feito em" (o
 *   mesmo campo, fase 58);
 * - "Repetição": um seletor cujas opções são os textos dos atalhos, na ordem
 *   do design §3 ("Não se repete", "Diariamente", "Semanal: cada
 *   terça-feira"… "Personalizar…"); o valor de cada opção é o próprio texto,
 *   então `toHaveValue` confere o que aparece selecionado;
 * - "Categoria" (`CampoCategoria`, fase 27; a arquivada aparece com
 *   "(arquivada)"), "Peso" (1 a 10) e "Descrição".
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
  readonly inicio: Locator;
  readonly termino: Locator;
  readonly diaSeguinte: Locator;
  readonly avisoDoTermino: Locator;
  readonly diaInteiro: Locator;
  /** A duração da de dia inteiro (fase 56). */
  readonly duracao: CampoDuracao;
  /** O tempo feito, na concluída com duração (fase 58). */
  readonly feitoEm: CampoDuracao;
  readonly repeticao: Locator;
  readonly categoria: CampoCategoria;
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
    this.inicio = this.pagina.getByLabel("Início", { exact: true });
    this.termino = this.pagina.getByLabel("Término", { exact: true });
    this.diaSeguinte = this.pagina.getByText(TEXTO_DIA_SEGUINTE, { exact: true });
    this.avisoDoTermino = this.pagina.getByText(AVISO_DO_TERMINO, { exact: true });
    this.diaInteiro = this.pagina.getByRole("checkbox", {
      name: "Dia inteiro",
      exact: true,
    });
    this.duracao = new CampoDuracao(this.pagina, "Duração");
    this.feitoEm = new CampoDuracao(this.pagina, "Feito em");
    this.repeticao = this.pagina.getByRole("combobox", {
      name: "Repetição",
      exact: true,
    });
    this.categoria = new CampoCategoria(page, this.pagina);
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

  /**
   * Escolhe a categoria padrão dos testes (`CATEGORIA_PADRAO_DOS_TESTES`): a
   * tarefa nova só salva com uma.
   */
  async escolherCategoriaPadrao(): Promise<void> {
    await this.categoria.escolher(CATEGORIA_PADRAO_DOS_TESTES);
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
