import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { caminhoDaAnalise, type PeriodoAnalise } from "@/entities/visao";

/**
 * Navega para um período da Análise, empilhando no histórico (o voltar do
 * navegador desfaz). Ir para onde já se está não empilha nada.
 */
export function useIrParaAnalise(): (periodo: PeriodoAnalise) => void {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (periodo: PeriodoAnalise) => {
      const destino = caminhoDaAnalise(periodo);
      if (destino !== pathname) {
        void navegar(destino);
      }
    },
    [navegar, pathname],
  );
}
