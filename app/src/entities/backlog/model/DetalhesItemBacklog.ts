import { AgendamentoDoItem } from "./AgendamentoDoItem";
import { ItemBacklog } from "./ItemBacklog";

/**
 * Os detalhes de um item (`GET /backlog/itens/:id?hoje`, fase 47): o item,
 * em qualquer situação, e o histórico dos agendamentos, o mais recente
 * primeiro (a ordem da API).
 */
export class DetalhesItemBacklog {
  constructor(
    public readonly item: ItemBacklog,
    public readonly historico: readonly AgendamentoDoItem[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto(dado: any): DetalhesItemBacklog {
    const historico: unknown = dado?.historico;
    return new DetalhesItemBacklog(
      ItemBacklog.deObjeto(dado),
      Array.isArray(historico)
        ? historico.map((agendamento) => AgendamentoDoItem.deObjeto(agendamento))
        : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
