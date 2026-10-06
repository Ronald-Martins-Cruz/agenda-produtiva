export interface GeradorHashSenha {
  gerar(senha: string): Promise<string>;
}
