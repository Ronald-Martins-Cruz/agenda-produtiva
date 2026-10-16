/**
 * Em que pé a tarefa está: pendente, concluída ou "Não fiz" (fase 33). Os
 * dois últimos nunca vêm juntos (a API garante).
 */
export type Situacao = "pendente" | "concluida" | "naoFeita";

/**
 * Para onde o ícone da tarefa a leva (ajuste da v2.1): a pendente a
 * concluída, a concluída a "Não fiz" e a "Não fiz" de volta a pendente.
 */
export function proximaSituacao(situacao: Situacao): Situacao {
  switch (situacao) {
    case "pendente":
      return "concluida";
    case "concluida":
      return "naoFeita";
    case "naoFeita":
      return "pendente";
  }
}
