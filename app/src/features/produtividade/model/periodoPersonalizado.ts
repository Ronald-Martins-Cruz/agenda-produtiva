import { PERIODO_MAXIMO_DIAS } from "@/shared/config/constantes";
import { comparar, diasEntre, type DataCivil } from "@/shared/lib/data-civil";

import { lerDataDigitada } from "./dataDigitada";

/** O que a calculadora faz com os dois campos. */
export type EntradaDoPeriodo =
  | { tipo: "incompleta" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "valida"; de: DataCivil; ate: DataCivil };

const ERRO_FORA = "Use datas entre 01/02/0001 e 30/11/9999.";
const ERRO_FORMATO = "Use datas no formato dd/mm/aaaa.";
const ERRO_ORDEM = "A data inicial deve ser anterior ou igual à final.";
const ERRO_MAXIMO = `O período pode ter no máximo ${String(PERIODO_MAXIMO_DIAS)} dias.`;

/**
 * Valida os dois campos da calculadora antes de qualquer chamada: formato,
 * `de <= ate` e `ate - de <= PERIODO_MAXIMO_DIAS` (as regras que a API
 * também aplica, com 422).
 */
export function validarPeriodo(textoDe: string, textoAte: string): EntradaDoPeriodo {
  const de = lerDataDigitada(textoDe);
  const ate = lerDataDigitada(textoAte);
  if (de.tipo === "invalida" || ate.tipo === "invalida") {
    return { tipo: "erro", mensagem: ERRO_FORMATO };
  }
  if (de.tipo === "fora" || ate.tipo === "fora") {
    return { tipo: "erro", mensagem: ERRO_FORA };
  }
  if (de.tipo === "incompleta" || ate.tipo === "incompleta") {
    return { tipo: "incompleta" };
  }
  if (comparar(de.data, ate.data) > 0) {
    return { tipo: "erro", mensagem: ERRO_ORDEM };
  }
  if (diasEntre(de.data, ate.data) > PERIODO_MAXIMO_DIAS) {
    return { tipo: "erro", mensagem: ERRO_MAXIMO };
  }
  return { tipo: "valida", de: de.data, ate: ate.data };
}
