import { NaoAutorizadoException } from "../../excecoes/NaoAutorizadoException.js";
import { SemSessaoException } from "../../excecoes/SemSessaoException.js";
import { type RepositorioUsuario } from "../usuario/RepositorioUsuario.js";
import { type Usuario } from "../usuario/Usuario.js";
import {
  ResultadoLogin,
  ResultadoSessao,
  UsuarioAutenticado,
} from "./Autenticacao.js";
import { type EmissorTokenSessao } from "./EmissorTokenSessao.js";
import { type ValidadorAutenticacao } from "./ValidadorAutenticacao.js";
import { type VerificadorSenha } from "./VerificadorSenha.js";
import { type VerificadorTokenSessao } from "./VerificadorTokenSessao.js";

export class GestorAutenticacao {
  constructor(
    private readonly repositorioUsuario: RepositorioUsuario,
    private readonly validadorAutenticacao: ValidadorAutenticacao,
    private readonly verificadorSenha: VerificadorSenha,
    private readonly emissorTokenSessao: EmissorTokenSessao,
    private readonly verificadorTokenSessao: VerificadorTokenSessao,
  ) {}

  async login(credenciaisBrutas: unknown): Promise<ResultadoLogin> {
    const { email, senha } = this.validadorAutenticacao.login(credenciaisBrutas);
    const usuario = await this.repositorioUsuario.buscarPorEmail(email);

    // A senha e conferida mesmo sem usuario encontrado: interromper antes
    // devolveria a resposta mais rapido para email inexistente e entregaria,
    // pelo tempo, quais emails existem no banco.
    const senhaValida = await this.verificadorSenha.verificar(
      senha,
      usuario?.senhaHash ?? null,
    );

    // Uma unica mensagem para os tres desfechos (email desconhecido, usuario
    // inativo, senha errada): distingui-los ajudaria mais quem tenta adivinhar
    // credenciais do que quem esqueceu a propria senha.
    if (!usuario || !usuario.ativo || !senhaValida) {
      throw new NaoAutorizadoException("Email ou senha invalidos");
    }

    return new ResultadoLogin(
      this.emissorTokenSessao.emitir(usuario.id),
      this.paraUsuarioAutenticado(usuario),
    );
  }

  /**
   * Responde quem e o usuario da sessao corrente, conferindo no banco se ele
   * continua ativo. E a mesma revalidacao que o middleware faz nas rotas
   * protegidas; o que muda e a traducao da falha, porque aqui a sessao e
   * apenas consultada e nao exigida.
   */
  async sessao(token: string | undefined): Promise<ResultadoSessao> {
    if (token === undefined) {
      throw new SemSessaoException();
    }

    const usuarioId = this.verificadorTokenSessao.verificar(token);
    if (usuarioId === null) {
      throw new SemSessaoException();
    }

    const usuario = await this.repositorioUsuario.buscarPorId(usuarioId);
    if (!usuario?.ativo) {
      throw new SemSessaoException();
    }

    return new ResultadoSessao(this.paraUsuarioAutenticado(usuario));
  }

  private paraUsuarioAutenticado(usuario: Usuario): UsuarioAutenticado {
    return new UsuarioAutenticado({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
    });
  }
}
