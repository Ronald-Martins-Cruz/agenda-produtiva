import type { Locator, Page } from "@playwright/test";

import { CampoCategoria, CATEGORIA_PADRAO_DOS_TESTES } from "./CampoCategoria";
import { CampoDuracao } from "./CampoDuracao";

/** O que aparece ao lado do término que atravessa a meia-noite. */
export const TEXTO_DIA_SEGUINTE = "(dia seguinte)";
/** O aviso embaixo do par de horas quando o término é igual ao início. */
export const AVISO_DO_TERMINO = "O término precisa ser diferente do início.";

/** O aviso embaixo do peso quando o valor digitado não é válido. */
export const AVISO_DO_PESO = "Informe um número maior que 0, com até 3 casas decimais.";

/**
 * O popover rápido de criação (`dialog` "Nova tarefa"), aberto por um clique
 * num horário vazio (Dia e Semana) ou na faixa "dia inteiro": os campos
 * "Título", "Data" (`AAAA-MM-DD`, campo de data), "Início" e "Término"
 * (`HH:mm`, campos de hora; somem com "Dia inteiro"), a caixa "Dia inteiro",
 * a "Duração" (`CampoDuracao`, só com "Dia inteiro", fase 56), "Repetição",
 * "Categoria" (`CampoCategoria`, fase 27), "Peso" (decimal positivo, sem
 * limite superior) e "Descrição" (Markdown), e o botão "Salvar". Ao lado do
 * término, "(dia seguinte)" quando ele atravessa a meia-noite; embaixo, o
 * aviso do término igual ao início. No compacto (o celular), é a folha que
 * sobe pela base, com o mesmo nome e os mesmos campos.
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
  /** A duração da de dia inteiro (fase 56). */
  readonly duracao: CampoDuracao;
  readonly repeticao: Locator;
  readonly categoria: CampoCategoria;
  readonly peso: Locator;
  readonly avisoDoPeso: Locator;
  readonly descricao: Locator;
  readonly visualizarDescricao: Locator;
  readonly escreverDescricao: Locator;
  readonly salvar: Locator;
  /** "Mais opções": leva à página completa com o que foi digitado (fase 13). */
  readonly maisOpcoes: Locator;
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
    this.duracao = new CampoDuracao(this.dialogo, "Duração");
    this.repeticao = this.dialogo.getByRole("combobox", {
      name: "Repetição",
      exact: true,
    });
    this.categoria = new CampoCategoria(page, this.dialogo);
    this.peso = this.dialogo.getByRole("textbox", { name: "Peso", exact: true });
    this.avisoDoPeso = this.dialogo.getByText(AVISO_DO_PESO, { exact: true });
    this.descricao = this.dialogo.getByRole("textbox", {
      name: "Descrição",
      exact: true,
    });
    this.visualizarDescricao = this.dialogo.getByRole("button", {
      name: "Visualizar",
      exact: true,
    });
    this.escreverDescricao = this.dialogo.getByRole("button", {
      name: "Escrever",
      exact: true,
    });
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar", exact: true });
    this.maisOpcoes = this.dialogo.getByRole("button", {
      name: "Mais opções",
      exact: true,
    });
    this.erro = this.dialogo.getByRole("alert");
  }

  /** Os textos das opções do seletor de repetição, na ordem. */
  async opcoesDeRepeticao(): Promise<string[]> {
    return this.repeticao.getByRole("option").allTextContents();
  }

  /** Escolhe uma opção do seletor de repetição pelo texto. */
  async escolherRepeticao(texto: string): Promise<void> {
    await this.repeticao.selectOption({ label: texto });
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
