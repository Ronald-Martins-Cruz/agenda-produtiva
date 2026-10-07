import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { Ocorrencia } from "../model";

export class OcorrenciaService {
  /**
   * As ocorrências de `de` a `ate` (inclusive), na ordem da API: data, hora
   * (sem hora primeiro), título. Uma sessão que caiu responde 401, e o
   * `requisicaoService` avisa a sessão; aqui, qualquer falha vira erro.
   */
  async listar(
    de: DataCivil,
    ate: DataCivil,
    signal?: AbortSignal,
  ): Promise<Ocorrencia[]> {
    const consulta = new URLSearchParams({ de, ate });
    const res = await requisicaoService.fetch(
      `/ocorrencias?${consulta.toString()}`,
      { signal: signal ?? null },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar as tarefas.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map((dado) => Ocorrencia.deObjeto(dado));
  }
}

export const ocorrenciaService = new OcorrenciaService();
