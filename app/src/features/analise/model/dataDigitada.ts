import { ehDataExibivel } from "@/entities/visao";
import { dePartes, partesDe, type DataCivil } from "@/shared/lib/data-civil";

/** "dd/mm/aaaa", com dia e mês de um ou dois dígitos ("1/9/2026" vale). */
const PADRAO = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
/** O começo de uma data ainda sendo escrita ("", "1", "1/9", "1/9/20"...). */
const PREFIXO = /^\d{0,2}(\/\d{0,2}(\/\d{0,3})?)?$/;

/**
 * Lê a data digitada. "incompleta": ainda está sendo escrita. "invalida":
 * formato errado ou dia inexistente. "fora": existe, mas fora do intervalo
 * que a tela consegue exibir (`ehDataExibivel`, de 0001-02-01 a 9999-11-30).
 */
export type DataLida =
  | { tipo: "incompleta" }
  | { tipo: "invalida" }
  | { tipo: "fora" }
  | { tipo: "valida"; data: DataCivil };

export function lerDataDigitada(texto: string): DataLida {
  const limpo = texto.trim();
  const achado = PADRAO.exec(limpo);
  if (achado === null) {
    return PREFIXO.test(limpo) ? { tipo: "incompleta" } : { tipo: "invalida" };
  }
  const data = dePartes({
    ano: Number(achado[3]),
    mes: Number(achado[2]),
    dia: Number(achado[1]),
  });
  if (data === null) {
    return { tipo: "invalida" };
  }
  return ehDataExibivel(data) ? { tipo: "valida", data } : { tipo: "fora" };
}

/** "dd/mm/aaaa" de uma data civil. */
export function formatarDataDigitada(data: DataCivil): string {
  const { ano, mes, dia } = partesDe(data);
  const dois = (n: number): string => String(n).padStart(2, "0");
  return `${dois(dia)}/${dois(mes)}/${String(ano).padStart(4, "0")}`;
}
