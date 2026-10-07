import { useEffect, useState } from "react";

import { ocorrenciaService, type Ocorrencia } from "@/entities/ocorrencia";
import { tarefaService, type Tarefa } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

export type CargaEdicao =
  | { tipo: "carregando" }
  | { tipo: "falhou" }
  | {
      tipo: "pronta";
      tarefa: Tarefa;
      /** A ocorrência editada, numa série (`null` na avulsa, ou se ela não está mais na data original). */
      ocorrencia: Ocorrencia | null;
      /** A data original da ocorrência editada, numa série; `null` na avulsa. */
      dataOriginal: DataCivil | null;
    };

/**
 * A ocorrência `dataOriginal` da tarefa, procurada no dia da data original
 * (é onde ela está, se não foi movida com "esta").
 */
async function ocorrenciaNoDia(
  tarefaId: number,
  dataOriginal: DataCivil,
  signal: AbortSignal,
): Promise<Ocorrencia | null> {
  const doDia = await ocorrenciaService.listar(dataOriginal, dataOriginal, signal);
  return (
    doDia.find(
      (ocorrencia) =>
        ocorrencia.tarefaId === tarefaId && ocorrencia.dataOriginal === dataOriginal,
    ) ?? null
  );
}

/**
 * Carrega o que a página de edição mostra: a tarefa (`GET /tarefas/:id`,
 * com a repetição) e, numa série, a ocorrência. A ocorrência vem de quem
 * abriu a página (`daNavegacao`, os detalhes); aberta pelo endereço, ela é
 * procurada no dia da data original, e sem ela a página mostra a série
 * nessa data. Uma série aberta sem `?data=` edita a primeira ocorrência.
 */
export function useCarregarEdicao(
  tarefaId: number,
  dataPedida: DataCivil | null,
  daNavegacao: Ocorrencia | null,
): CargaEdicao {
  const [carga, setCarga] = useState<CargaEdicao>({ tipo: "carregando" });

  useEffect(() => {
    const controle = new AbortController();
    const carregar = async (): Promise<void> => {
      const tarefa = await tarefaService.buscar(tarefaId, controle.signal);
      if (tarefa.repeticao === null) {
        setCarga({ tipo: "pronta", tarefa, ocorrencia: null, dataOriginal: null });
        return;
      }
      const dataOriginal = dataPedida ?? tarefa.data;
      const veio =
        daNavegacao?.tarefaId === tarefaId &&
        daNavegacao.dataOriginal === dataOriginal;
      const ocorrencia = veio
        ? daNavegacao
        : await ocorrenciaNoDia(tarefaId, dataOriginal, controle.signal);
      setCarga({ tipo: "pronta", tarefa, ocorrencia, dataOriginal });
    };
    carregar().catch(() => {
      if (!controle.signal.aborted) {
        setCarga({ tipo: "falhou" });
      }
    });
    return () => {
      controle.abort();
    };
  }, [tarefaId, dataPedida, daNavegacao]);

  return carga;
}
