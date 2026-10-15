import type { Locator, Page } from "@playwright/test";

import type { NomeVisao } from "./Cabecalho";

/**
 * A área principal (landmark `main`): um contêiner por visão (região com o
 * nome da visão) e o cabeçalho das colunas. O nome de cada coluna é a data
 * por extenso no Dia e na Semana ("terça-feira, 6 de outubro de 2026") e o
 * dia da semana no Mês ("terça-feira").
 */
export class AreaPrincipal {
  readonly main: Locator;
  readonly colunas: Locator;
  readonly colunaDeHoje: Locator;

  constructor(page: Page) {
    this.main = page.getByRole("main");
    this.colunas = this.main.getByRole("columnheader");
    this.colunaDeHoje = this.main.locator(
      '[role="columnheader"][aria-current="date"]',
    );
  }

  visao(nome: NomeVisao): Locator {
    return this.main.getByRole("region", { name: nome, exact: true });
  }

  coluna(nome: string): Locator {
    return this.main.getByRole("columnheader", { name: nome, exact: true });
  }

  /**
   * O dia da semana abreviado no cabeçalho da coluna (Dia e Semana): "ter."
   * (em maiúsculas pelo CSS), as três primeiras letras do nome e o ponto.
   */
  nomeDoDia(nome: string): Locator {
    return this.coluna(nome).getByText(`${nome.slice(0, 3)}.`, {
      exact: true,
    });
  }

  /** O número do dia no cabeçalho da coluna (Dia e Semana), que abre o Dia. */
  numeroDoDia(nome: string): Locator {
    return this.coluna(nome).getByRole("button", {
      name: `Abrir o dia ${nome}`,
      exact: true,
    });
  }
}
