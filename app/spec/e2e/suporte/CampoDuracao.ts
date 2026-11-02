import { expect, type Locator } from "@playwright/test";

/** O aviso embaixo do campo quando o valor digitado não é uma duração válida. */
export const AVISO_DA_DURACAO = "Entre 1 min e 23 h 59.";

/**
 * O campo de duração (fase 56, `shared/ui/CampoDuracao`): um `group` com o
 * nome que quem o usa dá ("Duração"), com duas caixas numéricas, "Horas" e
 * "Minutos", e, embaixo, dentro do mesmo grupo, o aviso quando o valor não
 * vai de 1 min a 23 h 59. Dois campos na mesma janela não se confundem. É o
 * mesmo campo na criação, na página de edição e no Agendar do backlog (e no
 * "Feito em" da fase 58).
 */
export class CampoDuracao {
  readonly grupo: Locator;
  readonly horas: Locator;
  readonly minutos: Locator;
  readonly aviso: Locator;

  /** `onde`: a janela ou a página em que o campo está; `rotulo`: o nome dele. */
  constructor(onde: Locator, rotulo: string) {
    this.grupo = onde.getByRole("group", { name: rotulo, exact: true });
    this.horas = this.grupo.getByRole("spinbutton", { name: "Horas", exact: true });
    this.minutos = this.grupo.getByRole("spinbutton", { name: "Minutos", exact: true });
    this.aviso = this.grupo.getByText(AVISO_DA_DURACAO, { exact: true });
  }

  /** Digita as horas e os minutos ("" deixa a caixa vazia). */
  async preencher(horas: string, minutos: string): Promise<void> {
    await this.horas.fill(horas);
    await this.minutos.fill(minutos);
  }

  /** Confere o que as duas caixas mostram. */
  async conferir(horas: string, minutos: string): Promise<void> {
    await expect(this.horas).toHaveValue(horas);
    await expect(this.minutos).toHaveValue(minutos);
  }
}
