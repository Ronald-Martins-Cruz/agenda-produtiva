import type { Categoria } from "@/entities/categoria";

import { Linha } from "./_Linha";
import { MenuAcoes } from "./_MenuAcoes";
import type { EventosDaLinha } from "./_tipos";

type PropsItemSubcategoria = EventosDaLinha & {
  subcategoria: Categoria;
};

/** Uma subcategoria, na lista embaixo da categoria dela. */
export function ItemSubcategoria({
  subcategoria,
  erro,
  aoEscolher,
}: PropsItemSubcategoria) {
  return (
    <li aria-label={subcategoria.nome}>
      <Linha
        nome={subcategoria.nome}
        cor={null}
        arquivada={subcategoria.arquivada}
        erro={erro?.id === subcategoria.id ? erro.mensagem : null}
        acoes={
          <MenuAcoes
            categoria={subcategoria}
            nome={subcategoria.nome}
            aoEscolher={aoEscolher}
          />
        }
      />
    </li>
  );
}
