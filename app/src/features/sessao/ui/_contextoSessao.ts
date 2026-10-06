import { createContext } from "react";

import type { Usuario } from "../model";

/**
 * - `carregando`: o `GET /sessao` da entrada ainda não respondeu;
 * - `anonimo`: sem sessão. `saiu` distingue o "Sair" (vai ao login sem
 *   guardar rota) da sessão que caiu ou nunca existiu (guarda a rota);
 * - `autenticado`: com o usuário da sessão.
 */
export type EstadoSessao =
  | { tipo: "carregando" }
  | { tipo: "anonimo"; saiu: boolean }
  | { tipo: "autenticado"; usuario: Usuario };

export type ResultadoEntrar = "entrou" | "recusado" | "falhou";

export type ValorSessao = {
  estado: EstadoSessao;
  entrar: (email: string, senha: string) => Promise<ResultadoEntrar>;
  sair: () => Promise<void>;
};

export const contextoSessao = createContext<ValorSessao | null>(null);
