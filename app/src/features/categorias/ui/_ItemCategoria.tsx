import { PlusIcon } from "lucide-react";

import type { Categoria } from "@/entities/categoria";
import { Button } from "@/shared/shadcn/button";

import type { LinhaDaSecao } from "../model";
import { ItemSubcategoria } from "./_ItemSubcategoria";
import { Linha } from "./_Linha";
import { MenuAcoes } from "./_MenuAcoes";
import { rotuloDasSubcategorias, TEXTOS } from "./_textos";
import type { EventosDaLinha } from "./_tipos";

type PropsItemCategoria = EventosDaLinha & {
  linha: LinhaDaSecao;
  /** Só nas ativas: "Nova subcategoria", no fim das subcategorias. */
  aoCriarSubcategoria?: (pai: Categoria) => void;
};

/**
 * Uma linha de primeiro nível de uma seção: a categoria (ou a subcategoria
 * arquivada sozinha, com o caminho), com as subcategorias dela recuadas
 * embaixo e, nas ativas, o botão "Nova subcategoria".
 */
export function ItemCategoria({
  linha,
  aoCriarSubcategoria,
  erro,
  aoEscolher,
}: PropsItemCategoria) {
  const { categoria, nome, cor, subcategorias } = linha;

  return (
    <li aria-label={nome}>
      <Linha
        nome={nome}
        cor={cor}
        arquivada={categoria.arquivada}
        erro={erro?.id === categoria.id ? erro.mensagem : null}
        acoes={
          <MenuAcoes categoria={categoria} nome={nome} aoEscolher={aoEscolher} />
        }
      />
      {subcategorias.length === 0 ? null : (
        <ul aria-label={rotuloDasSubcategorias(nome)} className="ml-6">
          {subcategorias.map((subcategoria) => (
            <ItemSubcategoria
              key={subcategoria.id}
              subcategoria={subcategoria}
              erro={erro}
              aoEscolher={aoEscolher}
            />
          ))}
        </ul>
      )}
      {aoCriarSubcategoria === undefined ? null : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-6 rounded-full text-primary"
          onClick={() => {
            aoCriarSubcategoria(categoria);
          }}
        >
          <PlusIcon data-icon="inline-start" />
          {TEXTOS.novaSubcategoria}
        </Button>
      )}
    </li>
  );
}
