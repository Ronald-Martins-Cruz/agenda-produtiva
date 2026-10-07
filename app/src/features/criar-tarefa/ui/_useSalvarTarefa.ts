import { useState } from "react";

import { useAlteracoes } from "@/entities/alteracao";
import { useOcorrencias } from "@/entities/ocorrencia";
import { tarefaService, type DadosNovaTarefa } from "@/entities/tarefa";

type Situacao = "parado" | "salvando" | "falhou";

/**
 * Salva a tarefa nova: `POST /tarefas`, guarda o `alteracaoId`, recarrega a
 * grade e a produtividade (o ponto único) e só então chama `aoSalvar`, para
 * a tarefa de verdade aparecer junto com o sumiço do fantasma. Se a API
 * recusar, fica `falhou` e nada fecha. `aoSalvar` precisa fechar só a
 * abertura que salvou (`fecharAbertura`): se o usuário abriu outra criação
 * no meio, ela fica como está, e o erro, que é estado deste formulário, não
 * aparece nela.
 */
export function useSalvarTarefa(aoSalvar: () => void): {
  salvando: boolean;
  falhou: boolean;
  salvar: (dados: DadosNovaTarefa) => Promise<void>;
} {
  const { recarregar } = useOcorrencias();
  const { registrar } = useAlteracoes();
  const [situacao, setSituacao] = useState<Situacao>("parado");

  const salvar = async (dados: DadosNovaTarefa): Promise<void> => {
    setSituacao("salvando");
    try {
      registrar(await tarefaService.criar(dados), "criar");
    } catch {
      setSituacao("falhou");
      return;
    }
    await recarregar();
    aoSalvar();
  };

  return {
    salvando: situacao === "salvando",
    falhou: situacao === "falhou",
    salvar,
  };
}
