import { corDaTarefa, type CorDaTarefa } from "./paleta";
import { useCategoriaDaTarefa } from "./useCategoriaDaTarefa";

/** O que decide a cor de uma tarefa (uma `Ocorrencia` serve). */
export type TarefaPintada = {
  categoriaId: number;
  concluida: boolean;
};

/**
 * As cores de uma tarefa na agenda (o fundo e o texto, para `style`): o
 * ponto único de onde a cor sai. É a cor da categoria pela busca por id (na
 * subcategoria, a do pai), esmaecida na concluída; antes de as categorias
 * chegarem (ou se a carga delas falhou), a neutra de antes.
 */
export function useCorDaTarefa({
  categoriaId,
  concluida,
}: TarefaPintada): CorDaTarefa {
  const categoria = useCategoriaDaTarefa(categoriaId);
  return corDaTarefa(categoria?.cor ?? null, concluida);
}
