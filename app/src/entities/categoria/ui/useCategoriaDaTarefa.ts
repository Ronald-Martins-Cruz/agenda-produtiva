import type { ResumoCategoria } from "../model";
import { useCategorias } from "./useCategorias";

/**
 * A categoria de uma tarefa (`categoriaId` da ocorrência), ativa ou
 * arquivada, com o caminho ("Saúde › Sono") e a cor (na subcategoria, a da
 * categoria). `null` enquanto as categorias da sessão não chegaram, e na
 * tarefa sem categoria, que só existe até a fase 27.
 */
export function useCategoriaDaTarefa(
  categoriaId: number | null,
): ResumoCategoria | null {
  const { buscar } = useCategorias();
  return categoriaId === null ? null : buscar(categoriaId);
}
