import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { type GeradorHashSenha } from "../autenticacao/GeradorHashSenha.js";
import { type RepositorioUsuario } from "./RepositorioUsuario.js";
import { type ValidadorUsuario } from "./ValidadorUsuario.js";

// Representacao publica do usuario cadastrado: nunca expoe o hash da senha.
type UsuarioCadastrado = {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
};

export class GestorUsuario {
  constructor(
    private readonly repositorioUsuario: RepositorioUsuario,
    private readonly validadorUsuario: ValidadorUsuario,
    private readonly geradorHashSenha: GeradorHashSenha,
  ) {}

  async cadastrar(dadosBrutos: unknown): Promise<UsuarioCadastrado> {
    const { nome, email, senha } = this.validadorUsuario.cadastrar(dadosBrutos);

    // A conferencia previa existe para devolver 409 com mensagem util. O indice
    // unico sobre lower(email) continua sendo a garantia real: entre a consulta
    // e o insert cabe uma corrida, e nela quem decide e o banco.
    const jaCadastrado = await this.repositorioUsuario.buscarPorEmail(email);
    if (jaCadastrado) {
      throw new RegraNegocioException("Email ja cadastrado");
    }

    const senhaHash = await this.geradorHashSenha.gerar(senha);
    const usuario = await this.repositorioUsuario.cadastrar({
      nome,
      email,
      senhaHash,
    });

    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      ativo: usuario.ativo,
    };
  }

  async excluir(parametrosBrutos: unknown): Promise<void> {
    const { id } = this.validadorUsuario.excluir(parametrosBrutos);

    const excluido = await this.repositorioUsuario.excluir(id);
    if (!excluido) {
      throw new NaoEncontradoException("Usuario nao encontrado");
    }
  }
}
