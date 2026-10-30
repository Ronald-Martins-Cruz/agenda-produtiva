import { requisicaoService } from "@/shared/api";

import {
  ColunaBacklog,
  ItemBacklog,
  type DadosNovoItem,
  type ItemReordenacao,
} from "../model";

const FALHA_NA_CARGA = "Não foi possível carregar o backlog.";
const FALHA_NA_CRIACAO = "Não foi possível criar o item.";
const FALHA_NA_REORDENACAO = "Não foi possível mover o item.";

/**
 * As rotas do backlog (fase 46). A regra (a ordem, as listas por categoria
 * raiz, os números do topo de cada lista) é da API: aqui só se pede e se
 * converte. Qualquer resposta não-ok vira `Error`; o 401 de sessão já foi
 * tratado pelo `requisicaoService`.
 */
export class BacklogService {
  /**
   * `GET /backlog`, com os concluídos e os descartados de cada lista: uma
   * lista por categoria raiz ativa, na ordem da árvore.
   */
  async listar(signal?: AbortSignal): Promise<ColunaBacklog[]> {
    const res = await requisicaoService.fetch(
      "/backlog?incluirConcluidos=true&incluirDescartados=true",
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
}

export const backlogService = new BacklogService();
