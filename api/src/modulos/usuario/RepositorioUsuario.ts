import { type Usuario } from "./Usuario.js";

/**
 * Leitura do usuario para a autenticacao. Nao ha cadastro nem exclusao pela
 * API: o unico usuario nasce por `pnpm usuario:criar` (design 7).
 */
export interface RepositorioUsuario {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: number): Promise<Usuario | null>;
}
