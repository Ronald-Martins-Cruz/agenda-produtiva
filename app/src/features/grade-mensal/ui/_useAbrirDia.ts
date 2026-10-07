import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { caminhoDaVisao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

/** Abre a visão Dia numa data, empilhando no histórico (o voltar desfaz). */
export function useAbrirDia(): (dia: DataCivil) => void {
  const navegar = useNavigate();
  return useCallback(
    (dia: DataCivil) => {
      void navegar(caminhoDaVisao("dia", dia));
    },
    [navegar],
  );
}
