import type { ComponentProps } from "react";

import type { Visao } from "@/entities/visao";
import { AlternarSituacao } from "@/features/alternar-situacao";
import { GradeHorarios } from "@/features/grade-horarios";
import { GradeMensal } from "@/features/grade-mensal";
import { ArrastarTarefas } from "@/features/mover-tarefa";
import { semanaDe, type DataCivil } from "@/shared/lib/data-civil";

type PropsDaGrade = ComponentProps<typeof GradeHorarios>;

type PropsGradeDaVisao = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  /** O que a rota liga à criação e aos detalhes (fase 12). */
  encaixes: Pick<PropsDaGrade, "rascunho" | "aoAbrirTarefa">;
  /** O clique num horário vazio ou no espaço livre de um dia (abre a criação). */
  aoCriar: NonNullable<PropsDaGrade["aoClicarHorario"]>;
};

/**
 * A grade da visão: a mensal no Mês, a de horários no Dia e na Semana. O
 * arraste (fase 14, `ArrastarTarefas`) e o clique no ícone das tarefas
 * (`AlternarSituacao`, ajuste da v2.1) a envolvem e lhe passam o encaixe:
 * mover e alternar a situação chamam o `recarregar` e guardam o
 * `alteracaoId`. Fica dentro dos provedores da rota.
 */
export function GradeDaVisao({
  visao,
  data,
  hoje,
  encaixes,
  aoCriar,
}: PropsGradeDaVisao) {
  return (
    <ArrastarTarefas>
      {(arraste) => (
        <AlternarSituacao>
          {(aoAlternarSituacao) =>
            visao === "mes" ? (
              <GradeMensal
                data={data}
                hoje={hoje}
                {...encaixes}
                aoAlternarSituacao={aoAlternarSituacao}
                aoClicarDia={aoCriar}
                arraste={arraste}
              />
            ) : (
              <GradeHorarios
                dias={visao === "dia" ? [data] : semanaDe(data)}
                {...encaixes}
                aoAlternarSituacao={aoAlternarSituacao}
                aoClicarHorario={aoCriar}
                arraste={arraste}
              />
            )
          }
        </AlternarSituacao>
      )}
    </ArrastarTarefas>
  );
}
