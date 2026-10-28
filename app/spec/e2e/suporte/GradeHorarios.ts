import type { Locator, Page } from "@playwright/test";

import {
  alternadorDa,
  iconeConcluidaDa,
  iconePendenteDa,
  NOMES_DO_ALTERNADOR,
} from "./alternador";
import type { PontoDeArraste } from "./arrastar";

/** Retângulo de um elemento na página, em px (o `boundingBox` do Playwright). */
export type Caixa = { x: number; y: number; width: number; height: number };

const NOME_MAIS = /^\+\d+ mais$/;
const MINUTOS_NO_DIA = 24 * 60;
const NOME_EXPANDIR = "Expandir a faixa de dia inteiro";
const NOME_RECOLHER = "Recolher a faixa de dia inteiro";
/**
 * Onde o arraste pega o bloco e onde solta, a partir do topo: com a pega e o
 * destino no mesmo deslocamento, o topo do bloco cai exatamente no minuto
 * pedido (handoff 01, seção A).
 */
const PEGA_X = 20;
const PEGA_Y = 4;
/**
 * Qualquer botão da grade que não é tarefa: o "+N mais", o de expandir ou
 * recolher a faixa e o ícone que alterna a situação, dentro da tarefa.
 */
const NAO_E_TAREFA = new RegExp(
  `^(?!(${NOME_MAIS.source.slice(1, -1)}|${NOME_EXPANDIR}|${NOME_RECOLHER}|${NOMES_DO_ALTERNADOR.join("|")})$)`,
);

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** O nome do bloco agrupado e do popover dele: os títulos ligados por " + ", e a hora. */
function nomeDoGrupo(titulos: readonly string[]): RegExp {
  return new RegExp(`^${escaparRegex(titulos.join(" + "))}, \\d{2}:\\d{2}$`);
}

/**
 * A grade de horários do Dia e da Semana, dentro da área principal:
 * - a faixa "dia inteiro" (grupo "Dia inteiro"), com uma célula por dia
 *   ("Dia inteiro, terça-feira, 6 de outubro de 2026");
 * - a calha das horas (grupo "Horas", rótulos "01:00" a "23:00");
 * - uma coluna por dia ("Horários de terça-feira, 6 de outubro de 2026");
 * - as tarefas, botões com o nome "título[, hora][, concluída | não feita]",
 *   com o ícone que alterna a situação dentro (outro botão);
 * - o bloco agrupado (ajuste da v2.1), um botão com os títulos ligados por
 *   " + " e o início ("Alongar + Vitaminas, 06:00"), que abre o popover do
 *   grupo (um `dialog` com o mesmo nome), com uma linha por tarefa e o
 *   botão "Fechar";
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
  /**
   * O bloco que segue o ponteiro durante o arraste (fase 14): `img`
   * "Movendo: título[, hora de destino]", num portal fora da grade.
   */
  readonly fantasmaDoArraste: Locator;

  constructor(readonly page: Page) {
    this.fantasmaDoArraste = page.getByRole("img", { name: /^Movendo: / });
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

  /**
   * O dia inteiro na grade: a coluna de horários e a célula da faixa "dia
   * inteiro" (as tarefas com hora e as sem hora daquele dia).
   */
  doDia(dia: string): Locator {
    return this.coluna(dia).or(this.diaInteiro(dia));
  }

  /** A linha da hora atual dentro da coluna de um dia. */
  linhaDaHoraEm(dia: string): Locator {
    return this.coluna(dia).getByRole("img", { name: /^Hora atual/ });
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
   * O ✕ antes do título, na tarefa "Não fiz" (fase 34). Decorativo, sem
   * papel: por `data-testid`.
   */
  marcaNaoFiz(tarefa: Locator): Locator {
    return tarefa.getByTestId("marca-nao-fiz");
  }

  /**
   * O ícone que alterna a situação, dentro da tarefa: "Concluir", "Marcar
   * como não feita" ou "Marcar como pendente".
   */
  alternador(tarefa: Locator): Locator {
    return alternadorDa(tarefa);
  }

  /** O círculo vazio da tarefa pendente. */
  iconePendente(tarefa: Locator): Locator {
    return iconePendenteDa(tarefa);
  }

  /** O círculo com o ✓ da tarefa concluída. */
  iconeConcluida(tarefa: Locator): Locator {
    return iconeConcluidaDa(tarefa);
  }

  /**
   * O bloco agrupado com estas tarefas, na ordem do bloco, dentro de `onde`:
   * o botão "Alongar + Vitaminas, 06:00".
   */
  grupo(onde: Locator, titulos: readonly string[]): Locator {
    return onde.getByRole("button", { name: nomeDoGrupo(titulos) });
  }

  /** O popover que o bloco agrupado com estas tarefas abre. */
  popoverDoGrupo(titulos: readonly string[]): Locator {
    return this.page.getByRole("dialog", { name: nomeDoGrupo(titulos) });
  }

  /** O botão que fecha o popover do grupo. */
  fechar(popover: Locator): Locator {
    return popover.getByRole("button", { name: "Fechar", exact: true });
  }

  /** O título de uma das tarefas, dentro do bloco agrupado. */
  tituloNoGrupo(grupo: Locator, titulo: string): Locator {
    return grupo.getByText(titulo, { exact: true });
  }

  /** A tarefa pelo nome acessível inteiro ("Caminhada, 07:00, concluída"). */
  tarefaChamada(onde: Locator, nome: string): Locator {
    return onde.getByRole("button", { name: nome, exact: true });
  }

  /** Onde o arraste pega uma tarefa: 4 px abaixo do topo dela. */
  pega(tarefa: Locator): PontoDeArraste {
    return { locator: tarefa, posicao: { x: PEGA_X, y: PEGA_Y } };
  }

  /**
   * O ponto da coluna de um dia, 4 px abaixo do minuto `minutos` (a altura
   * da coluna vale 24 horas): soltar ali uma tarefa pega por `pega` põe o
   * topo dela nesse minuto; vinda da faixa, o ponteiro cai no trecho dele.
   */
  async noHorario(dia: string, minutos: number): Promise<PontoDeArraste> {
    const coluna = this.coluna(dia);
    const caixa = await this.caixa(coluna);
    return {
      locator: coluna,
      posicao: { x: PEGA_X, y: (minutos / MINUTOS_NO_DIA) * caixa.height + PEGA_Y },
    };
  }

  /** O minuto do dia na altura do topo de uma tarefa, na coluna do dia. */
  async minutoDoTopo(tarefa: Locator, dia: string): Promise<number> {
    const [caixaTarefa, caixaColuna] = await Promise.all([
      this.caixa(tarefa),
      this.caixa(this.coluna(dia)),
    ]);
    return ((caixaTarefa.y - caixaColuna.y) / caixaColuna.height) * MINUTOS_NO_DIA;
  }

  /**
   * Quantos minutos da grade cabem na altura de um elemento (um bloco, o
   * fantasma), pela escala da coluna do dia (a altura dela vale 24 horas).
   */
  async minutosDaAltura(elemento: Locator, dia: string): Promise<number> {
    const [caixa, caixaColuna] = await Promise.all([
      this.caixa(elemento),
      this.caixa(this.coluna(dia)),
    ]);
    return (caixa.height / caixaColuna.height) * MINUTOS_NO_DIA;
  }

  /**
   * O texto visível de uma tarefa, linha por linha (o `innerText`): o bloco
   * longo tem o título e o intervalo ("14:00 – 16:30"); o curto, uma linha
   * só ("título, 14:00").
   */
  async linhasDoTexto(elemento: Locator): Promise<string[]> {
    const texto = await elemento.innerText();
    return texto
      .split("\n")
      .map((linha) => linha.trim())
      .filter((linha) => linha !== "");
  }

  /** O ponteiro do mouse (`cursor` computado) sobre o elemento. */
  async cursor(elemento: Locator): Promise<string> {
    return elemento.evaluate((el) => getComputedStyle(el).cursor);
  }

  /**
   * Rola a grade até a hora ficar no topo (a rolagem inicial deixa 09:00 lá):
   * o arraste só alcança o que está na janela.
   */
  async rolarAte(hora: string): Promise<void> {
    await this.rotuloDaHora(hora).evaluate((rotulo) => {
      rotulo.scrollIntoView({ block: "start" });
    });
  }

  /** A opacidade computada (1 = sem esmaecer). */
  async opacidade(elemento: Locator): Promise<number> {
    return elemento.evaluate((el) => Number(getComputedStyle(el).opacity));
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

  /**
   * O bloco fantasma da tarefa que está sendo criada (fase 12), dentro de
   * `onde`: `img` "Nova tarefa: <título ou (Sem título)>[, hora]".
   */
  fantasma(onde: Locator): Locator {
    return onde.getByRole("img", { name: /^Nova tarefa: / });
  }

  /**
   * Clica na coluna de um dia no minuto `minutos` do dia (a altura da coluna
   * vale 24 horas), no meio da largura: um horário vazio abre a criação.
   */
  async clicarNoHorario(dia: string, minutos: number): Promise<void> {
    const coluna = this.coluna(dia);
    const caixa = await this.caixa(coluna);
    await coluna.click({
      position: {
        x: caixa.width / 2,
        y: (minutos / MINUTOS_NO_DIA) * caixa.height,
      },
    });
  }

  /**
   * Toca (com o dedo, `tap`) na coluna de um dia no minuto `minutos`, no meio
   * da largura, como `clicarNoHorario` faz com o mouse: um horário vazio abre
   * a criação. Para os specs do celular (fase 41).
   */
  async tocarNoHorario(dia: string, minutos: number): Promise<void> {
    const coluna = this.coluna(dia);
    const caixa = await this.caixa(coluna);
    await coluna.tap({
      position: {
        x: caixa.width / 2,
        y: (minutos / MINUTOS_NO_DIA) * caixa.height,
      },
    });
  }

  /** Clica no espaço livre da célula da faixa "dia inteiro" de um dia. */
  async clicarNaFaixa(dia: string): Promise<void> {
    const celula = this.diaInteiro(dia);
    const caixa = await this.caixa(celula);
    await celula.click({ position: { x: caixa.width / 2, y: caixa.height - 4 } });
  }

  /**
   * Toca (com o dedo, `tap`) no espaço livre da célula da faixa "dia
   * inteiro" de um dia, como `clicarNaFaixa` faz com o mouse: abre a criação
   * sem hora. Para os specs do celular (fase 45).
   */
  async tocarNaFaixa(dia: string): Promise<void> {
    const celula = this.diaInteiro(dia);
    const caixa = await this.caixa(celula);
    await celula.tap({ position: { x: caixa.width / 2, y: caixa.height - 4 } });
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
