import type { AcaoAlteracao } from "@/entities/alteracao";

/**
 * O texto do aviso de cada ação que pode ser desfeita (design §5.9). Criar e
 * editar não abrem aviso (o provedor os fecha): o texto deles é vazio.
 */
const TEXTO_DO_AVISO: Record<AcaoAlteracao, string> = {
  excluir: "Tarefa excluída",
  mover: "Tarefa movida",
  concluir: "Tarefa concluída",
  desmarcar: "Tarefa marcada como não concluída",
  marcarNaoFeita: "Tarefa marcada como não feita",
  desmarcarNaoFeita: "Tarefa marcada como pendente",
  alterarTempo: "Tempo alterado",
  concluirItem: "Item concluído",
  excluirItem: "Item excluído",
  criar: "",
  editar: "",
};

/** O texto do aviso de cada ação que pode ser desfeita (design §5.9). */
export function textoDoAviso(acao: AcaoAlteracao): string {
  return TEXTO_DO_AVISO[acao];
}

/** O aviso quando a API recusa o desfazer (409, 404 ou rede). */
export const FALHA_AO_DESFAZER = "Não foi possível desfazer";
