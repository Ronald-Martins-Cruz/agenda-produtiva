import { useLayoutEffect, type RefObject } from "react";

import { agora } from "@/shared/lib/data-civil";

import { rolagemInicial } from "../model";

/**
 * Rola a grade, uma vez, ao montar: a hora atual fica um pouco abaixo do
 * topo. Navegar entre períodos não remonta a grade, então a rolagem do
 * usuário se mantém, como no Google.
 */
export function useRolagemInicial(rolagem: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const elemento = rolagem.current;
    if (elemento === null) {
      return;
    }
    elemento.scrollTo({
      top: rolagemInicial(agora().minutos, elemento.scrollHeight),
    });
  }, [rolagem]);
}
