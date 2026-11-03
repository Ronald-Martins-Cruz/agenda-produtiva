import { useState } from "react";

import { useAlteracoes, type AcaoAlteracao } from "@/entities/alteracao";
import { useOcorrencias, type Ocorrencia } from "@/entities/ocorrencia";
import { tarefaService, type Escopo } from "@/entities/tarefa";

type AcoesTarefa = {
  /** Uma ação está esperando a API: os botões ficam desabilitados. */
  ocupado: boolean;
  /** A mensagem da última ação recusada, ou `null`. */
  erro: string | null;
  /** Conclui a pendente ou desmarca a concluída (a ocorrência, numa série). */
  alternarConclusao: () => Promise<boolean>;
  /**
   * Marca "Não fiz" na pendente ou na concluída (a API tira a conclusão), ou
   * desmarca o "Não fiz"; numa série, só na ocorrência, sem perguntar o
   * escopo, como a conclusão.
   */
  alternarNaoFeita: () => Promise<boolean>;
  /**
   * Corrige o tempo realizado da concluída com duração (fase 58), em
   * minutos; numa série, só na ocorrência, sem perguntar o escopo.
   */
  corrigirTempo: (minutos: number) => Promise<boolean>;
  /**
   * Exclui a avulsa (`escopo` nulo) ou a ocorrência com o escopo escolhido.
   * Resolve `true` se a API aceitou, `false` se recusou.
   */
  excluir: (escopo: Escopo | null) => Promise<boolean>;
};

/**
 * Concluir, desmarcar, marcar ou desmarcar o "Não fiz", corrigir o tempo
 * realizado e excluir a tarefa aberta. Depois que a API aceita:
 * guarda o `alteracaoId`, chama `aoTerminar` (fecha os detalhes) e o ponto
 * único de recarregar (a grade e a produtividade). Se a API recusa, nada
 * fecha e `erro` diz o que falhou. Nenhuma regra de escopo aqui: o escopo
 * vai como veio.
 */
export function useAcoesTarefa(
  ocorrencia: Ocorrencia,
  aoTerminar: () => void,
): AcoesTarefa {
  const { recarregar } = useOcorrencias();
  const { registrar } = useAlteracoes();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const alvo = {
    tarefaId: ocorrencia.tarefaId,
    dataOriginal: ocorrencia.dataOriginal,
  };

  const executar = async (
    operacao: () => Promise<number>,
    acao: AcaoAlteracao,
    falha: string,
  ): Promise<boolean> => {
    setOcupado(true);
    setErro(null);
    try {
      registrar(await operacao(), acao);
    } catch {
      setOcupado(false);
      setErro(falha);
      return false;
    }
    aoTerminar();
    await recarregar();
    return true;
  };

  return {
    ocupado,
    erro,
    alternarConclusao: () =>
      executar(
        () => tarefaService.definirConclusao(alvo, !ocorrencia.concluida),
        ocorrencia.concluida ? "desmarcar" : "concluir",
        "Não foi possível alterar a tarefa.",
      ),
    alternarNaoFeita: () =>
      executar(
        () => tarefaService.definirNaoFeita(alvo, !ocorrencia.naoFeita),
        ocorrencia.naoFeita ? "desmarcarNaoFeita" : "marcarNaoFeita",
        "Não foi possível alterar a tarefa.",
      ),
    corrigirTempo: (minutos) =>
      executar(
        () => tarefaService.definirTempoRealizado(alvo, minutos),
        "alterarTempo",
        "Não foi possível alterar o tempo.",
      ),
    excluir: (escopo) =>
      executar(
        () => tarefaService.excluir(alvo, escopo),
        "excluir",
        "Não foi possível excluir a tarefa.",
      ),
  };
}
