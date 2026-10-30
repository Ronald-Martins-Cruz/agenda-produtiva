import { TextAlignStart, Weight } from "lucide-react";
import { useId } from "react";

import { CampoCategoria } from "@/entities/tarefa";
import {
  DESCRICAO_MAXIMA,
  PESO_MAXIMO,
  PESO_MINIMO,
  TITULO_MAXIMO,
} from "@/shared/config/constantes";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";
import { Textarea } from "@/shared/shadcn/textarea";

import type { FormularioItem } from "../model";
import { TEXTOS } from "./_textos";

/** Os pesos do seletor, de `PESO_MINIMO` a `PESO_MAXIMO`. */
const PESOS: readonly number[] = Array.from(
  { length: PESO_MAXIMO - PESO_MINIMO + 1 },
  (_, indice) => PESO_MINIMO + indice,
);

type PropsCamposDoItem = {
  formulario: FormularioItem;
  alterar: (campos: Partial<FormularioItem>) => void;
};

/**
 * Os campos editáveis do item: o título (grande, como o da tarefa nos
 * detalhes), a descrição, o peso (1 a 10) e a categoria ou subcategoria (o
 * mesmo campo da tarefa, com as ativas da árvore).
 */
export function CamposDoItem({ formulario, alterar }: PropsCamposDoItem) {
  const idDoPeso = useId();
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
      <div className="flex items-start gap-4">
        <TextAlignStart aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
        <Textarea
          aria-label={TEXTOS.descricao}
          placeholder={TEXTOS.placeholderDaDescricao}
          maxLength={DESCRICAO_MAXIMA}
          value={formulario.descricao}
          onChange={(evento) => {
            alterar({ descricao: evento.target.value });
          }}
          className="min-h-20"
        />
      </div>
      <div className="flex items-center gap-4">
        <Weight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <Label htmlFor={idDoPeso} className="font-normal">
          {TEXTOS.peso}
        </Label>
        <NativeSelect
          id={idDoPeso}
          value={String(formulario.peso)}
          onChange={(evento) => {
            alterar({ peso: Number(evento.target.value) });
          }}
        >
          {PESOS.map((valor) => (
            <NativeSelectOption key={valor} value={String(valor)}>
              {valor}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <CampoCategoria
        categoriaId={formulario.categoriaId}
        aoMudar={(categoriaId) => {
          alterar({ categoriaId });
        }}
      />
    </div>
  );
}
