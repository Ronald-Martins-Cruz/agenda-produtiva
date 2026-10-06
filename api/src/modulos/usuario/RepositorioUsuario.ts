import { type Usuario } from "./Usuario.js";

export type DadosCadastroUsuario = {
  nome: string;
  email: string;
  senhaHash: string;
};

export interface RepositorioUsuario {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: number): Promise<Usuario | null>;
  cadastrar(dados: DadosCadastroUsuario): Promise<Usuario>;
  excluir(id: number): Promise<boolean>;
}
