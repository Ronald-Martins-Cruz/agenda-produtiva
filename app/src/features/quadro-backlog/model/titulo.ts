import { TITULO_MAXIMO } from "@/shared/config/constantes";

/**
 * O título digitado cria um item: tem algo além de espaços e cabe em
 * `TITULO_MAXIMO` caracteres, sem os espaços das pontas (o que vai para a
 * API, que confere de novo).
 */
export function tituloDoItemValido(titulo: string): boolean {
  const limpo = titulo.trim();
  return limpo.length > 0 && limpo.length <= TITULO_MAXIMO;
}
