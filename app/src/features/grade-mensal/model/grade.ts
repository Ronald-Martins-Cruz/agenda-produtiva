import type { Periodo } from "@/entities/visao";
import { gradeDoMes, type DataCivil } from "@/shared/lib/data-civil";

/**
 * As semanas que a visão Mês mostra para o mês de `data`: de domingo a
 * sábado, da semana do dia 1 até a do último dia, com pelo menos
 * `SEMANAS_MINIMAS_MES` (logo, 5 ou 6).
 */
export function semanasDaGrade(data: DataCivil): DataCivil[][] {
  return gradeDoMes(data);
}

/**
 * O período que a grade do Mês carrega: do primeiro ao último dia que ela
 * mostra, inclusive os dos meses vizinhos (a produtividade do mês, que se
 * limita ao mês, é outra conta).
 */
export function periodoDaGrade(data: DataCivil): Periodo {
  const dias = semanasDaGrade(data).flat();
  return { inicio: dias[0] ?? data, fim: dias[dias.length - 1] ?? data };
}
