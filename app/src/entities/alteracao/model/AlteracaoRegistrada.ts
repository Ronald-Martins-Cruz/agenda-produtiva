/**
 * O que o usuário fez na alteração (o aviso de desfazer da fase 15 escolhe o
 * texto por ela: "Tarefa excluída", "Tarefa concluída"...). Criar e editar
 * também gravam alteração na API, mas não mostram desfazer (design §5.9).
 * `marcarNaoFeita` e `desmarcarNaoFeita` são o "Não fiz" (fase 34).
 * `alterarTempo` é corrigir o tempo realizado nos detalhes (fase 58).
 * `concluirItem` e `excluirItem` são o "Concluir" e o "Excluir" de um item
 * do backlog (fase 49); agendar um item cria uma tarefa (`criar`).
 */
export type AcaoAlteracao =
  | "criar"
  | "editar"
  | "concluir"
  | "desmarcar"
  | "marcarNaoFeita"
  | "desmarcarNaoFeita"
  | "alterarTempo"
  | "mover"
  | "excluir"
  | "concluirItem"
  | "excluirItem";

/** A última alteração feita nesta tela: o `alteracaoId` da API e a ação. */
export type AlteracaoRegistrada = {
  /** O `alteracaoId` que a rota devolveu (inteiro positivo). */
  id: number;
  acao: AcaoAlteracao;
};
