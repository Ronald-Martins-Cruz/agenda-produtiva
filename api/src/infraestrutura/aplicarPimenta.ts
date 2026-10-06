import { createHmac } from "node:crypto";

/**
 * Aplica a pimenta (pepper) na senha antes do bcrypt. Concentrar a derivacao
 * aqui garante que a geracao do hash (cadastro) e a verificacao (login) usem
 * exatamente a mesma transformacao; qualquer divergencia entre as duas
 * quebraria o login silenciosamente.
 */
export function aplicarPimenta(pepper: string, senha: string): string {
  return createHmac("sha256", pepper).update(senha).digest("hex");
}
