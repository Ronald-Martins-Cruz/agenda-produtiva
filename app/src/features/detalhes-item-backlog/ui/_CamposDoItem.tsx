import { CampoCategoria } from "@/entities/tarefa";
import { TITULO_MAXIMO } from "@/shared/config/constantes";
import { Input } from "@/shared/shadcn/input";
import { CampoDescricao } from "@/shared/ui/CampoDescricao";
import { CampoPeso } from "@/shared/ui/CampoPeso";

import type { FormularioItem } from "../model";
import { TEXTOS } from "./_textos";

type PropsCamposDoItem = {
  formulario: FormularioItem;
  alterar: (campos: Partial<FormularioItem>) => void;
};

/**
 * Os campos editáveis do item: o título (grande, como o da tarefa nos
 * detalhes), a descrição (em Markdown), o peso (decimal positivo, sem limite
 * superior) e a categoria ou subcategoria (o mesmo campo da tarefa, com as
 * ativas da árvore).
 */
export function CamposDoItem({ formulario, alterar }: PropsCamposDoItem) {
  return (
    <div className="flex flex-col gap-4">
      <Input
        aria-label={TEXTOS.titulo}
        maxLength={TITULO_MAXIMO}
        value={formulario.titulo}
        onChange={(evento) => {
          alterar({ titulo: evento.target.value });
        }}
        className="h-auto border-0 border-b px-0 py-1 text-[22px] leading-7 shadow-none focus-visible:ring-0 md:text-[22px] dark:bg-transparent"
      />
      <CampoDescricao
        descricao={formulario.descricao}
        altura="min-h-20"
        aoMudar={(descricao) => {
          alterar({ descricao });
        }}
      />
      <CampoPeso
        peso={formulario.peso}
        aoMudar={(peso) => {
          alterar({ peso });
        }}
      />
      <CampoCategoria
        categoriaId={formulario.categoriaId}
        aoMudar={(categoriaId) => {
          alterar({ categoriaId });
        }}
      />
    </div>
  );
}
