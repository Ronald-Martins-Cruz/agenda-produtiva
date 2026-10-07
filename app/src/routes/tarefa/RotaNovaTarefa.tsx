import { useLocation } from "react-router-dom";

import { PaginaNovaTarefa } from "@/features/editar-tarefa";

import { digitadoDoEstado, voltarDoEstado } from "./_estadoDaNavegacao";

/**
 * `/tarefas/nova`: a página completa de uma tarefa nova (fase 13). O "Mais
 * opções" do popover rápido a abre com o estado `{ voltar, digitado }` (ver
 * `_estadoDaNavegacao`); aberta pelo endereço, ela começa vazia.
 */
export function RotaNovaTarefa() {
  const localizacao = useLocation();
  const estado: unknown = localizacao.state;
  return (
    <PaginaNovaTarefa
      key={localizacao.key}
      digitado={digitadoDoEstado(estado)}
      voltar={voltarDoEstado(estado)}
    />
  );
}
