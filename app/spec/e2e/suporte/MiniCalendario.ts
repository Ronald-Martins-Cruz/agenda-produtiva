import type { Locator } from "@playwright/test";

/**
 * O minicalendário da barra lateral. Cada dia é um botão cujo nome é a data
 * por extenso ("terça-feira, 6 de outubro de 2026"); a célula do dia fica
 * `selected` quando ele está no período exibido, e o botão de hoje tem
 * `aria-current="date"`.
 */
export class MiniCalendario {
  readonly regiao: Locator;
  readonly grade: Locator;
  readonly mesAnterior: Locator;
  readonly proximoMes: Locator;
  readonly diasDoPeriodo: Locator;
  readonly hoje: Locator;

  constructor(dentroDe: Locator) {
    this.regiao = dentroDe.getByRole("region", { name: "Minicalendário" });
    this.grade = this.regiao.getByRole("grid");
    this.mesAnterior = this.regiao.getByRole("button", { name: "Mês anterior" });
    this.proximoMes = this.regiao.getByRole("button", { name: "Próximo mês" });
    this.diasDoPeriodo = this.grade.getByRole("gridcell", { selected: true });
    this.hoje = this.grade.locator('[aria-current="date"]');
  }

  /** O botão de um dia, pelo nome completo ("terça-feira, 6 de outubro de 2026"). */
  dia(nome: string): Locator {
    return this.grade.getByRole("button", { name: nome, exact: true });
  }
}
