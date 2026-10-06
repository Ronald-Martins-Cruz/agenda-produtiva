import { ExcecaoHttp } from "./ExcecaoHttp.js";

/**
 * Lancada pelo middleware de autenticacao nas rotas protegidas, onde a sessao
 * era esperada e nao vale. Codigo distinto de `SemSessaoException` de proposito:
 * o front reage a este codigo derrubando a sessao em cache, e a consulta de
 * sessao nao pode disparar essa reacao.
 */
export class SessaoInvalidaException extends ExcecaoHttp {
  constructor(mensagem = "Sessao invalida ou expirada") {
    super(mensagem, 401);
    this.name = "SessaoInvalidaException";
  }
}
