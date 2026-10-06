import bcrypt from "bcryptjs";
import { type GeradorHashSenha } from "../modulos/autenticacao/GeradorHashSenha.js";
import { aplicarPimenta } from "./aplicarPimenta.js";

export class GeradorHashSenhaBcrypt implements GeradorHashSenha {
  constructor(
    private readonly pepper: string,
    private readonly bcryptRounds: number,
  ) {}

  gerar(senha: string): Promise<string> {
    return bcrypt.hash(aplicarPimenta(this.pepper, senha), this.bcryptRounds);
  }
}
