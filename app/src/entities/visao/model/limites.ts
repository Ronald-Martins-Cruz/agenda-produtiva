import {
  comparar,
  DATA_MAXIMA,
  DATA_MINIMA,
  somarMeses,
  type DataCivil,
} from "@/shared/lib/data-civil";

/*
 * A tela de uma data usa também o mês anterior e o seguinte: a semana que
 * cruza o mês e as 6 semanas do minicalendário (que começam no domingo antes
 * do dia 1 e acabam no máximo no dia 14 do mês seguinte). Para a tela inteira
 * caber no intervalo do `DataCivil` (0001-01-01 a 9999-12-31), o primeiro e o
 * último mês do intervalo ficam de fora: vale de 0001-02-01 a 9999-11-30.
 */
const PRIMEIRA_DATA_EXIBIVEL = somarMeses(DATA_MINIMA, 1);
const ULTIMA_DATA_EXIBIVEL = somarMeses(DATA_MAXIMA, -1);

/** A tela desta data (em qualquer visão, com o minicalendário) cabe no intervalo. */
export function ehDataExibivel(data: DataCivil): boolean {
  return (
    comparar(PRIMEIRA_DATA_EXIBIVEL, data) <= 0 &&
    comparar(data, ULTIMA_DATA_EXIBIVEL) <= 0
  );
}
