import { Weight } from "lucide-react";
import { useId } from "react";

import { Label } from "@/shared/shadcn/label";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";

import { PESOS } from "../model";

type PropsCampoPeso = {
  peso: number;
  aoMudar: (peso: number) => void;
};

/** O peso da tarefa (1 a 10), o campo que o Google não tem. */
export function CampoPeso({ peso, aoMudar }: PropsCampoPeso) {
  const id = useId();
  return (
    <div className="flex items-center gap-4">
      <Weight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <Label htmlFor={id} className="font-normal">
        Peso
      </Label>
      <NativeSelect
        id={id}
        value={String(peso)}
        onChange={(evento) => {
          aoMudar(Number(evento.target.value));
        }}
      >
        {PESOS.map((valor) => (
          <NativeSelectOption key={valor} value={String(valor)}>
            {valor}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
