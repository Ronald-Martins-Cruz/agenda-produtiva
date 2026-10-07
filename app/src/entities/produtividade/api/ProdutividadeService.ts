import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { Produtividade, ProdutividadeDoDia } from "../model";

export class ProdutividadeService {
  /** `GET /produtividade`: a produtividade de `de` a `ate`, com `hoje` do navegador. */
  async doPeriodo(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    signal?: AbortSignal,
  ): Promise<Produtividade> {
    const res = await requisicaoService.fetch(
      `/produtividade?${this.consulta(de, ate, hoje)}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar a produtividade.");
    }
    return Produtividade.deObjeto(await res.json());
  }

  /** `GET /produtividade/dias`: só os dias até hoje que têm algo que conta. */
  async dosDias(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    signal?: AbortSignal,
  ): Promise<ProdutividadeDoDia[]> {
    const res = await requisicaoService.fetch(
      `/produtividade/dias?${this.consulta(de, ate, hoje)}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar a produtividade dos dias.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map((dado) => ProdutividadeDoDia.deObjeto(dado));
  }

  private consulta(de: DataCivil, ate: DataCivil, hoje: DataCivil): string {
    return new URLSearchParams({ de, ate, hoje }).toString();
  }
}

export const produtividadeService = new ProdutividadeService();
