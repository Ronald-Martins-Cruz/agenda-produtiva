import type { MouseEvent } from "react";

import type { InicioTarefa } from "@/entities/tarefa";
import { MINUTOS_TRECHO_CLIQUE } from "@/shared/config/constantes";
import type { DataCivil } from "@/shared/lib/data-civil";

import { MINUTOS_NO_DIA, inicioDoTrecho, minutoNaColuna } from "../model";
import { textoDaHora } from "./_textos";

/**
 * O que um clique num horário vazio da coluna de `dia` quer criar: a hora do
 * começo do trecho clicado e o retângulo desse trecho na tela (de
 * `MINUTOS_TRECHO_CLIQUE`), onde o popover se ancora pelo topo.
 */
export function cliqueNaColuna(
  evento: MouseEvent<HTMLElement>,
  dia: DataCivil,
): { inicio: InicioTarefa; ancora: DOMRect } {
  const caixa = evento.currentTarget.getBoundingClientRect();
  const minutos = inicioDoTrecho(
    minutoNaColuna(evento.clientY - caixa.top, caixa.height),
  );
  const pxPorMinuto = caixa.height / MINUTOS_NO_DIA;
  return {
    inicio: { data: dia, hora: textoDaHora(minutos) },
    ancora: new DOMRect(
      caixa.left,
      caixa.top + minutos * pxPorMinuto,
      caixa.width,
      MINUTOS_TRECHO_CLIQUE * pxPorMinuto,
    ),
  };
}
