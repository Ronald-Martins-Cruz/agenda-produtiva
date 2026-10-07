import { Navigate, useLocation, useParams } from "react-router-dom";

import { ProvedorOcorrencias } from "@/entities/ocorrencia";
import {
  caminhoDaVisao,
  dataDosSegmentos,
  ehVisao,
  periodoDaVisao,
} from "@/entities/visao";
import { Casca } from "@/features/casca";
import { GradeHorarios } from "@/features/grade-horarios";
import { GradeMensal, periodoDaGrade } from "@/features/grade-mensal";
import { MenuUsuario } from "@/features/sessao";
import { hoje, semanaDe } from "@/shared/lib/data-civil";

/**
 * `/:visao/:ano/:mes/:dia`. Data ausente ou inválida leva a hoje na mesma
 * visão; visão desconhecida leva à raiz. A URL fica sempre na forma canônica
 * (`/semana/2026/10/6`, sem zeros à esquerda).
 *
 * As ocorrências do período visível vêm do `ProvedorOcorrencias`, que envolve
 * a casca inteira: quem altera uma tarefa chama o `recarregar` dele
 * (`useOcorrencias`). No Dia e na Semana, o corpo é a grade de horários e o
 * período carregado é o da visão; no Mês, o corpo é a grade mensal, e o
 * período carregado é a grade inteira (5 ou 6 semanas, com os dias dos meses
 * vizinhos que aparecem nela).
 */
export function RotaAgenda() {
  const { visao, ...segmentos } = useParams();
  const { pathname } = useLocation();
  const dataDeHoje = hoje();

  if (!ehVisao(visao)) {
    return <Navigate to="/" replace />;
  }
  const data = dataDosSegmentos(segmentos) ?? dataDeHoje;
  const canonico = caminhoDaVisao(visao, data);
  if (canonico !== pathname) {
    return <Navigate to={canonico} replace />;
  }
  const periodo =
    visao === "mes" ? periodoDaGrade(data) : periodoDaVisao(visao, data);

  return (
    <ProvedorOcorrencias de={periodo.inicio} ate={periodo.fim}>
      <Casca
        visao={visao}
        data={data}
        hoje={dataDeHoje}
        menuUsuario={<MenuUsuario />}
      >
        {visao === "mes" ? (
          <GradeMensal data={data} hoje={dataDeHoje} />
        ) : (
          <GradeHorarios dias={visao === "dia" ? [data] : semanaDe(data)} />
        )}
      </Casca>
    </ProvedorOcorrencias>
  );
}
