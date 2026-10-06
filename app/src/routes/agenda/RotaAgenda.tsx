import { Navigate, useLocation, useParams } from "react-router-dom";

import { caminhoDaVisao, dataDosSegmentos, ehVisao } from "@/entities/visao";
import { Casca } from "@/features/casca";
import { MenuUsuario } from "@/features/sessao";
import { hoje } from "@/shared/lib/data-civil";

/**
 * `/:visao/:ano/:mes/:dia`. Data ausente ou inválida leva a hoje na mesma
 * visão; visão desconhecida leva à raiz. A URL fica sempre na forma canônica
 * (`/semana/2026/10/6`, sem zeros à esquerda).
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

  return (
    <Casca
      visao={visao}
      data={data}
      hoje={dataDeHoje}
      menuUsuario={<MenuUsuario />}
    />
  );
}
