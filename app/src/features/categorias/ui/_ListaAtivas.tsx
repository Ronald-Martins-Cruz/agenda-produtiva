import type { Categoria } from "@/entities/categoria";

import type { LinhaDaSecao } from "../model";
import { ItemCategoria } from "./_ItemCategoria";
import { TEXTOS } from "./_textos";
import type { EventosDaLinha } from "./_tipos";

type PropsListaAtivas = EventosDaLinha & {
  linhas: readonly LinhaDaSecao[];
  aoCriarSubcategoria: (pai: Categoria) => void;
};

/**
 * A árvore das ativas, na ordem da API: cada categoria com a cor, as
 * subcategorias recuadas embaixo e "Nova subcategoria".
 */
export function ListaAtivas({
  linhas,
  erro,
  aoEscolher,
  aoCriarSubcategoria,
}: PropsListaAtivas) {
  if (linhas.length === 0) {
    return (
      <p className="pl-4 text-sm text-muted-foreground">{TEXTOS.nenhumaAtiva}</p>
    );
  }
  return (
    <ul aria-label={TEXTOS.ativas} className="flex flex-col">
      {linhas.map((linha) => (
        <ItemCategoria
          key={linha.categoria.id}
          linha={linha}
          erro={erro}
          aoEscolher={aoEscolher}
          aoCriarSubcategoria={aoCriarSubcategoria}
        />
      ))}
    </ul>
  );
}
