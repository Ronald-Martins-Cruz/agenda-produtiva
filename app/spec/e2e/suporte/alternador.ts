import type { Locator } from "@playwright/test";

/**
 * Os nomes do ícone que alterna a situação da tarefa, o botão dentro dela
 * (ajuste da v2.1): o nome diz o que o clique faz. A pendente tem "Concluir",
 * a concluída "Marcar como não feita" e a "Não fiz" "Marcar como pendente".
 */
export const NOMES_DO_ALTERNADOR = [
  "Concluir",
  "Marcar como não feita",
  "Marcar como pendente",
] as const;

const NOME_DO_ALTERNADOR = new RegExp(`^(${NOMES_DO_ALTERNADOR.join("|")})$`);

/** O ícone que alterna a situação, dentro da tarefa. */
export function alternadorDa(tarefa: Locator): Locator {
  return tarefa.getByRole("button", { name: NOME_DO_ALTERNADOR });
}

/** O círculo vazio da pendente. Decorativo, sem papel: por `data-testid`. */
export function iconePendenteDa(tarefa: Locator): Locator {
  return tarefa.getByTestId("icone-pendente");
}

/** O círculo com o ✓ da concluída. Decorativo, sem papel: por `data-testid`. */
export function iconeConcluidaDa(tarefa: Locator): Locator {
  return tarefa.getByTestId("icone-concluida");
}
