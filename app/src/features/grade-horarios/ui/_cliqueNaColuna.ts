import type { MouseEvent } from "react";

import type { InicioTarefa } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import {
  MINUTOS_NO_DIA,
  inicioDoTrecho,
  intervaloDoBloco,
  minutoNaColuna,
} from "../model";
import { textoDaHora } from "./_textos";

/**
 * O que um clique num horário vazio da coluna de `dia` quer criar: a hora do
 * começo do trecho clicado e o retângulo desse trecho na tela (a altura de
 * um bloco), onde o popover se ancora.
 */
export function cliqueNaColuna(
  evento: MouseEvent<HTMLElement>,
  dia: DataCivil,
): { inicio: InicioTarefa; ancora: DOMRect } {
  const caixa = evento.currentTarget.getBoundingClientRect();
  const minutos = inicioDoTrecho(
    minutoNaColuna(evento.clientY - caixa.top, caixa.height),
  );
  const bloco = intervaloDoBloco(minutos);
  const pxPorMinuto = caixa.height / MINUTOS_NO_DIA;
  return {
    inicio: { data: dia, hora: textoDaHora(minutos) },
    ancora: new DOMRect(
      caixa.left,
      caixa.top + bloco.inicio * pxPorMinuto,
      caixa.width,
      (bloco.fim - bloco.inicio) * pxPorMinuto,
    ),
  };
}
