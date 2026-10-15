import { type Preferencias } from "./Preferencias.js";

/** As preferencias sempre do usuario pedido: uma linha por usuario, ou nenhuma. */
export interface RepositorioPreferencia {
  /** As preferencias gravadas, ou `null` se o usuario nunca salvou. */
  buscar(usuarioId: number): Promise<Preferencias | null>;

  /** Grava as preferencias inteiras, criando a linha se ela nao existe. */
  gravar(usuarioId: number, preferencias: Preferencias, agora: Date): Promise<void>;
}
