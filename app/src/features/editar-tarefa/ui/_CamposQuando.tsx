import { Clock } from "lucide-react";
import { useId } from "react";

import { DATA_MAXIMA, DATA_MINIMA } from "@/shared/lib/data-civil";
import { Checkbox } from "@/shared/shadcn/checkbox";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";

import type { FormularioEdicao } from "../model";

type PropsCamposQuando = {
  formulario: FormularioEdicao;
  aoMudarData: (data: string) => void;
  alterar: (campos: Partial<FormularioEdicao>) => void;
};

/** A data, a hora (que some com "Dia inteiro") e a caixa "Dia inteiro". */
export function CamposQuando({ formulario, aoMudarData, alterar }: PropsCamposQuando) {
  const idDiaInteiro = useId();
  return (
    <div className="flex items-start gap-4">
      <Clock aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <Input
            type="date"
            aria-label="Data"
            min={DATA_MINIMA}
            max={DATA_MAXIMA}
            value={formulario.data}
            onChange={(evento) => {
              aoMudarData(evento.target.value);
            }}
            className="w-auto"
          />
          {formulario.diaInteiro ? null : (
            <Input
              type="time"
              aria-label="Hora"
              value={formulario.hora}
              onChange={(evento) => {
                alterar({ hora: evento.target.value });
              }}
              className="w-auto"
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id={idDiaInteiro}
            checked={formulario.diaInteiro}
            onCheckedChange={(marcado) => {
              alterar({ diaInteiro: marcado === true });
            }}
          />
          <Label htmlFor={idDiaInteiro} className="font-normal">
            Dia inteiro
          </Label>
        </div>
      </div>
    </div>
  );
}
