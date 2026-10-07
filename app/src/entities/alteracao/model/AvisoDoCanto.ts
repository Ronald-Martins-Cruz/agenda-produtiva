import type { AlteracaoRegistrada } from "./AlteracaoRegistrada";

/**
 * O aviso do canto inferior esquerdo (design §5.9). Só existe um por vez: um
 * novo substitui o anterior. `chave` identifica cada aviso (dois avisos
 * iguais em sequência são avisos diferentes, e o tempo de cada um recomeça).
 */
export type AvisoDoCanto =
  | { chave: number; tipo: "desfazer"; alteracao: AlteracaoRegistrada }
  | { chave: number; tipo: "falha"; mensagem: string };
