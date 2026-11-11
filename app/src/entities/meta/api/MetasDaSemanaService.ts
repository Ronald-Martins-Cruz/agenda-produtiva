import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { MetaDaSemana } from "../model/MetaDaSemana";

export class MetasDaSemanaService {
  /**
   * `GET /metas/semana`: as metas da semana de domingo a sábado que contém
   * `data`, com o progresso nela, julgadas com o `hoje` do navegador e
   * contadas com o que já terminou na `hora` ("HH:mm") dele. Primeiro as
   * semanais que valiam na semana, depois as fixas que a cruzam.
   */
  async daSemana(
    data: DataCivil,
    hoje: DataCivil,
    hora: string,
    signal?: AbortSignal,
  ): Promise<MetaDaSemana[]> {
    const consulta = new URLSearchParams({ data, hoje, hora }).toString();
    const res = await requisicaoService.fetch(`/metas/semana?${consulta}`, {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar as metas da semana.");
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map((dado) => MetaDaSemana.deObjeto(dado));
  }
}

export const metasDaSemanaService = new MetasDaSemanaService();
