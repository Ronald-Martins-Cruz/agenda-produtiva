import { caminhoDaVisao, ehVisao, type Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

/**
 * A visão do caminho da agenda de onde a página foi aberta (`/dia/2026/10/6`);
 * sem origem, a visão inicial das preferências.
 */
function visaoDe(voltar: string | null, visaoInicial: Visao): Visao {
  const primeiro = voltar?.split("/")[1];
  return ehVisao(primeiro) ? primeiro : visaoInicial;
}

/**
 * Para onde ir depois de salvar (contrato 13): a visão de onde a página foi
 * aberta, na data da tarefa. Sem origem (a página aberta pelo endereço), a
 * visão inicial das preferências (fase 37).
 */
export function destinoAoSalvar(
  voltar: string | null,
  data: DataCivil,
  visaoInicial: Visao,
): string {
  return caminhoDaVisao(visaoDe(voltar, visaoInicial), data);
}

/**
 * Para onde ir ao fechar sem salvar: de volta à agenda de onde a página foi
 * aberta, como estava; sem origem, a visão inicial das preferências na data
 * da tarefa.
 */
export function destinoAoFechar(
  voltar: string | null,
  data: DataCivil,
  visaoInicial: Visao,
): string {
  return voltar ?? caminhoDaVisao(visaoInicial, data);
}
