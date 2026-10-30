import { useEffect, useState } from "react";

import { backlogService, type AgendamentoDoItem } from "@/entities/backlog";
import { useHoje } from "@/shared/hooks";

/**
 * O histórico dos agendamentos do item (`GET /backlog/itens/:id?hoje`), o
 * mais recente primeiro, pedido quando os detalhes abrem: o cartão não o
 * traz. Até a resposta chegar (ou se ela falhar), `null`, e a seção não
 * aparece.
 */
export function useHistorico(itemId: number): readonly AgendamentoDoItem[] | null {
  const hoje = useHoje();
  const [historico, setHistorico] = useState<readonly AgendamentoDoItem[] | null>(
    null,
  );

  useEffect(() => {
    const controle = new AbortController();
    void backlogService.detalhar(itemId, hoje, controle.signal).then(
      (detalhes) => {
        setHistorico(detalhes.historico);
      },
      () => {
        // Sem os detalhes, a janela segue sem o histórico.
      },
    );
    return () => {
      controle.abort();
    };
  }, [itemId, hoje]);

  return historico;
}
