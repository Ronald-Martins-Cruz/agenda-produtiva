import {
  BORDA_ROLAGEM_ARRASTE_PX,
  LIMIAR_ARRASTE_PX,
  ROLAGEM_ARRASTE_PX_POR_S,
} from "@/shared/config/constantes";

const MS_POR_SEGUNDO = 1000;

/** Para onde rola: para trás (-1, à esquerda ou para cima), para a frente (1) ou nada (0). */
type Sentido = -1 | 0 | 1;

/** Quanto rolar em cada eixo, num quadro de animação. */
type Passo = { lado: Sentido; lista: HTMLElement | null; altura: Sentido };

/** Um ponto da janela, em px. */
type Ponto = { x: number; y: number };

/**
 * Para onde rola a faixa de `inicio` a `fim`, com o ponteiro em `ponto` no
 * mesmo eixo, tendo começado a pressão em `origem`: a menos de
 * `BORDA_ROLAGEM_ARRASTE_PX` do início, para trás; a menos disso do fim, para
 * a frente; no meio e fora da faixa, nada. Uma borda só rola quando o
 * ponteiro foi na direção dela: ele tem de estar pelo menos
 * `LIMIAR_ARRASTE_PX` mais perto dela do que no começo da pressão. Assim,
 * pegar um cartão já dentro da faixa e andar para o outro lado (ou só para
 * baixo) não rola nada.
 */
function sentidoNaFaixa(ponto: number, origem: number, inicio: number, fim: number): Sentido {
  if (ponto < inicio || ponto > fim) {
    return 0;
  }
  if (ponto < inicio + BORDA_ROLAGEM_ARRASTE_PX) {
    return origem - ponto >= LIMIAR_ARRASTE_PX ? -1 : 0;
  }
  if (ponto > fim - BORDA_ROLAGEM_ARRASTE_PX) {
    return ponto - origem >= LIMIAR_ARRASTE_PX ? 1 : 0;
  }
  return 0;
}

/** O elemento rola na vertical: `overflow-y` `auto` ou `scroll`, e tem o que rolar. */
function rolaNaVertical(elemento: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(elemento);
  return (
    (overflowY === "auto" || overflowY === "scroll") &&
    elemento.scrollHeight > elemento.clientHeight
  );
}

/**
 * A lista (a parte dela que rola na vertical) sob o ponto (x, y) da janela,
 * dentro do quadro: na pilha inteira do ponto, o primeiro elemento com um
 * ancestral (ou ele mesmo), até o quadro, que rola na vertical. O fantasma
 * tem `pointer-events: none` e não entra; o aviso de desfazer, por cima da
 * base da tela, não esconde a lista.
 */
function listaSob(quadro: HTMLElement, x: number, y: number): HTMLElement | null {
  for (const elemento of document.elementsFromPoint(x, y)) {
    let atual: Element | null = elemento;
    while (atual !== null && atual !== quadro && quadro.contains(atual)) {
      if (atual instanceof HTMLElement && rolaNaVertical(atual)) {
        return atual;
      }
      atual = atual.parentElement;
    }
  }
  return null;
}

/**
 * Para onde o quadro e a lista sob o ponto rolam com o ponteiro em `ponto`,
 * tendo a pressão começado em `origem`, ou `null`.
 */
function passoSob(quadro: HTMLElement, ponto: Ponto, origem: Ponto): Passo | null {
  const { x, y } = ponto;
  const caixa = quadro.getBoundingClientRect();
  if (y < caixa.top || y > caixa.bottom) {
    return null;
  }
  const lado = sentidoNaFaixa(x, origem.x, caixa.left, caixa.right);
  const lista = listaSob(quadro, x, y);
  const faixa = lista?.getBoundingClientRect();
  const altura =
    faixa === undefined ? 0 : sentidoNaFaixa(y, origem.y, faixa.top, faixa.bottom);
  return lado === 0 && altura === 0 ? null : { lado, lista, altura };
}

/** Quantos px a rolagem anda em `ms` (`ROLAGEM_ARRASTE_PX_POR_S`). */
function pxDaRolagem(ms: number): number {
  return (ROLAGEM_ARRASTE_PX_POR_S * ms) / MS_POR_SEGUNDO;
}

/**
 * A rolagem automática do arraste de um cartão (fase 51; o molde é a
 * `RolagemAutomatica` de `mover-tarefa`, design §5.8): com o ponteiro (o dedo
 * ou o mouse) a menos de `BORDA_ROLAGEM_ARRASTE_PX` da borda esquerda ou da
 * direita do quadro, ele rola para aquele lado; perto da borda de cima ou de
 * baixo da lista sob o ponteiro, ela rola na vertical. Quadro a quadro
 * (`requestAnimationFrame`, que o relógio do E2E controla), enquanto o
 * ponteiro fica ali, a `ROLAGEM_ARRASTE_PX_POR_S`. O arraste refaz o lugar
 * no `scroll`.
 *
 * Uma borda só rola quando o ponteiro andou na direção dela desde o começo da
 * pressão (`sentidoNaFaixa`), com o mouse e com o dedo.
 *
 * Enquanto o cartão anda, a rolagem do quadro não para no começo das listas
 * (o `scroll-snap` do compacto desfaria cada passo); ao soltar, volta a
 * parar, e o quadro se alinha na lista mais perto.
 */
export class RolagemDoQuadro {
  private ponto = { x: 0, y: 0 };
  private pedido: number | null = null;
  /** O instante do quadro anterior (o do `requestAnimationFrame`), ou `null` no primeiro. */
  private anterior: number | null = null;
  /** A fração de px que ainda não rolou, em cada eixo. */
  private resto = { lado: 0, altura: 0 };

  /** `origem` é onde a pressão começou (o `pointerdown`). */
  constructor(
    private readonly quadro: HTMLElement,
    private readonly origem: Ponto,
  ) {}

  /** O arraste começou: a rolagem do quadro deixa de parar no começo das listas. */
  comecar(): void {
    this.quadro.style.scrollSnapType = "none";
  }

  /** O ponteiro está em (x, y): começa a rolar, se está perto de uma borda. */
  seguir(x: number, y: number): void {
    this.ponto = { x, y };
    if (this.pedido === null && passoSob(this.quadro, this.ponto, this.origem) !== null) {
      this.pedido = requestAnimationFrame(this.andar);
    }
  }

  /** O arraste acabou: para de rolar, e a rolagem volta a parar no começo das listas. */
  parar(): void {
    this.esperar();
    this.quadro.style.scrollSnapType = "";
  }

  /** Para de pedir quadros, até o ponteiro voltar a uma borda. */
  private esperar(): void {
    if (this.pedido !== null) {
      cancelAnimationFrame(this.pedido);
    }
    this.pedido = null;
    this.anterior = null;
    this.resto = { lado: 0, altura: 0 };
  }

  private readonly andar = (agora: number): void => {
    const passo = passoSob(this.quadro, this.ponto, this.origem);
    if (passo === null) {
      this.esperar();
      return;
    }
    if (this.anterior !== null) {
      const px = pxDaRolagem(agora - this.anterior);
      this.quadro.scrollLeft += this.andarNo("lado", passo.lado * px);
      if (passo.lista !== null) {
        passo.lista.scrollTop += this.andarNo("altura", passo.altura * px);
      }
    }
    this.anterior = agora;
    this.pedido = requestAnimationFrame(this.andar);
  };

  /** Soma `px` ao que sobrou no eixo e devolve a parte inteira (a fração fica para o próximo quadro). */
  private andarNo(eixo: "lado" | "altura", px: number): number {
    const total = this.resto[eixo] + px;
    const inteiro = Math.trunc(total);
    this.resto[eixo] = total - inteiro;
    return inteiro;
  }
}
