import type { Page } from "@playwright/test";

import { Casca } from "./Casca";
import { PaginaLogin } from "./PaginaLogin";

/** O usuário ativo da massa de teste (`api/sql/teste/005-usuarios-login.sql`). */
export const USUARIO_ATIVO = {
  nome: "Usuario Ativo",
  email: "usuario.ativo@example.com",
  senha: "senha-correta",
} as const;

/** Quem entra: o e-mail e a senha de um usuário da massa. */
export type Credenciais = { email: string; senha: string };

/**
 * Abre `caminho` sem sessão, entra pelo login (que devolve ao caminho) e
 * espera a casca. Chame `fixarRelogio` antes. Sem `usuario`, entra o usuário
 * ativo da massa (o usuário 1).
 */
export async function entrar(
  page: Page,
  caminho = "/",
  usuario: Credenciais = USUARIO_ATIVO,
): Promise<Casca> {
  await page.goto(caminho);
  await new PaginaLogin(page).entrar(usuario.email, usuario.senha);
  const casca = new Casca(page);
  await casca.esperar();
  return casca;
}
