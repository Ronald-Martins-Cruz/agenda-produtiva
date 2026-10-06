import { SessaoInvalidaException } from "../excecoes/SessaoInvalidaException.js";
import { type VerificadorTokenSessao } from "../modulos/autenticacao/VerificadorTokenSessao.js";
import { type RepositorioUsuario } from "../modulos/usuario/RepositorioUsuario.js";
import { type GestorCookie } from "./GestorCookie.js";
import { type Manipulador, type Requisicao } from "./http.js";

/**
 * Requisicao ja atravessada pelo autenticador. Os controladores de rotas
 * protegidas leem `usuarioIdAutenticado` por este tipo; ele e opcional porque o
 * campo so existe depois do middleware.
 */
export type RequisicaoAutenticada = Requisicao & {
  usuarioIdAutenticado?: number;
};

export class AutenticacaoMiddleware {
  constructor(
    private readonly gestorCookie: GestorCookie,
    private readonly verificadorTokenSessao: VerificadorTokenSessao,
    private readonly repositorioUsuario: RepositorioUsuario,
  ) {}

  criarAutenticador(): Manipulador {
    // Em Express 5, a rejeicao da Promise devolvida segue sozinha para o
    // middleware de erro; nao ha try/catch so para chamar next(error).
    return async (req, _res, next) => {
      await this.autenticar(req);
      next();
    };
  }

  private async autenticar(req: RequisicaoAutenticada): Promise<void> {
    const token = this.gestorCookie.obterCookieSessao(req);

    if (token === undefined) {
      throw new SessaoInvalidaException();
    }

    const usuarioId = this.verificadorTokenSessao.verificar(token);
    if (usuarioId === null) {
      throw new SessaoInvalidaException();
    }

    // Assinatura valida nao basta: o token e um retrato do login e nao envelhece
    // sozinho. Quem foi desativado ou excluido depois perde o acesso no proximo
    // request, em vez de esperar o token expirar.
    const usuario = await this.repositorioUsuario.buscarPorId(usuarioId);
    if (!usuario?.ativo) {
      throw new SessaoInvalidaException();
    }

    req.usuarioIdAutenticado = usuarioId;
  }
}
