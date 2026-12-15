import type { ItemBacklog, MudancasItem } from "@/entities/backlog";
import { TITULO_MAXIMO } from "@/shared/config/constantes";
import { lerPeso, mesmoPeso, pesoDigitado } from "@/shared/lib/peso";

/** Os campos editáveis dos detalhes, como estão na tela. */
export type FormularioItem = {
  titulo: string;
  descricao: string;
  peso: string;
  categoriaId: number;
};

/** Os campos com os valores do item, para os detalhes abrirem. */
export function formularioDoItem(item: ItemBacklog): FormularioItem {
  return {
    titulo: item.titulo,
    descricao: item.descricao,
    peso: pesoDigitado(item.peso),
    categoriaId: item.categoriaId,
  };
}

/**
 * Se o formulário difere do item (o título sem os espaços das pontas),
 * mesmo com o título ou o peso inválidos: enquanto difere, as ações
 * esperam o "Salvar", que só se habilita com `mudancasDoItem`.
 */
export function formularioMudou(
  item: ItemBacklog,
  formulario: FormularioItem,
): boolean {
  const titulo = formulario.titulo.trim();
  return (
    titulo !== item.titulo ||
    formulario.descricao !== item.descricao ||
    !mesmoPeso(formulario.peso, pesoDigitado(item.peso)) ||
    formulario.categoriaId !== item.categoriaId
  );
}

/**
 * O corpo do `PATCH`, só com o que mudou (o título sem os espaços das
 * pontas), ou `null` quando não há o que salvar: nada mudou, o título
 * ficou vazio (ou só com espaços) ou passou de `TITULO_MAXIMO`, ou o peso
 * está inválido. A API confere de novo.
 */
export function mudancasDoItem(
  item: ItemBacklog,
  formulario: FormularioItem,
): MudancasItem | null {
  const titulo = formulario.titulo.trim();
  const peso = lerPeso(formulario.peso);
  if (titulo === "" || titulo.length > TITULO_MAXIMO || peso === null) {
    return null;
  }
  const mudancas: MudancasItem = {
    ...(titulo === item.titulo ? {} : { titulo }),
    ...(formulario.descricao === item.descricao
      ? {}
      : { descricao: formulario.descricao }),
    ...(peso === item.peso ? {} : { peso }),
    ...(formulario.categoriaId === item.categoriaId
      ? {}
      : { categoriaId: formulario.categoriaId }),
  };
  return Object.keys(mudancas).length === 0 ? null : mudancas;
}
