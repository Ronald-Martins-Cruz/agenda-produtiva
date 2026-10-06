import type { Relogio } from "./Relogio.js";

/**
 * Unico lugar da API que le o relogio. So carimba instantes (`concluida_em`,
 * `criado_em`, `atualizado_em`): nenhuma regra decide nada por ele (design 8.1).
 */
export class GestorRelogio implements Relogio {
  agora(): Date {
    return new Date();
  }
}
