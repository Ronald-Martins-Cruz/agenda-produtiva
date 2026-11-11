import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { CargaDoDia, Produtividade, ProdutividadeDoDia } from "../model";

export class ProdutividadeService {
  /**
   * `GET /produtividade`: a produtividade de `de` a `ate`, com o agora do
   * navegador (`hoje` e `hora`, "HH:mm"): conta o que já terminou nele.
   */
  async doPeriodo(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    hora: string,
    signal?: AbortSignal,
  ): Promise<Produtividade> {
    const res = await requisicaoService.fetch(
      `/produtividade?${this.consulta(de, ate, hoje, hora)}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar a produtividade.");
    }
    return Produtividade.deObjeto(await res.json());
  }

  /** `GET /produtividade/dias`: só os dias com algo que já terminou no agora. */
  async dosDias(
    de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
    hora: string,
    signal?: AbortSignal,
  ): Promise<ProdutividadeDoDia[]> {
    const res = await requisicaoService.fetch(
      `/produtividade/dias?${this.consulta(de, ate, hoje, hora)}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar a produtividade dos dias.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map((dado) => ProdutividadeDoDia.deObjeto(dado));
  }

  /**
   * `GET /analise/dias`: a carga planejada de cada dia de `de` a `ate` que tem
   * alguma tarefa (o planejado da Análise, dia a dia). Não leva o `hoje`: o
   * planejado não depende dele, e a tela escolhe em que dias o mostra.
   */
  async cargaDosDias(
    de: DataCivil,
    ate: DataCivil,
    signal?: AbortSignal,
  ): Promise<CargaDoDia[]> {
    const res = await requisicaoService.fetch(
      `/analise/dias?${new URLSearchParams({ de, ate }).toString()}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar a carga planejada dos dias.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map((dado) => CargaDoDia.deObjeto(dado));
  }

  private consulta(de: DataCivil, ate: DataCivil, hoje: DataCivil, hora: string): string {
    return new URLSearchParams({ de, ate, hoje, hora }).toString();
  }
}

export const produtividadeService = new ProdutividadeService();
