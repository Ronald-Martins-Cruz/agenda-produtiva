import jwt from "jsonwebtoken";
import { type ConfiguracaoAutenticacao } from "../config/env.js";
import { type EmissorTokenSessao } from "../modulos/autenticacao/EmissorTokenSessao.js";

export class EmissorTokenSessaoJWT implements EmissorTokenSessao {
  constructor(private readonly configuracao: ConfiguracaoAutenticacao) {}

  emitir(usuarioId: number): string {
    return jwt.sign({}, this.configuracao.jwtSecret, {
      algorithm: "HS256",
      audience: this.configuracao.audience,
      expiresIn: this.configuracao.jwtExpiracao,
      issuer: this.configuracao.issuer,
      subject: String(usuarioId),
    });
  }
}
