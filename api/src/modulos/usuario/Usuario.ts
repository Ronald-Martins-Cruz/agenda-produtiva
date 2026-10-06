type DadosUsuario = {
  id: number;
  nome: string;
  email: string;
  senhaHash: string | null;
  ativo: boolean;
};

/**
 * Entidade completa do usuario, como ela existe no banco. Carrega `senhaHash` e
 * `ativo`, que nunca devem atravessar a fronteira HTTP: para isso existem
 * `UsuarioAutenticado`, no modulo de autenticacao, e o retorno do
 * `GestorUsuario`.
 */
export class Usuario {
  readonly id: number;
  readonly nome: string;
  readonly email: string;
  readonly senhaHash: string | null;
  readonly ativo: boolean;

  constructor(dados: DadosUsuario) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.email = dados.email;
    this.senhaHash = dados.senhaHash;
    this.ativo = dados.ativo;
  }
}
