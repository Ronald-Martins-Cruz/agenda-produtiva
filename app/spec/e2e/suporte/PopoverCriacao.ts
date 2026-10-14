import type { Locator, Page } from "@playwright/test";

import { CampoCategoria, CATEGORIA_PADRAO_DOS_TESTES } from "./CampoCategoria";

/** O que aparece ao lado do término que atravessa a meia-noite. */
export const TEXTO_DIA_SEGUINTE = "(dia seguinte)";
/** O aviso embaixo do par de horas quando o término é igual ao início. */
export const AVISO_DO_TERMINO = "O término precisa ser diferente do início.";

/**
 * O popover rápido de criação (`dialog` "Nova tarefa"), aberto por um clique
 * num horário vazio (Dia e Semana), na faixa "dia inteiro" ou num dia (Mês): os campos
 * "Título", "Data" (`AAAA-MM-DD`, campo de data), "Início" e "Término"
 * (`HH:mm`, campos de hora; somem com "Dia inteiro"), a caixa "Dia inteiro",
 * "Categoria" (`CampoCategoria`, fase 27), "Peso" (1 a 10) e "Descrição", e o
 * botão "Salvar". Ao lado do término, "(dia seguinte)" quando ele atravessa a
 * meia-noite; embaixo, o aviso do término igual ao início.
 */
export class PopoverCriacao {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly data: Locator;
  readonly inicio: Locator;
  readonly termino: Locator;
  readonly diaSeguinte: Locator;
  readonly avisoDoTermino: Locator;
  readonly diaInteiro: Locator;
  readonly categoria: CampoCategoria;
  readonly peso: Locator;
  readonly descricao: Locator;
  readonly salvar: Locator;
  readonly erro: Locator;

  constructor(page: Page) {
    this.dialogo = page.getByRole("dialog", { name: "Nova tarefa", exact: true });
    this.titulo = this.dialogo.getByRole("textbox", { name: "Título", exact: true });
    this.data = this.dialogo.getByLabel("Data", { exact: true });
    this.inicio = this.dialogo.getByLabel("Início", { exact: true });
    this.termino = this.dialogo.getByLabel("Término", { exact: true });
    this.diaSeguinte = this.dialogo.getByText(TEXTO_DIA_SEGUINTE, { exact: true });
    this.avisoDoTermino = this.dialogo.getByText(AVISO_DO_TERMINO, { exact: true });
    this.diaInteiro = this.dialogo.getByRole("checkbox", {
      name: "Dia inteiro",
      exact: true,
    });
    this.categoria = new CampoCategoria(page, this.dialogo);
    this.peso = this.dialogo.getByRole("combobox", { name: "Peso", exact: true });
    this.descricao = this.dialogo.getByRole("textbox", {
      name: "Descrição",
      exact: true,
    });
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar", exact: true });
    this.erro = this.dialogo.getByRole("alert");
  }

  /** Escolhe a categoria padrão dos testes (`CATEGORIA_PADRAO_DOS_TESTES`). */
  async escolherCategoriaPadrao(): Promise<void> {
    await this.categoria.escolher(CATEGORIA_PADRAO_DOS_TESTES);
  }

  /** Preenche o título, escolhe a categoria padrão dos testes e salva. */
  async criar(titulo: string): Promise<void> {
    await this.titulo.fill(titulo);
    await this.escolherCategoriaPadrao();
    await this.salvar.click();
  }
}
