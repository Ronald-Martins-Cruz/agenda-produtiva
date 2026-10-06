/**
 * Verifica o token de sessao e devolve o identificador do usuario nele.
 *
 * Devolve `null` em vez de lancar: a mesma falha significa coisas diferentes
 * para cada chamador (rota protegida x consulta de sessao), entao cada um
 * traduz o `null` na excecao do seu contexto.
 */
export interface VerificadorTokenSessao {
  verificar(token: string): number | null;
}
