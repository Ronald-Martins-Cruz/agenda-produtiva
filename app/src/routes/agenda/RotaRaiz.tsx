import { Navigate } from "react-router-dom";

import { caminhoDaVisao, VISAO_INICIAL } from "@/entities/visao";
import { hoje } from "@/shared/lib/data-civil";

/** A raiz `/` abre a semana de hoje. */
export function RotaRaiz() {
  return <Navigate to={caminhoDaVisao(VISAO_INICIAL, hoje())} replace />;
}
