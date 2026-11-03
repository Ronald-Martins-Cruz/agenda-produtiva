import { validarPeriodo, type CamposDoPeriodo } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

/** Os campos dizem exatamente este período (do jeito que foram escritos). */
export function camposDizem(
  campos: CamposDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
): boolean {
  const entrada = validarPeriodo(campos.de, campos.ate);
  return entrada.tipo === "valida" && entrada.de === de && entrada.ate === ate;
}

/**
 * O período que os campos escolhem, se ele vale e é outro que o de agora; senão
 * `null` (incompleto, com erro, ou o mesmo período).
 */
export function periodoEscolhido(
  campos: CamposDoPeriodo,
  de: DataCivil,
  ate: DataCivil,
): { de: DataCivil; ate: DataCivil } | null {
  const entrada = validarPeriodo(campos.de, campos.ate);
  if (entrada.tipo !== "valida" || camposDizem(campos, de, ate)) {
    return null;
  }
  return { de: entrada.de, ate: entrada.ate };
}
