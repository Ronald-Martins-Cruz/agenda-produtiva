import { useState } from "react";

import {
  AmostraCor,
  filtrarCategorias,
  type ResumoCategoria,
} from "@/entities/categoria";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/shadcn/command";

/**
 * Uma opção sem categoria, no topo da lista (fase 59: "Todas as tarefas", no
 * alvo da meta): o texto dela, se é a escolhida e o que fazer ao escolhê-la.
 */
export type OpcaoSemCategoria = {
  texto: string;
  escolhida: boolean;
  aoEscolher: () => void;
};

type PropsListaCategorias = {
  /** As que se pode escolher (as ativas), na ordem da árvore. */
  categorias: readonly ResumoCategoria[];
  /** A categoria de agora, marcada na lista se estiver nela. */
  escolhida: number | null;
  aoEscolher: (categoriaId: number) => void;
  /** A opção sem categoria, no topo, filtrada pelo mesmo trecho; sem ela, só as categorias. */
  semCategoria?: OpcaoSemCategoria | undefined;
};

/**
 * A lista do campo Categoria: o filtro em cima e, embaixo, as categorias
 * cujo caminho tem o trecho digitado (`filtrarCategorias`, no lugar do filtro
 * do cmdk, que é aproximado e não ignora acentos), cada uma com a cor. O
 * clique, as setas e o Enter escolhem: vêm do cmdk. O trecho recomeça vazio a
 * cada abertura (a lista sai da tela ao fechar).
 */
export function ListaCategorias({
  categorias,
  escolhida,
  aoEscolher,
  semCategoria,
}: PropsListaCategorias) {
  const [trecho, setTrecho] = useState("");
  const comSemCategoria =
    semCategoria !== undefined &&
    filtrarCategorias([{ caminho: semCategoria.texto }], trecho).length > 0;
  return (
    <Command shouldFilter={false} label="Filtrar categorias">
      <CommandInput placeholder="Filtrar" value={trecho} onValueChange={setTrecho} />
      <CommandList label="Categorias">
        <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
        <CommandGroup>
          {comSemCategoria ? (
            <CommandItem
              value={semCategoria.texto}
              data-checked={semCategoria.escolhida}
              onSelect={semCategoria.aoEscolher}
            >
              <span className="truncate">{semCategoria.texto}</span>
            </CommandItem>
          ) : null}
          {filtrarCategorias(categorias, trecho).map((categoria) => (
            <CommandItem
              key={categoria.id}
              value={categoria.caminho}
              data-checked={categoria.id === escolhida}
              onSelect={() => {
                aoEscolher(categoria.id);
              }}
            >
              <AmostraCor cor={categoria.cor} />
              <span className="truncate">{categoria.caminho}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
