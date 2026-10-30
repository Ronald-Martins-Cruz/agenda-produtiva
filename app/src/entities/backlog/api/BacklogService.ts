import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import {
  ColunaBacklog,
  DetalhesItemBacklog,
  ItemBacklog,
  type DadosAgendamento,
  type DadosNovoItem,
  type ItemReordenacao,
  type MudancasItem,
} from "../model";

const FALHA_NA_CARGA = "Não foi possível carregar o backlog.";
const FALHA_NA_CRIACAO = "Não foi possível criar o item.";
const FALHA_NA_REORDENACAO = "Não foi possível mover o item.";
const FALHA_NOS_DETALHES = "Não foi possível carregar o item.";
const FALHA_AO_SALVAR = "Não foi possível salvar o item.";
const FALHA_AO_AGENDAR = "Não foi possível agendar o item.";
const FALHA_AO_CONCLUIR = "Não foi possível concluir o item.";
const FALHA_AO_DESCARTAR = "Não foi possível descartar o item.";
const FALHA_AO_RESTAURAR = "Não foi possível restaurar o item.";
const FALHA_AO_EXCLUIR = "Não foi possível excluir o item.";

/** O caminho de um item, com o `hoje` do navegador na consulta, se vier. */
function caminhoDoItem(id: number, acao = "", hoje?: DataCivil): string {
  const consulta =
    hoje === undefined ? "" : `?${new URLSearchParams({ hoje }).toString()}`;
  return `/backlog/itens/${String(id)}${acao}${consulta}`;
}

/** O `alteracaoId` da resposta (fase 47), para o desfazer. */
async function alteracaoIdDa(res: Response, falha: string): Promise<number> {
  if (!res.ok) {
    throw new Error(falha);
  }
  const corpo: unknown = await res.json();
  const id =
    typeof corpo === "object" && corpo !== null && "alteracaoId" in corpo
      ? Number(corpo.alteracaoId)
      : Number.NaN;
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(falha);
  }
  return id;
}

/** O item da resposta, ou o `Error` com a `falha`. */
async function itemDa(res: Response, falha: string): Promise<ItemBacklog> {
  if (!res.ok) {
    throw new Error(falha);
  }
  return ItemBacklog.deObjeto(await res.json());
}

/**
 * As rotas do backlog (fase 46). A regra (a ordem, as listas por categoria
 * raiz, os números do topo de cada lista) é da API: aqui só se pede e se
 * converte. Qualquer resposta não-ok vira `Error`; o 401 de sessão já foi
 * tratado pelo `requisicaoService`.
 */
export class BacklogService {
  /**
   * `GET /backlog`, com os concluídos e os descartados de cada lista: uma
   * lista por categoria raiz ativa, na ordem da árvore. Com o `hoje` do
   * navegador, cada item traz a situação da agenda (a marca do cartão).
   */
  async listar(hoje: DataCivil, signal?: AbortSignal): Promise<ColunaBacklog[]> {
    const res = await requisicaoService.fetch(
      `/backlog?incluirConcluidos=true&incluirDescartados=true&hoje=${hoje}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error(FALHA_NA_CARGA);
    }
    const corpo: unknown = await res.json();
    if (!Array.isArray(corpo)) {
      throw new Error(FALHA_NA_CARGA);
    }
    return corpo.map((dado) => ColunaBacklog.deObjeto(dado));
  }

  /**
   * `POST /backlog/reordenar` (fase 50): grava a ordem e a lista de cada
   * item enviado, todos ou nenhum. Sem corpo na resposta e sem desfazer.
   */
  async reordenar(itens: readonly ItemReordenacao[]): Promise<void> {
    const res = await requisicaoService.fetch("/backlog/reordenar", {
      method: "POST",
      body: JSON.stringify({ itens }),
    });
    if (!res.ok) {
      throw new Error(FALHA_NA_REORDENACAO);
    }
  }

  /** `POST /backlog/itens`: cria o item no fim da lista da categoria. */
  async criar(dados: DadosNovoItem): Promise<ItemBacklog> {
    const res = await requisicaoService.fetch("/backlog/itens", {
      method: "POST",
      body: JSON.stringify(dados),
    });
    if (!res.ok) {
      throw new Error(FALHA_NA_CRIACAO);
    }
    return ItemBacklog.deObjeto(await res.json());
  }

  /** `GET /backlog/itens/:id?hoje`: o item e o histórico dos agendamentos. */
  async detalhar(
    id: number,
    hoje: DataCivil,
    signal?: AbortSignal,
  ): Promise<DetalhesItemBacklog> {
    const res = await requisicaoService.fetch(caminhoDoItem(id, "", hoje), {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error(FALHA_NOS_DETALHES);
    }
    return DetalhesItemBacklog.deObjeto(await res.json());
  }

  /** `PATCH /backlog/itens/:id`, só com o que mudou. */
  async editar(id: number, mudancas: MudancasItem): Promise<ItemBacklog> {
    const res = await requisicaoService.fetch(caminhoDoItem(id), {
      method: "PATCH",
      body: JSON.stringify(mudancas),
    });
    return itemDa(res, FALHA_AO_SALVAR);
  }

  /**
   * `POST /backlog/itens/:id/agendar`: cria a tarefa ligada; devolve o
   * `alteracaoId` (sem aviso de desfazer, como criar uma tarefa).
   */
  async agendar(id: number, dados: DadosAgendamento): Promise<number> {
    const res = await requisicaoService.fetch(caminhoDoItem(id, "/agendar"), {
      method: "POST",
      body: JSON.stringify(dados),
    });
    return alteracaoIdDa(res, FALHA_AO_AGENDAR);
  }

  /**
   * `POST /backlog/itens/:id/reagendar-atrasada?hoje`: marca "Não fiz" na
   * atrasada e cria a nova, numa alteração só; devolve o `alteracaoId`.
   */
  async reagendarAtrasada(
    id: number,
    hoje: DataCivil,
    dados: DadosAgendamento,
  ): Promise<number> {
    const res = await requisicaoService.fetch(
      caminhoDoItem(id, "/reagendar-atrasada", hoje),
      { method: "POST", body: JSON.stringify(dados) },
    );
    return alteracaoIdDa(res, FALHA_AO_AGENDAR);
  }

  /**
   * `POST /backlog/itens/:id/concluir?hoje`: conclui a tarefa pendente ou
   * cria a concluída hoje; devolve o `alteracaoId` (o aviso de desfazer).
   */
  async concluir(id: number, hoje: DataCivil): Promise<number> {
    const res = await requisicaoService.fetch(
      caminhoDoItem(id, "/concluir", hoje),
      { method: "POST" },
    );
    return alteracaoIdDa(res, FALHA_AO_CONCLUIR);
  }

  /** `POST /backlog/itens/:id/descartar` (sem desfazer: restaurar volta). */
  async descartar(id: number): Promise<ItemBacklog> {
    const res = await requisicaoService.fetch(caminhoDoItem(id, "/descartar"), {
      method: "POST",
    });
    return itemDa(res, FALHA_AO_DESCARTAR);
  }

  /** `POST /backlog/itens/:id/restaurar`: o descartado volta ao fim da lista. */
  async restaurar(id: number): Promise<ItemBacklog> {
    const res = await requisicaoService.fetch(caminhoDoItem(id, "/restaurar"), {
      method: "POST",
    });
    return itemDa(res, FALHA_AO_RESTAURAR);
  }

  /** `DELETE /backlog/itens/:id`; devolve o `alteracaoId` (o aviso de desfazer). */
  async excluir(id: number): Promise<number> {
    const res = await requisicaoService.fetch(caminhoDoItem(id), {
      method: "DELETE",
    });
    return alteracaoIdDa(res, FALHA_AO_EXCLUIR);
  }
}

export const backlogService = new BacklogService();
