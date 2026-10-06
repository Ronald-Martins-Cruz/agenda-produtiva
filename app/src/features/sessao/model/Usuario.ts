/** O usuário da sessão, como `POST /login` e `GET /sessao` o devolvem. */
export class Usuario {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly email: string,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, nome, email }: any): Usuario {
    return new Usuario(Number(id), String(nome), String(email));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
