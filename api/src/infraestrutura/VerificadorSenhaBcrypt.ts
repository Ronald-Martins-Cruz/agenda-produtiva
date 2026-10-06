import bcrypt from "bcryptjs";
import { type VerificadorSenha } from "../modulos/autenticacao/VerificadorSenha.js";
import { aplicarPimenta } from "./aplicarPimenta.js";

export class VerificadorSenhaBcrypt implements VerificadorSenha {
  private hashSenhaFicticia?: Promise<string>;

  constructor(
    private readonly pepper: string,
    private readonly bcryptRounds: number,
  ) {}

  /**
   * Quando nao ha hash (email inexistente ou usuario sem senha definida), a
   * comparacao ainda acontece — contra um hash ficticio. Sem isso, o tempo de
   * resposta denunciaria quais emails existem no banco. O resultado e sempre
   * `false`, porque `senhaHash` era nulo.
   */
  async verificar(senha: string, senhaHash: string | null): Promise<boolean> {
    const hashParaComparar = senhaHash ?? (await this.obterHashSenhaFicticia());
    const corresponde = await bcrypt.compare(
      aplicarPimenta(this.pepper, senha),
      hashParaComparar,
    );

    return senhaHash !== null && corresponde;
  }

  private obterHashSenhaFicticia(): Promise<string> {
    if (this.hashSenhaFicticia === undefined) {
      this.hashSenhaFicticia = bcrypt.hash(
        aplicarPimenta(this.pepper, "senha-ficticia"),
        this.bcryptRounds,
      );
    }

    return this.hashSenhaFicticia;
  }
}
