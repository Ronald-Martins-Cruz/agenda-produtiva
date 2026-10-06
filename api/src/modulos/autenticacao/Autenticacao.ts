type DadosUsuarioAutenticado = {
  id: number;
  nome: string;
  email: string;
};

/**
 * Representacao publica do usuario da sessao. E de proposito menor que a
 * entidade `Usuario`, que carrega `senhaHash` e `ativo` — dados que nunca devem
 * atravessar a fronteira HTTP.
 */
export class UsuarioAutenticado {
  readonly id: number;
  readonly nome: string;
  readonly email: string;

  constructor(dados: DadosUsuarioAutenticado) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.email = dados.email;
  }
}

export class ResultadoLogin {
  constructor(
    readonly token: string,
    readonly usuario: UsuarioAutenticado,
  ) {}
}

export class ResultadoSessao {
  constructor(readonly usuario: UsuarioAutenticado) {}
}
