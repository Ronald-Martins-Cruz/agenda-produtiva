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

type PropsListaCategorias = {
  /** As que se pode escolher (as ativas), na ordem da árvore. */
  categorias: readonly ResumoCategoria[];
  /** A categoria de agora, marcada na lista se estiver nela. */
  escolhida: number | null;
  aoEscolher: (categoriaId: number) => void;
};

/**
 * A lista do campo Categoria: o filtro em cima e, embaixo, as categorias
 * cujo caminho tem o trecho digitado (`filtrarCategorias`, no lugar do filtro
 * do cmdk, que é aproximado e não ignora acentos), cada uma com a cor. O
 * clique, as setas e o Enter escolhem: vêm do cmdk. O trecho recomeça vazio a
 * cada abertura (a lista sai da tela ao fechar).
 */
export function ListaCategorias({ categorias, escolhida, aoEscolher }: PropsListaCategorias) {
  const [trecho, setTrecho] = useState("");
  return (
    <Command shouldFilter={false} label="Filtrar categorias">
      <CommandInput placeholder="Filtrar" value={trecho} onValueChange={setTrecho} />
      <CommandList label="Categorias">
        <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
        <CommandGroup>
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
