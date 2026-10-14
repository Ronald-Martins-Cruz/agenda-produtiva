import { Ocorrencia } from "@/entities/ocorrencia";
import type { CamposDigitados } from "@/features/editar-tarefa";

/**
 * O estado da navegação (`location.state`) com que as páginas de tarefa são
 * abertas, lido com desconfiança: ele sobrevive no histórico do navegador e
 * pode faltar (a página aberta pelo endereço) ou estar velho.
 * - `voltar`: o caminho da agenda de onde a página foi aberta (os detalhes e
 *   o "Mais opções" mandam);
 * - `ocorrencia`: a ocorrência como os detalhes a mostravam (o `Ocorrencia`
 *   que vira objeto simples no histórico);
 * - `digitado`: os campos do popover rápido ("Mais opções").
 */
function campo(estado: unknown, nome: string): unknown {
  return typeof estado === "object" && estado !== null && nome in estado
    ? (estado as Record<string, unknown>)[nome]
    : undefined;
}

/** O caminho da agenda de onde a página foi aberta, se for um caminho deste app. */
export function voltarDoEstado(estado: unknown): string | null {
  const voltar = campo(estado, "voltar");
  return typeof voltar === "string" &&
    voltar.startsWith("/") &&
    !voltar.startsWith("//")
    ? voltar
    : null;
}

/** A ocorrência que os detalhes mandaram, ou `null`. */
export function ocorrenciaDoEstado(estado: unknown): Ocorrencia | null {
  const ocorrencia = campo(estado, "ocorrencia");
  if (typeof ocorrencia !== "object" || ocorrencia === null) {
    return null;
  }
  try {
    return Ocorrencia.deObjeto(ocorrencia);
  } catch {
    return null;
  }
}

/** Os campos digitados no popover rápido, ou `null` se não vieram inteiros. */
export function digitadoDoEstado(estado: unknown): CamposDigitados | null {
  const digitado = campo(estado, "digitado");
  const [titulo, data, hora, horaFim, diaInteiro, peso, descricao] = [
    "titulo",
    "data",
    "hora",
    "horaFim",
    "diaInteiro",
    "peso",
    "descricao",
  ].map((nome) => campo(digitado, nome));
  if (
    typeof titulo !== "string" ||
    typeof data !== "string" ||
    typeof hora !== "string" ||
    typeof horaFim !== "string" ||
    typeof diaInteiro !== "boolean" ||
    typeof peso !== "number" ||
    typeof descricao !== "string"
  ) {
    return null;
  }
  return { titulo, data, hora, horaFim, diaInteiro, peso, descricao };
}
