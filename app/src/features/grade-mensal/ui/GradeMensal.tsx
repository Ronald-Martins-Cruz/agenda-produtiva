import { useMemo } from "react";

import { useOcorrencias, type Ocorrencia } from "@/entities/ocorrencia";
import type { Rascunho } from "@/entities/tarefa";
import { mesmoMes, type DataCivil } from "@/shared/lib/data-civil";

import { agruparPorDia, semanasDaGrade } from "../model";
import { CelulaDia } from "./_CelulaDia";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarDia,
  EncaixeArraste,
} from "./_interacoes";

type PropsGradeMensal = {
  /** Um dia do mês exibido (a data da URL). */
  data: DataCivil;
  hoje: DataCivil;
  /** A tarefa sendo criada (o popover de criação aberto): a linha fantasma no dia dela. */
  rascunho?: Rascunho | null;
  /** O clique numa tarefa, na célula ou no popover do dia (abre os detalhes). */
  aoAbrirTarefa?: AoAbrirTarefa;
  /** O clique no ícone de uma tarefa sem hora (alterna a situação dela). */
  aoAlternarSituacao?: AoAlternarSituacao;
  /** O clique no espaço livre de um dia (abre a criação sem hora). */
  aoClicarDia?: AoClicarDia;
  /** O arraste das tarefas (fase 14): mudar o dia soltando noutra célula. */
  arraste?: EncaixeArraste;
};

const NENHUMA: readonly Ocorrencia[] = [];

/**
 * O corpo do Mês: 5 ou 6 semanas, de domingo a sábado, que dividem a altura
 * da área principal por igual. As tarefas vêm do `ProvedorOcorrencias`, que
 * no Mês carrega a grade inteira (`periodoDaGrade`), inclusive os dias dos
 * meses vizinhos; a grade só desenha.
 */
export function GradeMensal({
  data,
  hoje,
  rascunho = null,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarDia,
  arraste,
}: PropsGradeMensal) {
  const { ocorrencias } = useOcorrencias();
  const semanas = useMemo(() => semanasDaGrade(data), [data]);
  const exibir = arraste?.exibir;
  const porDia = useMemo(
    () => agruparPorDia(exibir === undefined ? ocorrencias : exibir(ocorrencias)),
    [ocorrencias, exibir],
  );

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
          fantasma={rascunho?.data === dia ? rascunho : null}
          aoAbrirTarefa={aoAbrirTarefa}
          aoAlternarSituacao={aoAlternarSituacao}
          aoClicarDia={aoClicarDia}
          arraste={arraste}
        />
      ))}
    </div>
  );
}
