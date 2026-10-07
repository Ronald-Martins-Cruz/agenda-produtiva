import { useState } from "react";

import { agora } from "@/shared/lib/data-civil";

import { formularioNovo, inicioPadrao, type CamposDigitados } from "../model";
import { EdicaoTarefa } from "./_EdicaoTarefa";

type PropsPaginaNovaTarefa = {
  /** O que veio digitado do popover rápido ("Mais opções"), se veio. */
  digitado: CamposDigitados | null;
  /** O caminho da agenda de onde a página foi aberta, se veio. */
  voltar: string | null;
};

/**
 * A página completa de uma tarefa nova (`/tarefas/nova`): o "Mais opções"
 * do popover rápido traz o que já foi digitado; aberta pelo endereço, ela
 * começa no próximo horário cheio de hoje. Salvar faz `POST /tarefas`, com a
 * repetição.
 */
export function PaginaNovaTarefa({ digitado, voltar }: PropsPaginaNovaTarefa) {
  const [inicial] = useState(() => {
    const inicio = inicioPadrao(agora());
    return formularioNovo(digitado, inicio, inicio.hora ?? "");
  });
  return <EdicaoTarefa nome="Nova tarefa" alvo={null} inicial={inicial} voltar={voltar} />;
}
