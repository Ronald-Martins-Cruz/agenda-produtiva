import { useId, useState } from "react";

import { Button } from "@/shared/shadcn/button";
import { DialogClose } from "@/shared/shadcn/dialog";
import { Label } from "@/shared/shadcn/label";
import { RadioGroup, RadioGroupItem } from "@/shared/shadcn/radio-group";

import type { Escopo } from "../model";
import { TEXTO_DO_ESCOPO } from "./textos";

type PropsFormularioEscopo = {
  escopos: readonly Escopo[];
  aoConfirmar: (escopo: Escopo) => void;
};

/**
 * As opções e os botões do diálogo de escopo. Monta a cada abertura (o
 * conteúdo do diálogo some quando ele fecha), então a primeira opção
 * oferecida volta a vir marcada.
 */
export function FormularioEscopo({ escopos, aoConfirmar }: PropsFormularioEscopo) {
  const prefixo = useId();
  const [escolhido, setEscolhido] = useState<Escopo | undefined>(escopos[0]);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (escolhido !== undefined) {
          aoConfirmar(escolhido);
        }
      }}
    >
      <RadioGroup
        value={escolhido ?? ""}
        onValueChange={(valor) => {
          setEscolhido(escopos.find((escopo) => escopo === valor));
        }}
        className="gap-4"
      >
        {escopos.map((escopo) => (
          <div key={escopo} className="flex items-center gap-4">
            <RadioGroupItem value={escopo} id={`${prefixo}-${escopo}`} />
            <Label htmlFor={`${prefixo}-${escopo}`} className="text-sm font-normal">
              {TEXTO_DO_ESCOPO[escopo]}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="ghost" className="text-primary">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="ghost" className="text-primary">
          OK
        </Button>
      </div>
    </form>
  );
}
