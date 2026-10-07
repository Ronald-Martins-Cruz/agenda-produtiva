/** Resposta de `POST /alteracoes/:id/desfazer`. */
export class AlteracaoDesfeita {
  readonly alteracaoId: number;
  readonly desfeitaEm: string;

  constructor(alteracaoId: number, desfeitaEm: Date) {
    this.alteracaoId = alteracaoId;
    this.desfeitaEm = desfeitaEm.toISOString();
  }
}
