import { useCallback, useRef } from "react";

import { useAlteracoes, type AcaoAlteracao } from "@/entities/alteracao";
import {
  proximaSituacao,
  useOcorrencias,
  type Ocorrencia,
  type Situacao,
} from "@/entities/ocorrencia";
import { tarefaService, type AlvoOcorrencia } from "@/entities/tarefa";

import type { AoAlternarSituacao } from "./AoAlternarSituacao";

/** O aviso quando a API não aceita, o mesmo dos detalhes. */
const FALHA_AO_ALTERNAR = "Não foi possível alterar a tarefa.";

type Passo = {
  enviar: (alvo: AlvoOcorrencia) => Promise<number>;
  acao: AcaoAlteracao;
};

/**
 * O pedido de cada passo, pela situação para onde ele leva. Voltar a
 * pendente só acontece a partir da "Não fiz": é desmarcá-la. Concluir uma
 * pendente e marcar "Não fiz" numa concluída são as rotas de sempre (a API
 * tira a conclusão ao marcar).
 */
const PASSOS: Record<Situacao, Passo> = {
  concluida: {
    enviar: (alvo) => tarefaService.definirConclusao(alvo, true),
    acao: "concluir",
  },
  naoFeita: {
    enviar: (alvo) => tarefaService.definirNaoFeita(alvo, true),
    acao: "marcarNaoFeita",
  },
  pendente: {
    enviar: (alvo) => tarefaService.definirNaoFeita(alvo, false),
    acao: "desmarcarNaoFeita",
  },
};

/**
 * O clique no ícone de uma tarefa: manda o passo da situação dela
 * (`proximaSituacao`), só para a ocorrência numa série, sem perguntar o
 * escopo. Depois que a API aceita, guarda o `alteracaoId` (o aviso de
 * desfazer) e chama o ponto único de recarregar; se recusa, o aviso do
 * canto diz que não deu. Enquanto o passo de uma ocorrência não termina (a
 * API e a recarga), outro clique nela não faz nada: ele mandaria o mesmo
 * passo de novo, pela situação ainda não recarregada.
 */
export function useAlternarSituacao(): AoAlternarSituacao {
  const { recarregar } = useOcorrencias();
  const { registrar, avisarFalha } = useAlteracoes();
  const emAndamento = useRef(new Set<string>());

  const enviar = useCallback(
    async (ocorrencia: Ocorrencia): Promise<boolean> => {
      const { enviar: pedir, acao } = PASSOS[proximaSituacao(ocorrencia.situacao)];
      try {
        registrar(
          await pedir({
            tarefaId: ocorrencia.tarefaId,
            dataOriginal: ocorrencia.dataOriginal,
          }),
          acao,
        );
        return true;
      } catch {
        avisarFalha(FALHA_AO_ALTERNAR);
        return false;
      }
    },
    [registrar, avisarFalha],
  );

  return useCallback(
    (ocorrencia: Ocorrencia) => {
      const { chave } = ocorrencia;
      if (emAndamento.current.has(chave)) {
        return;
      }
      emAndamento.current.add(chave);
      void (async () => {
        if (await enviar(ocorrencia)) {
          await recarregar();
        }
        emAndamento.current.delete(chave);
      })();
    },
    [enviar, recarregar],
  );
}
