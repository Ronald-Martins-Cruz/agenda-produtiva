import type { Ocorrencia } from "@/entities/ocorrencia";
import type { DataCivil } from "@/shared/lib/data-civil";

/**
 * As ocorrências de cada dia, na ordem da API (primeiro as sem hora, depois
 * por hora): a grade não reordena nada.
 */
export function agruparPorDia(
  ocorrencias: readonly Ocorrencia[],
): ReadonlyMap<DataCivil, readonly Ocorrencia[]> {
  const porDia = new Map<DataCivil, Ocorrencia[]>();
  for (const ocorrencia of ocorrencias) {
    const lista = porDia.get(ocorrencia.data) ?? [];
    lista.push(ocorrencia);
    porDia.set(ocorrencia.data, lista);
  }
  return porDia;
}
