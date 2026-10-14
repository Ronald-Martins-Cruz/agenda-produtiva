import type { ResumoCategoria } from "../model";
import { useCategorias } from "./useCategorias";

/**
 * A categoria de uma tarefa (`categoriaId` da ocorrência), ativa ou
 * arquivada, com o caminho ("Saúde › Sono") e a cor (na subcategoria, a da
 * categoria). `null` enquanto as categorias da sessão não chegaram (ou se a
 * carga delas falhou): toda tarefa tem categoria (fase 27).
 */
export function useCategoriaDaTarefa(categoriaId: number): ResumoCategoria | null {
  const { buscar } = useCategorias();
  return buscar(categoriaId);
}
