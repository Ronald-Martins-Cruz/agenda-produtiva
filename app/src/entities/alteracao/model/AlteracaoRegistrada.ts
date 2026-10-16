/**
 * O que o usuário fez na alteração (o aviso de desfazer da fase 15 escolhe o
 * texto por ela: "Tarefa excluída", "Tarefa concluída"...). Criar e editar
 * também gravam alteração na API, mas não mostram desfazer (design §5.9).
 * `marcarNaoFeita` e `desmarcarNaoFeita` são o "Não fiz" (fase 34).
 */
export type AcaoAlteracao =
  | "criar"
  | "editar"
  | "concluir"
  | "desmarcar"
  | "marcarNaoFeita"
  | "desmarcarNaoFeita"
  | "mover"
  | "excluir";

/** A última alteração feita nesta tela: o `alteracaoId` da API e a ação. */
export type AlteracaoRegistrada = {
  /** O `alteracaoId` que a rota devolveu (inteiro positivo). */
  id: number;
  acao: AcaoAlteracao;
};
