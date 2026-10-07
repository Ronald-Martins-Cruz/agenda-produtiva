import { useCallback, useState } from "react";

import { useAlteracoes } from "@/entities/alteracao";
import { useOcorrencias, type Ocorrencia } from "@/entities/ocorrencia";
import {
  tarefaService,
  type Escopo,
  type InicioTarefa,
  type RespostaEscopo,
} from "@/entities/tarefa";

import { mesmoLugar, mudancasDoMovimento, type Movimento } from "../model";
import { FALHA_AO_MOVER } from "./_textos";

type EstadoMover = {
  /** A ocorrência solta que espera o escopo ou a API (mostrada no destino), ou `null`. */
  movimento: Movimento | null;
  /** O diálogo de escopo está aberto (a ocorrência é de uma série). */
  perguntando: boolean;
  /** O aviso da última falha, ou `null`. */
  erro: string | null;
  soltar: (ocorrencia: Ocorrencia, destino: InicioTarefa) => void;
  responder: (resposta: RespostaEscopo) => void;
  fecharErro: () => void;
};

/**
 * O que acontece depois de soltar (design §5.8). No mesmo dia e na mesma
 * hora, nada. Senão, a tarefa aparece no destino na hora (otimista); a de
 * série pergunta o escopo antes, e "cancelado" a devolve sem chamar a API.
 * Mover é o `PATCH` de data e hora: se a API aceita, guarda o `alteracaoId`
 * e chama o ponto único de recarregar (a grade e a produtividade), e a grade
 * recarregada manda; se falha, a tarefa volta e o aviso aparece.
 */
export function useMover(): EstadoMover {
  const { recarregar } = useOcorrencias();
  const { registrar } = useAlteracoes();
  const [movimento, setMovimento] = useState<Movimento | null>(null);
  const [perguntando, setPerguntando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const enviar = useCallback(
    async ({ ocorrencia, destino }: Movimento, escopo: Escopo | null) => {
      try {
        const alteracaoId = await tarefaService.mover(
          { tarefaId: ocorrencia.tarefaId, dataOriginal: ocorrencia.dataOriginal },
          mudancasDoMovimento(ocorrencia, destino),
          escopo,
        );
        registrar(alteracaoId, "mover");
      } catch {
        setMovimento(null);
        setErro(FALHA_AO_MOVER);
        return;
      }
      await recarregar();
      setMovimento(null);
    },
    [recarregar, registrar],
  );

  const soltar = useCallback(
    (ocorrencia: Ocorrencia, destino: InicioTarefa) => {
      if (mesmoLugar(ocorrencia, destino)) {
        return;
      }
      const solto = { ocorrencia, destino };
      setErro(null);
      setMovimento(solto);
      if (ocorrencia.repetida) {
        setPerguntando(true);
        return;
      }
      void enviar(solto, null);
    },
    [enviar],
  );

  const responder = (resposta: RespostaEscopo): void => {
    setPerguntando(false);
    if (movimento === null || resposta === "cancelado") {
      setMovimento(null);
      return;
    }
    void enviar(movimento, resposta);
  };

  return {
    movimento,
    perguntando,
    erro,
    soltar,
    responder,
    fecharErro: () => {
      setErro(null);
    },
  };
}
