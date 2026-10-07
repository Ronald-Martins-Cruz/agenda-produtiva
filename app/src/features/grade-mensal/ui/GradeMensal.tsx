import { useMemo } from "react";

import { useOcorrencias, type Ocorrencia } from "@/entities/ocorrencia";
import { mesmoMes, type DataCivil } from "@/shared/lib/data-civil";

import { agruparPorDia, semanasDaGrade } from "../model";
import { CelulaDia } from "./_CelulaDia";

type PropsGradeMensal = {
  /** Um dia do mês exibido (a data da URL). */
  data: DataCivil;
  hoje: DataCivil;
};

const NENHUMA: readonly Ocorrencia[] = [];

/**
 * O corpo do Mês: 5 ou 6 semanas, de domingo a sábado, que dividem a altura
 * da área principal por igual. As tarefas vêm do `ProvedorOcorrencias`, que
 * no Mês carrega a grade inteira (`periodoDaGrade`), inclusive os dias dos
 * meses vizinhos; a grade só desenha.
 */
export function GradeMensal({ data, hoje }: PropsGradeMensal) {
  const { ocorrencias } = useOcorrencias();
  const semanas = useMemo(() => semanasDaGrade(data), [data]);
  const porDia = useMemo(() => agruparPorDia(ocorrencias), [ocorrencias]);

  return (
    <div
      role="group"
      aria-label="Dias do mês"
      className="grid h-full grid-cols-7"
      style={{
        gridTemplateRows: `repeat(${String(semanas.length)}, minmax(0, 1fr))`,
      }}
    >
      {semanas.flat().map((dia) => (
        <CelulaDia
          key={dia}
          dia={dia}
          doMes={mesmoMes(dia, data)}
          ehHoje={dia === hoje}
          tarefas={porDia.get(dia) ?? NENHUMA}
        />
      ))}
    </div>
  );
}
