import { pxDaRolagem, sentidoDaRolagem, type SentidoDaRolagem } from "../model";

/** O elemento rola na vertical: `overflow-y` `auto` ou `scroll`, e tem o que rolar. */
function rolaNaVertical(elemento: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(elemento);
  return (
    (overflowY === "auto" || overflowY === "scroll") &&
    elemento.scrollHeight > elemento.clientHeight
  );
}

/**
 * O contêiner que rola sob o ponto (x, y) da janela (na Agenda, o das horas
 * da grade): na pilha inteira do ponto (`elementsFromPoint`, como o
 * `alvoSob`), o primeiro elemento com um ancestral (ou ele mesmo) que rola na
 * vertical. A pilha, e não só o elemento de cima, porque o aviso de desfazer
 * do compacto fica na base da tela, por cima da faixa de baixo da grade. O
 * fantasma tem `pointer-events: none` e não entra.
 */
function conteinerSob(x: number, y: number): HTMLElement | null {
  const vistos = new Set<Element>();
  for (const elemento of document.elementsFromPoint(x, y)) {
    let atual: Element | null = elemento;
    while (atual !== null && !vistos.has(atual)) {
      vistos.add(atual);
      if (atual instanceof HTMLElement && rolaNaVertical(atual)) {
        return atual;
      }
      atual = atual.parentElement;
    }
  }
  return null;
}

/** O contêiner sob o ponto e para onde ele rola com o ponteiro ali. */
function rolagemSob(
  x: number,
  y: number,
): { conteiner: HTMLElement; sentido: SentidoDaRolagem } | null {
  const conteiner = conteinerSob(x, y);
  if (conteiner === null) {
    return null;
  }
  const sentido = sentidoDaRolagem(y, conteiner.getBoundingClientRect());
  return sentido === 0 ? null : { conteiner, sentido };
}

/**
 * A rolagem automática do arraste (design §5.8, fase 44): com o ponteiro (o
 * dedo ou o mouse) perto da borda de cima ou de baixo do contêiner que rola
 * (`sentidoDaRolagem`), ele rola naquela direção, quadro a quadro
 * (`requestAnimationFrame`, que o relógio do E2E controla), enquanto o
 * ponteiro fica ali. O arraste refaz o fantasma e o destino no `scroll`.
 */
export class RolagemAutomatica {
  private ponto = { x: 0, y: 0 };
  private quadro: number | null = null;
  /** O instante do quadro anterior (o do `requestAnimationFrame`), ou `null` no primeiro. */
  private anterior: number | null = null;
  /** A fração de px que ainda não rolou. */
  private resto = 0;

  /** O ponteiro está em (x, y): começa a rolar, se está perto de uma borda. */
  seguir(x: number, y: number): void {
    this.ponto = { x, y };
    if (this.quadro === null && rolagemSob(x, y) !== null) {
      this.quadro = requestAnimationFrame(this.andar);
    }
  }

  /** Para de rolar (o arraste acabou). */
  parar(): void {
    if (this.quadro !== null) {
      cancelAnimationFrame(this.quadro);
    }
    this.quadro = null;
    this.anterior = null;
    this.resto = 0;
  }

  private readonly andar = (agora: number): void => {
    const rolagem = rolagemSob(this.ponto.x, this.ponto.y);
    if (rolagem === null) {
      this.parar();
      return;
    }
    if (this.anterior !== null) {
      this.resto += rolagem.sentido * pxDaRolagem(agora - this.anterior);
      const inteiro = Math.trunc(this.resto);
      this.resto -= inteiro;
      rolagem.conteiner.scrollTop += inteiro;
    }
    this.anterior = agora;
    this.quadro = requestAnimationFrame(this.andar);
  };
}
