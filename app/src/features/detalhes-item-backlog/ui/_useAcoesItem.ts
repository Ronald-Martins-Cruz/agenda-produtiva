import { useState } from "react";

import { useAlteracoes, type AcaoAlteracao } from "@/entities/alteracao";
import {
  backlogService,
  useBacklog,
  type DadosAgendamento,
  type ItemBacklog,
  type MudancasItem,
} from "@/entities/backlog";
import { useHoje } from "@/shared/hooks";

const FALHA = "Não foi possível alterar o item.";

/** As ações dos detalhes; cada uma resolve quando terminou (ou falhou). */
export type AcoesItem = {
  /** Uma ação está esperando a API: os botões ficam desabilitados. */
  ocupado: boolean;
  /** A mensagem da última ação recusada, ou `null`. */
  erro: string | null;
  limparErro: () => void;
  salvar: (mudancas: MudancasItem) => Promise<void>;
  agendar: (dados: DadosAgendamento) => Promise<void>;
  /** "Não fiz e agendar de novo": a atrasada vira "Não fiz", e a nova é agendada. */
  reagendar: (dados: DadosAgendamento) => Promise<void>;
  concluir: () => Promise<void>;
  descartar: () => Promise<void>;
  restaurar: () => Promise<void>;
  excluir: () => Promise<void>;
};

/**
 * As ações do item aberto. Depois que a API aceita: guarda o `alteracaoId`
 * (concluir e excluir abrem o aviso de desfazer; agendar e reagendar criam
 * uma tarefa, e fecham o aviso aberto, como criar), chama `aoTerminar`
 * (fecha os detalhes) e o ponto único de recarregar do quadro, porque a
 * situação, a marca e os números do topo mudam. Se a API recusa, nada fecha,
 * e `erro` diz o que falhou. Nenhuma regra aqui: a API decide.
 */
export function useAcoesItem(item: ItemBacklog, aoTerminar: () => void): AcoesItem {
  const { recarregar } = useBacklog();
  const { registrar } = useAlteracoes();
  const hoje = useHoje();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { id } = item;

  const executar = async (
    operacao: () => Promise<unknown>,
    acao?: AcaoAlteracao,
  ): Promise<void> => {
    setOcupado(true);
    setErro(null);
    try {
      const resultado = await operacao();
      if (acao !== undefined && typeof resultado === "number") {
        registrar(resultado, acao);
      }
    } catch (falha) {
      setOcupado(false);
      setErro(falha instanceof Error ? falha.message : FALHA);
      return;
    }
    aoTerminar();
    await recarregar();
  };

  return {
    ocupado,
    erro,
    limparErro: () => {
      setErro(null);
    },
    salvar: (mudancas) => executar(() => backlogService.editar(id, mudancas)),
    agendar: (dados) => executar(() => backlogService.agendar(id, dados), "criar"),
    reagendar: (dados) =>
      executar(() => backlogService.reagendarAtrasada(id, hoje, dados), "criar"),
    concluir: () => executar(() => backlogService.concluir(id, hoje), "concluirItem"),
    descartar: () => executar(() => backlogService.descartar(id)),
    restaurar: () => executar(() => backlogService.restaurar(id)),
    excluir: () => executar(() => backlogService.excluir(id), "excluirItem"),
  };
}
