import type { ItemBacklog, MudancasItem } from "@/entities/backlog";
import { TITULO_MAXIMO } from "@/shared/config/constantes";

/** Os campos editáveis dos detalhes, como estão na tela. */
export type FormularioItem = {
  titulo: string;
  descricao: string;
  peso: number;
  categoriaId: number;
};

/** Os campos com os valores do item, para os detalhes abrirem. */
export function formularioDoItem(item: ItemBacklog): FormularioItem {
  return {
    titulo: item.titulo,
    descricao: item.descricao,
    peso: item.peso,
    categoriaId: item.categoriaId,
  };
}

/**
 * Se o formulário difere do item (o título sem os espaços das pontas),
 * mesmo com o título vazio ou longo demais: enquanto difere, as ações
 * esperam o "Salvar", que só se habilita com `mudancasDoItem`.
 */
export function formularioMudou(
  item: ItemBacklog,
  formulario: FormularioItem,
): boolean {
  return diferencas(item, formulario) !== null;
}

/**
 * O corpo do `PATCH`, só com o que mudou (o título sem os espaços das
 * pontas), ou `null` quando não há o que salvar: nada mudou, ou o título
 * ficou vazio (ou só com espaços) ou passou de `TITULO_MAXIMO`. A API
 * confere de novo.
 */
export function mudancasDoItem(
  item: ItemBacklog,
  formulario: FormularioItem,
): MudancasItem | null {
  const titulo = formulario.titulo.trim();
  if (titulo === "" || titulo.length > TITULO_MAXIMO) {
    return null;
  }
  return diferencas(item, formulario);
}

function diferencas(
  item: ItemBacklog,
  formulario: FormularioItem,
): MudancasItem | null {
  const titulo = formulario.titulo.trim();
  const mudancas: MudancasItem = {
    ...(titulo === item.titulo ? {} : { titulo }),
    ...(formulario.descricao === item.descricao
      ? {}
      : { descricao: formulario.descricao }),
    ...(formulario.peso === item.peso ? {} : { peso: formulario.peso }),
    ...(formulario.categoriaId === item.categoriaId
      ? {}
      : { categoriaId: formulario.categoriaId }),
  };
  return Object.keys(mudancas).length === 0 ? null : mudancas;
}
