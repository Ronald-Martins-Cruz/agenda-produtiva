import { Ocorrencia } from "@/entities/ocorrencia";
import type { CamposDigitados } from "@/features/editar-tarefa";
import { DURACAO_VAZIA, type DuracaoDigitada } from "@/shared/lib/duracao";

/**
 * O estado da navegação (`location.state`) com que as páginas de tarefa são
 * abertas, lido com desconfiança: ele sobrevive no histórico do navegador e
 * pode faltar (a página aberta pelo endereço) ou estar velho.
 * - `voltar`: o caminho da agenda de onde a página foi aberta (os detalhes e
 *   o "Mais opções" mandam);
 * - `ocorrencia`: a ocorrência como os detalhes a mostravam (o `Ocorrencia`
 *   que vira objeto simples no histórico);
 * - `digitado`: os campos do popover rápido ("Mais opções"), com a categoria
 *   escolhida (fase 27), se houver, e a duração digitada (fase 56).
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

/** A duração digitada (as duas caixas como texto), ou vazia se não veio assim. */
function duracaoDoEstado(digitado: unknown): DuracaoDigitada {
  const duracao = campo(digitado, "duracao");
  const horas = campo(duracao, "horas");
  const minutos = campo(duracao, "minutos");
  return typeof horas === "string" && typeof minutos === "string"
    ? { horas, minutos }
    : DURACAO_VAZIA;
}

/**
 * Os campos digitados no popover rápido, ou `null` se não vieram inteiros. A
 * categoria que não veio como número fica sem escolha, e a duração que não
 * veio fica vazia.
 */
export function digitadoDoEstado(estado: unknown): CamposDigitados | null {
  const digitado = campo(estado, "digitado");
  const categoria = campo(digitado, "categoriaId");
  const categoriaId = typeof categoria === "number" ? categoria : null;
  const duracao = duracaoDoEstado(digitado);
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
  return {
    titulo,
    data,
    hora,
    horaFim,
    diaInteiro,
    duracao,
    categoriaId,
    peso,
    descricao,
  };
}
