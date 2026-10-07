import {
  caminhoDaVisao,
  ehVisao,
  VISAO_INICIAL,
  type Visao,
} from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

/** A visão do caminho da agenda de onde a página foi aberta (`/mes/2026/10/6`). */
function visaoDe(voltar: string | null): Visao {
  const primeiro = voltar?.split("/")[1];
  return ehVisao(primeiro) ? primeiro : VISAO_INICIAL;
}

/**
 * Para onde ir depois de salvar (contrato 13): a visão de onde a página foi
 * aberta, na data da tarefa. Sem origem (a página aberta pelo endereço), a
 * visão inicial.
 */
export function destinoAoSalvar(voltar: string | null, data: DataCivil): string {
  return caminhoDaVisao(visaoDe(voltar), data);
}

/**
 * Para onde ir ao fechar sem salvar: de volta à agenda de onde a página foi
 * aberta, como estava; sem origem, a visão inicial na data da tarefa.
 */
export function destinoAoFechar(voltar: string | null, data: DataCivil): string {
  return voltar ?? caminhoDaVisao(VISAO_INICIAL, data);
}
