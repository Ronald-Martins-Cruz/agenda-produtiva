import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { Analise } from "../model";

export class AnaliseService {
  /**
   * `GET /analise`: por categoria e subcategoria, o planejado, o concluído, o
   * que conta e o cumprimento de `de` a `ate`, com `hoje` do navegador.
   */
  async doPeriodo(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    signal?: AbortSignal,
  ): Promise<Analise> {
    const consulta = new URLSearchParams({ de, ate, hoje }).toString();
    const res = await requisicaoService.fetch(`/analise?${consulta}`, {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar a Análise.");
    }
    return Analise.deObjeto(await res.json());
  }
}

export const analiseService = new AnaliseService();
