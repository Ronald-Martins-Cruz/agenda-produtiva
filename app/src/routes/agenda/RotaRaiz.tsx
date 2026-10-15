import { Navigate } from "react-router-dom";

import { usePreferencias } from "@/entities/preferencias";
import { caminhoDaVisao } from "@/entities/visao";
import { useHoje } from "@/shared/hooks";

/**
 * A raiz `/` abre a visão das preferências no dia de hoje (do relógio da
 * tela, o mesmo da agenda). Espera a carga delas, para não abrir a semana e
 * pular para o mês; se a carga falha, valem os padrões (a Semana).
 */
export function RotaRaiz() {
  const hoje = useHoje();
  const { preferencias, carregando } = usePreferencias();
  if (carregando) {
    return null;
  }
  return (
    <Navigate to={caminhoDaVisao(preferencias.visaoInicial, hoje)} replace />
  );
}
