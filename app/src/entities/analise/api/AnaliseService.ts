import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { Analise, FatiasDaAnalise } from "../model";

export class AnaliseService {
  /**
   * `GET /analise`: por categoria e subcategoria, o planejado, o concluído, o
   * que conta e o cumprimento de `de` a `ate`, com o agora do navegador
   * (`hoje` e `hora`, "HH:mm"): conta o que já terminou nele.
   */
  async doPeriodo(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    hora: string,
    signal?: AbortSignal,
  ): Promise<Analise> {
    const consulta = new URLSearchParams({ de, ate, hoje, hora }).toString();
    const res = await requisicaoService.fetch(`/analise?${consulta}`, {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar a Análise.");
    }
    return Analise.deObjeto(await res.json());
  }

  /**
   * `GET /analise/fatias`: o concluído de `de` a `ate` fatiado pelo tamanho
   * do período, por categoria ou, com `categoria`, pelas subcategorias dela
   * (com a "geral"), com o agora do navegador: como na tabela, só o que já
   * terminou nele.
   */
  async fatias(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    hora: string,
    categoria: number | null,
    signal?: AbortSignal,
  ): Promise<FatiasDaAnalise> {
    const consulta = new URLSearchParams({ de, ate, hoje, hora });
    if (categoria !== null) {
      consulta.set("categoria", String(categoria));
    }
    const res = await requisicaoService.fetch(
      `/analise/fatias?${consulta.toString()}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar as fatias da Análise.");
    }
    return FatiasDaAnalise.deObjeto(await res.json());
  }
}

export const analiseService = new AnaliseService();
