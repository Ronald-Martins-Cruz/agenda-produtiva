import jwt from "jsonwebtoken";
import { type ConfiguracaoAutenticacao } from "../config/env.js";
import { type VerificadorTokenSessao } from "../modulos/autenticacao/VerificadorTokenSessao.js";

/**
 * Subconjunto da configuracao que a verificacao realmente usa. Emitir exige
 * expiracao e pimenta; conferir, nao — e o tipo estreito deixa isso explicito.
 */
export type ConfiguracaoVerificacaoToken = Pick<
  ConfiguracaoAutenticacao,
  "jwtSecret" | "issuer" | "audience"
>;

export class VerificadorTokenSessaoJWT implements VerificadorTokenSessao {
  constructor(private readonly configuracao: ConfiguracaoVerificacaoToken) {}

  verificar(token: string): number | null {
    let conteudo: string | jwt.JwtPayload;

    try {
      conteudo = jwt.verify(token, this.configuracao.jwtSecret, {
        algorithms: ["HS256"],
        issuer: this.configuracao.issuer,
        audience: this.configuracao.audience,
      });
    } catch {
      return null;
    }

    if (typeof conteudo === "string") {
      return null;
    }

    return this.lerUsuarioId(conteudo.sub);
  }

  private lerUsuarioId(sub: string | undefined): number | null {
    if (sub === undefined) {
      return null;
    }

    const usuarioId = Number(sub);
    if (!Number.isSafeInteger(usuarioId) || usuarioId <= 0) {
      return null;
    }

    return usuarioId;
  }
}
