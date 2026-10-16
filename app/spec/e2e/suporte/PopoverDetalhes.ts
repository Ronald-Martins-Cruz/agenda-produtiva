import type { Locator, Page } from "@playwright/test";

/**
 * O popover de detalhes de uma tarefa (`dialog` "Detalhes da tarefa"),
 * aberto pelo clique numa tarefa da grade: o título (`heading`), a data e o
 * horário ("quarta-feira, 7 de outubro · 15:30 – 16:30", ou "… · 23:00 –
 * 07:00 (dia seguinte)"), a repetição em texto, o peso
 * ("Peso 7"), a categoria pelo caminho ("FAR › Habilidades sociais", com o
 * quadradinho da cor, `amostraDaCategoria`) e a descrição, cada um numa
 * linha de texto; e as ações "Editar
 * tarefa", "Excluir tarefa", "Fechar" e "Marcar como concluída" (ou "Marcar
 * como não concluída"). Ao lado da conclusão, "Não fiz" na pendente e na
 * concluída; a "Não fiz" diz "Não fiz" numa linha e tem "Desmarcar 'Não
 * fiz'" (fase 34).
 */
export class PopoverDetalhes {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly concluir: Locator;
  readonly desmarcar: Locator;
  readonly editar: Locator;
  readonly excluir: Locator;
  readonly fechar: Locator;
  readonly erro: Locator;
  /** O quadradinho da cor, na linha da categoria. */
  readonly amostraDaCategoria: Locator;
  /** "Não fiz", na pendente e na concluída. */
  readonly naoFiz: Locator;
  /** "Desmarcar 'Não fiz'", na "Não fiz". */
  readonly desmarcarNaoFiz: Locator;
  /**
   * O quadradinho ao lado do título, na cor da tarefa (cheio; vazado na
   * "Não fiz"). Decorativo, sem papel: por `data-testid`.
   */
  readonly quadradinhoDaTarefa: Locator;
  /** O ✕ da linha "Não fiz", na "Não fiz". Decorativo: por `data-testid`. */
  readonly marcaNaoFiz: Locator;

  constructor(page: Page) {
    this.dialogo = page.getByRole("dialog", {
      name: "Detalhes da tarefa",
      exact: true,
    });
    this.titulo = this.dialogo.getByRole("heading");
    this.concluir = this.dialogo.getByRole("button", {
      name: "Marcar como concluída",
      exact: true,
    });
    this.desmarcar = this.dialogo.getByRole("button", {
      name: "Marcar como não concluída",
      exact: true,
    });
    this.editar = this.dialogo.getByRole("button", {
      name: "Editar tarefa",
      exact: true,
    });
    this.excluir = this.dialogo.getByRole("button", {
      name: "Excluir tarefa",
      exact: true,
    });
    this.fechar = this.dialogo.getByRole("button", { name: "Fechar", exact: true });
    this.erro = this.dialogo.getByRole("alert");
    this.amostraDaCategoria = this.dialogo.getByTestId("amostra-cor");
    this.naoFiz = this.dialogo.getByRole("button", {
      name: "Não fiz",
      exact: true,
    });
    this.desmarcarNaoFiz = this.dialogo.getByRole("button", {
      name: "Desmarcar 'Não fiz'",
      exact: true,
    });
    this.quadradinhoDaTarefa = this.dialogo.getByTestId("cor-da-tarefa");
    this.marcaNaoFiz = this.dialogo.getByTestId("marca-nao-fiz");
  }

  /** Uma linha de texto do popover, pelo texto inteiro. */
  texto(texto: string): Locator {
    return this.dialogo.getByText(texto, { exact: true });
  }
}
