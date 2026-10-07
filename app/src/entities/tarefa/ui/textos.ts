import type { Escopo, Rascunho } from "../model";

/** O título digitado, ou "(Sem título)" enquanto ele está vazio, como no Google. */
export function tituloDoRascunho(rascunho: Rascunho): string {
  const titulo = rascunho.titulo.trim();
  return titulo === "" ? "(Sem título)" : titulo;
}

/**
 * O nome acessível do bloco fantasma (a tarefa sendo criada) nas grades:
 * "Nova tarefa: <título ou (Sem título)>[, hora]".
 */
export function nomeDoFantasma(rascunho: Rascunho): string {
  const hora = rascunho.hora === null ? "" : `, ${rascunho.hora}`;
  return `Nova tarefa: ${tituloDoRascunho(rascunho)}${hora}`;
}

/** As opções do diálogo de escopo, com os textos do Google (design §3.1). */
export const TEXTO_DO_ESCOPO: Record<Escopo, string> = {
  esta: "Esta tarefa",
  seguintes: "Esta e as seguintes",
  todas: "Todas as tarefas",
};
