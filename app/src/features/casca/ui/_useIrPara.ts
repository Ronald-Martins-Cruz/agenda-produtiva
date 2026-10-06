import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { caminhoDaVisao, type Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

/**
 * Navega para uma visão numa data, empilhando no histórico (o voltar do
 * navegador desfaz). Ir para onde já se está não empilha nada.
 */
export function useIrPara(): (visao: Visao, data: DataCivil) => void {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (visao: Visao, data: DataCivil) => {
      const destino = caminhoDaVisao(visao, data);
      if (destino !== pathname) {
        void navegar(destino);
      }
    },
    [navegar, pathname],
  );
}
