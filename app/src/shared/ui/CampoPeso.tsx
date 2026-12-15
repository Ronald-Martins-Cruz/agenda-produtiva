import { Weight } from "lucide-react";
import { useId } from "react";

import { PESO_CASAS_DECIMAIS } from "@/shared/config/constantes";
import { pesoValido } from "@/shared/lib/peso";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";

const AVISO_DO_PESO = `Informe um número maior que 0, com até ${String(PESO_CASAS_DECIMAIS)} casas decimais.`;

type PropsCampoPeso = {
  peso: string;
  aoMudar: (peso: string) => void;
};

/** O peso da tarefa ou item do backlog (decimal positivo, sem limite superior). */
export function CampoPeso({ peso, aoMudar }: PropsCampoPeso) {
  const id = useId();
  const valido = pesoValido(peso);
  const comAviso = !valido && peso.trim() !== "";
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-4">
        <Weight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <Label htmlFor={id} className="font-normal">
          Peso
        </Label>
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          aria-invalid={!valido}
          value={peso}
          onChange={(evento) => {
            aoMudar(evento.target.value);
          }}
          className="w-28"
        />
      </div>
      {comAviso ? <p className="ml-9 text-sm text-destructive">{AVISO_DO_PESO}</p> : null}
    </div>
  );
}
