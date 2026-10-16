import type { Locator, Page } from "@playwright/test";

import {
  alternadorDa,
  iconeConcluidaDa,
  iconePendenteDa,
  NOMES_DO_ALTERNADOR,
} from "./alternador";
import { contraste } from "./cor";

/** Retângulo de um elemento na página, em px (o `boundingBox` do Playwright). */
export type Caixa = { x: number; y: number; width: number; height: number };

const NOME_MAIS = /^\+\d+ mais$/;
/**
 * Qualquer botão da célula ou do popover que não é tarefa: o "+N mais", o
 * número do dia, o Fechar e o ícone que alterna a situação, dentro da tarefa.
 */
const NAO_E_TAREFA = new RegExp(
  `^(?!(${NOME_MAIS.source.slice(1, -1)}|Abrir o dia .*|Fechar|${NOMES_DO_ALTERNADOR.join("|")})$)`,
);

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A grade da visão Mês, dentro da área principal:
 * - o grupo "Dias do mês", com uma célula por dia, de domingo a sábado, em 5
 *   ou 6 semanas;
 * - cada célula é um grupo com o nome da data por extenso ("segunda-feira, 12
 *   de outubro de 2026") e `data-data="2026-10-12"`; a de hoje tem
 *   `aria-current="date"`;
 * - o número do dia é o botão "Abrir o dia <data por extenso>";
 * - as tarefas são botões com o nome "título[, hora][, concluída | não feita]";
 *   a sem hora tem dentro o ícone que alterna a situação (outro botão);
 * - o "+N mais" abre o popover do dia (um `dialog` com o nome da data por
 *   extenso), com todas as tarefas do dia e o botão "Fechar".
 *
 * Os dias são passados pela data por extenso.
 */
export class GradeMensal {
  readonly main: Locator;
  readonly grade: Locator;
  readonly celulas: Locator;
  readonly celulaDeHoje: Locator;
  readonly popover: Locator;

  constructor(readonly page: Page) {
    this.main = page.getByRole("main");
    this.grade = this.main.getByRole("group", {
      name: "Dias do mês",
      exact: true,
    });
    this.celulas = this.grade.getByRole("group");
    this.celulaDeHoje = this.grade.locator(
      '[role="group"][aria-current="date"]',
    );
    this.popover = page.getByRole("dialog");
  }

  /** A célula de um dia (o alvo do arraste da fase 14). */
  celula(dia: string): Locator {
    return this.grade.getByRole("group", { name: dia, exact: true });
  }

  /** O número do dia, dentro da célula ou do popover, que abre a visão Dia. */
  numeroDoDia(onde: Locator, dia: string): Locator {
    return onde.getByRole("button", {
      name: `Abrir o dia ${dia}`,
      exact: true,
    });
  }

  /** As tarefas com um título, dentro de `onde` (célula, popover ou a grade). */
  tarefa(onde: Locator, titulo: string): Locator {
    return onde.getByRole("button", {
      name: new RegExp(`^${escaparRegex(titulo)}(, |$)`),
    });
  }

  /** Todas as tarefas dentro de `onde`: sem o "+N mais", o número do dia e o Fechar. */
  tarefasEm(onde: Locator): Locator {
    return onde.getByRole("button", { name: NAO_E_TAREFA });
  }

  /**
   * A lista de tarefas da célula, abaixo do número: a área cuja altura decide
   * quantas linhas cabem (o "+N mais"). Sem papel semântico, por `data-testid`.
   */
  listaDoDia(celula: Locator): Locator {
    return celula.getByTestId("tarefas-do-dia");
  }

  /**
   * O que está marcado como hoje (`aria-current="date"`) dentro de `onde`: na
   * grade, a célula de hoje; no popover do "+N mais", o número do dia.
   */
  hojeEm(onde: Locator): Locator {
    return onde.locator('[aria-current="date"]');
  }

  /**
   * O ponto da cor da categoria antes da hora, na tarefa com hora (a sem hora
   * é pintada inteira). Decorativo, sem papel: por `data-testid`.
   */
  pontoDaCor(tarefa: Locator): Locator {
    return tarefa.getByTestId("ponto-da-cor");
  }

  /**
   * O ✕ antes do título, na tarefa "Não fiz" (fase 34; na com hora, entre a
   * hora e o título). Decorativo, sem papel: por `data-testid`.
   */
  marcaNaoFiz(tarefa: Locator): Locator {
    return tarefa.getByTestId("marca-nao-fiz");
  }

  /**
   * O ícone que alterna a situação, dentro da tarefa sem hora: "Concluir",
   * "Marcar como não feita" ou "Marcar como pendente".
   */
  alternador(tarefa: Locator): Locator {
    return alternadorDa(tarefa);
  }

  /** O círculo vazio da tarefa pendente sem hora. */
  iconePendente(tarefa: Locator): Locator {
    return iconePendenteDa(tarefa);
  }

  /** O círculo com o ✓ da tarefa concluída sem hora. */
  iconeConcluida(tarefa: Locator): Locator {
    return iconeConcluidaDa(tarefa);
  }

  /** O "+N mais" de uma célula. */
  mais(onde: Locator): Locator {
    return onde.getByRole("button", { name: NOME_MAIS });
  }

  /**
   * A linha fantasma da tarefa que está sendo criada (fase 12), dentro de
   * `onde`: `img` "Nova tarefa: <título ou (Sem título)>[, hora]".
   */
  fantasma(onde: Locator): Locator {
    return onde.getByRole("img", { name: /^Nova tarefa: / });
  }

  /** Clica no espaço livre de um dia, perto do fim da célula: abre a criação. */
  async clicarNoDia(dia: string): Promise<void> {
    const celula = this.celula(dia);
    const caixa = await this.caixa(celula);
    await celula.click({ position: { x: caixa.width / 2, y: caixa.height - 8 } });
  }

  /** O popover de um dia, aberto pelo "+N mais". */
  popoverDoDia(dia: string): Locator {
    return this.page.getByRole("dialog", { name: dia, exact: true });
  }

  /** O botão que fecha o popover. */
  fechar(popover: Locator): Locator {
    return popover.getByRole("button", { name: "Fechar", exact: true });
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
   * O contraste (WCAG, de 1 a 21) entre a cor do número do dia e o fundo da
   * área principal. Um dia esmaecido tem contraste menor, nos dois temas.
   */
  async contrasteDoNumero(dia: string): Promise<number> {
    const [cor, fundo] = await Promise.all([
      this.numeroDoDia(this.celula(dia), dia).evaluate(
        (el) => getComputedStyle(el).color,
      ),
      this.main.evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    return contraste(cor, fundo);
  }
}
