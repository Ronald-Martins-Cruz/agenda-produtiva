/**
 * De que item do backlog uma tarefa veio (fase 47): a tarefa ligada, criada
 * pelo "Agendar" do item, traz o `id` dele e a entrada (`criadoEm`, o
 * instante ISO em que o item entrou no backlog). A tarefa sem ligação não tem.
 */
export class OrigemBacklog {
  constructor(
    public readonly id: number,
    public readonly criadoEm: string,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, criadoEm }: any): OrigemBacklog {
    return new OrigemBacklog(Number(id), String(criadoEm));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /** A origem de uma resposta da API (`origemBacklog`), ou `null` sem ligação. */
  static ouNulo(dado: unknown): OrigemBacklog | null {
    return dado === null || dado === undefined
      ? null
      : OrigemBacklog.deObjeto(dado);
  }
}
