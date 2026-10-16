import type { AcaoAlteracao } from "@/entities/alteracao";

/** O texto do aviso de cada ação que pode ser desfeita (design §5.9). */
export function textoDoAviso(acao: AcaoAlteracao): string {
  switch (acao) {
    case "excluir":
      return "Tarefa excluída";
    case "mover":
      return "Tarefa movida";
    case "concluir":
      return "Tarefa concluída";
    case "desmarcar":
      return "Tarefa marcada como não concluída";
    case "marcarNaoFeita":
      return "Tarefa marcada como não feita";
    case "desmarcarNaoFeita":
      return "Tarefa marcada como pendente";
    case "criar":
    case "editar":
      // Criar e editar não abrem aviso (o provedor os fecha).
      return "";
  }
}

/** O aviso quando a API recusa o desfazer (409, 404 ou rede). */
export const FALHA_AO_DESFAZER = "Não foi possível desfazer";
