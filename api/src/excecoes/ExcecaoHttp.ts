export type RespostaErroHttp = {
  codigo: string;
  errors: string[];
}

export class ExcecaoHttp extends Error {
  readonly status: number;
  readonly mensagens: string[];

  protected constructor(
    mensagens: string | string[],
    status: number,
    options?: ErrorOptions,
  ) {
    const lista = Array.isArray(mensagens) ? mensagens : [mensagens];
    super(lista.join("; "), options); // só p/ Error.message / stack trace
    this.status = status;
    this.mensagens = lista;
  }

  toJSON(): RespostaErroHttp {
    return {
      codigo: this.name,
      errors: this.mensagens,
    };
  }
}
