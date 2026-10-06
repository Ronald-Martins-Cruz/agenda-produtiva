export interface VerificadorSenha {
  verificar(senha: string, senhaHash: string | null): Promise<boolean>;
}
