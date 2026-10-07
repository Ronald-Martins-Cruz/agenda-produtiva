import type { Locator, Page } from "@playwright/test";

/** Retângulo de um elemento na página, em px (o `boundingBox` do Playwright). */
export type Caixa = { x: number; y: number; width: number; height: number };

const NOME_MAIS = /^\+\d+ mais$/;
const NOME_EXPANDIR = "Expandir a faixa de dia inteiro";
const NOME_RECOLHER = "Recolher a faixa de dia inteiro";
/** Qualquer botão da grade que não é tarefa: o "+N mais" e o de expandir ou recolher a faixa. */
const NAO_E_TAREFA = new RegExp(
  `^(?!(${NOME_MAIS.source.slice(1, -1)}|${NOME_EXPANDIR}|${NOME_RECOLHER})$)`,
);

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A grade de horários do Dia e da Semana, dentro da área principal:
 * - a faixa "dia inteiro" (grupo "Dia inteiro"), com uma célula por dia
 *   ("Dia inteiro, terça-feira, 6 de outubro de 2026");
 * - a calha das horas (grupo "Horas", rótulos "01:00" a "23:00");
 * - uma coluna por dia ("Horários de terça-feira, 6 de outubro de 2026");
 * - as tarefas, botões com o nome "título[, hora][, concluída]";
 * - a linha da hora atual ("Hora atual, 10:00").
 *
 * Os dias são passados pela data por extenso, como no cabeçalho das colunas.
 */
export class GradeHorarios {
  readonly main: Locator;
  readonly faixa: Locator;
  readonly horas: Locator;
  readonly colunas: Locator;
  readonly linhaDaHoraAtual: Locator;
  readonly expandirFaixa: Locator;
  readonly recolherFaixa: Locator;

  constructor(page: Page) {
    this.main = page.getByRole("main");
    this.faixa = this.main.getByRole("group", {
      name: "Dia inteiro",
      exact: true,
    });
    this.horas = this.main.getByRole("group", { name: "Horas", exact: true });
    this.colunas = this.main.getByRole("group", { name: /^Horários de / });
    this.linhaDaHoraAtual = this.main.getByRole("img", {
      name: /^Hora atual/,
    });
    this.expandirFaixa = this.faixa.getByRole("button", {
      name: NOME_EXPANDIR,
      exact: true,
    });
    this.recolherFaixa = this.faixa.getByRole("button", {
      name: NOME_RECOLHER,
      exact: true,
    });
  }

  /** A célula da faixa "dia inteiro" de um dia. */
  diaInteiro(dia: string): Locator {
    return this.faixa.getByRole("group", {
      name: `Dia inteiro, ${dia}`,
      exact: true,
    });
  }

  /** A coluna de horários de um dia (o alvo do arraste da fase 14). */
  coluna(dia: string): Locator {
    return this.main.getByRole("group", {
      name: `Horários de ${dia}`,
      exact: true,
    });
  }

  /** O rótulo de uma hora na calha ("10:00"). */
  rotuloDaHora(hora: string): Locator {
    return this.horas.getByText(hora, { exact: true });
  }

  /** As tarefas com um título, dentro de `onde` (célula, coluna ou a área). */
  tarefa(onde: Locator, titulo: string): Locator {
    return onde.getByRole("button", {
      name: new RegExp(`^${escaparRegex(titulo)}(, |$)`),
    });
  }

  /**
   * Todas as tarefas dentro de `onde`, em qualquer estado da faixa: sem o
   * "+N mais" e sem o botão de expandir ou recolher.
   */
  tarefasEm(onde: Locator): Locator {
    return onde.getByRole("button", { name: NAO_E_TAREFA });
  }

  /** O "+N mais" de uma célula da faixa. */
  mais(onde: Locator): Locator {
    return onde.getByRole("button", { name: NOME_MAIS });
  }

  async caixa(elemento: Locator): Promise<Caixa> {
    const caixa = await elemento.boundingBox();
    if (caixa === null) {
      throw new Error("O elemento não está visível na página.");
    }
    return caixa;
  }

  /** O traço do texto (`text-decoration-line`) computado no elemento. */
  async traco(elemento: Locator): Promise<string> {
    return elemento.evaluate((el) => getComputedStyle(el).textDecorationLine);
  }

  /**
   * Se algum texto dentro do elemento está cortado com reticências: um
   * descendente com `text-overflow: ellipsis` mais largo do que cabe.
   */
  async textoCortado(elemento: Locator): Promise<boolean> {
    return elemento.evaluate((el) =>
      [el, ...Array.from(el.querySelectorAll("*"))].some(
        (no) =>
          getComputedStyle(no).textOverflow === "ellipsis" &&
          no.scrollWidth > no.clientWidth,
      ),
    );
  }
}
