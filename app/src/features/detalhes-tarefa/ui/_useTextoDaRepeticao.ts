import { useEffect, useState } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { descreverRepeticao, tarefaService } from "@/entities/tarefa";

/**
 * A repetição em texto de uma ocorrência de série ("Diariamente, 4 vezes").
 * `GET /ocorrencias` não traz a regra, então ela vem de `GET /tarefas/:id`
 * quando os detalhes abrem. Na avulsa, e até a resposta chegar (ou se ela
 * falhar), é `null`: a linha não aparece.
 */
export function useTextoDaRepeticao(ocorrencia: Ocorrencia): string | null {
  const [texto, setTexto] = useState<string | null>(null);

  useEffect(() => {
    if (!ocorrencia.repetida) {
      return;
    }
    const controle = new AbortController();
    void tarefaService.buscar(ocorrencia.tarefaId, controle.signal).then(
      (tarefa) => {
        if (tarefa.repeticao !== null) {
          setTexto(descreverRepeticao(tarefa.repeticao, tarefa.data));
        }
      },
      () => {
        // Sem a regra, os detalhes seguem sem a linha da repetição.
      },
    );
    return () => {
      controle.abort();
    };
  }, [ocorrencia]);

  return texto;
}
