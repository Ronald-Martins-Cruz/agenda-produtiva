import { ExcecaoHttp } from "./ExcecaoHttp.js";

/**
 * Lancada por `GET /sessao`, que apenas pergunta se ha sessao ativa. O nome nao
 * afirma o motivo porque cobre cookie ausente, token expirado e usuario
 * desativado — para quem pergunta, os tres desfechos sao o mesmo "nao ha
 * sessao".
 */
export class SemSessaoException extends ExcecaoHttp {
  constructor(mensagem = "Nenhuma sessao ativa") {
    super(mensagem, 401);
    this.name = "SemSessaoException";
  }
}
