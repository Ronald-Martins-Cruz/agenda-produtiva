/** O título do diálogo de escopo ao soltar uma ocorrência de série. */
export const TITULO_DO_ESCOPO = "Mover tarefa recorrente";

/** O aviso quando a API não aceita mover. */
export const FALHA_AO_MOVER = "Não foi possível mover a tarefa.";

/** O nome acessível do fantasma: "Movendo: título[, hora de destino]". */
export function nomeDoFantasma(titulo: string, hora: string | null): string {
  return hora === null ? `Movendo: ${titulo}` : `Movendo: ${titulo}, ${hora}`;
}
