import { expect, type Locator, type Page } from "@playwright/test";

export type Unidade = "dia" | "semana" | "mês" | "ano";
export type NomeDia =
  | "domingo"
  | "segunda-feira"
  | "terça-feira"
  | "quarta-feira"
  | "quinta-feira"
  | "sexta-feira"
  | "sábado";

/**
 * O diálogo "Repetição personalizada" (modal), aberto pela opção
 * "Personalizar…" do seletor de repetição, no molde do Google:
 * - "Repetir a cada" (número) e a "Unidade" ("dia", "semana", "mês" ou
 *   "ano", no plural quando o número passa de 1);
 * - na semana, um botão por dia ("domingo" a "sábado", com a inicial à
 *   vista), pressionado (`aria-pressed`) quando o dia está escolhido;
 * - no mês, o seletor "Dia do mês" ("Mensal no dia 6", "Mensal na primeira
 *   terça-feira", "Mensal na última terça-feira");
 * - "Termina": as opções `radio` "Nunca", "Em" (com a "Data do término") e
 *   "Após" (com o número de "Ocorrências");
 * - "Cancelar" e "Concluir" (desabilitado enquanto a regra é inválida).
 */
export class DialogoPersonalizar {
  readonly dialogo: Locator;
  readonly intervalo: Locator;
  readonly unidade: Locator;
  readonly diaDoMes: Locator;
  readonly nunca: Locator;
  readonly em: Locator;
  readonly dataDoTermino: Locator;
  readonly apos: Locator;
  readonly ocorrencias: Locator;
  readonly concluir: Locator;
  readonly cancelar: Locator;

  constructor(page: Page) {
    this.dialogo = page.getByRole("dialog", {
      name: "Repetição personalizada",
      exact: true,
    });
    this.intervalo = this.dialogo.getByRole("spinbutton", {
      name: "Repetir a cada",
      exact: true,
    });
    this.unidade = this.dialogo.getByRole("combobox", {
      name: "Unidade",
      exact: true,
    });
    this.diaDoMes = this.dialogo.getByRole("combobox", {
      name: "Dia do mês",
      exact: true,
    });
    this.nunca = this.dialogo.getByRole("radio", { name: "Nunca", exact: true });
    this.em = this.dialogo.getByRole("radio", { name: "Em", exact: true });
    this.dataDoTermino = this.dialogo.getByLabel("Data do término", {
      exact: true,
    });
    this.apos = this.dialogo.getByRole("radio", { name: "Após", exact: true });
    this.ocorrencias = this.dialogo.getByRole("spinbutton", {
      name: "Ocorrências",
      exact: true,
    });
    this.concluir = this.dialogo.getByRole("button", {
      name: "Concluir",
      exact: true,
    });
    this.cancelar = this.dialogo.getByRole("button", {
      name: "Cancelar",
      exact: true,
    });
  }

  /** O botão de um dia da semana. */
  dia(nome: NomeDia): Locator {
    return this.dialogo.getByRole("button", { name: nome, exact: true });
  }

  /** Escolhe a unidade pelo texto que aparece ("semana", "semanas"…). */
  async escolherUnidade(texto: string): Promise<void> {
    await this.unidade.selectOption({ label: texto });
  }

  /** Confirma e espera o diálogo sumir (ver `DialogoEscopo.escolher`). */
  async concluirEFechar(): Promise<void> {
    await this.concluir.click();
    await expect(this.dialogo).toHaveCount(0);
  }
}
