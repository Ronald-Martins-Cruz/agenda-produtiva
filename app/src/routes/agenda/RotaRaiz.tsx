import { Navigate } from "react-router-dom";

import { caminhoDaVisao, VISAO_INICIAL } from "@/entities/visao";
import { useHoje } from "@/shared/hooks";

/** A raiz `/` abre a semana de hoje (do relógio da tela, o mesmo da agenda). */
export function RotaRaiz() {
  const hoje = useHoje();
  return <Navigate to={caminhoDaVisao(VISAO_INICIAL, hoje)} replace />;
}
