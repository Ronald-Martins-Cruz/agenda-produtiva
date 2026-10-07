import { useId } from "react";

import { OCORRENCIAS_MAXIMAS } from "@/shared/config/constantes";
import { DATA_MAXIMA, type DataCivil } from "@/shared/lib/data-civil";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";
import { RadioGroup, RadioGroupItem } from "@/shared/shadcn/radio-group";

import type { Personalizada, TipoTermino } from "../model";

const TERMINOS: readonly TipoTermino[] = ["nunca", "em", "apos"];

type PropsTerminoPersonalizado = {
  campos: Personalizada;
  /** A data da tarefa: o término "em" não vem antes dela. */
  data: DataCivil;
  alterar: (mudanca: Partial<Personalizada>) => void;
};

/**
 * "Termina": "Nunca", "Em" uma data (inclusive) ou "Após" *N* ocorrências,
 * como no Google. O campo de cada opção só vale com ela marcada.
 */
export function TerminoPersonalizado({ campos, data, alterar }: PropsTerminoPersonalizado) {
  const prefixo = useId();
  const id = (termino: TipoTermino): string => `${prefixo}-${termino}`;
  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm">Termina</span>
      <RadioGroup
        value={campos.termino}
        onValueChange={(valor) => {
          const termino = TERMINOS.find((tipo) => tipo === valor);
          if (termino !== undefined) {
            alterar({ termino });
          }
        }}
        className="gap-3"
      >
        <div className="flex h-9 items-center gap-3">
          <RadioGroupItem value="nunca" id={id("nunca")} />
          <Label htmlFor={id("nunca")} className="font-normal">
            Nunca
          </Label>
        </div>
        <div className="flex items-center gap-3">
          <RadioGroupItem value="em" id={id("em")} />
          <Label htmlFor={id("em")} className="w-12 font-normal">
            Em
          </Label>
          <Input
            type="date"
            aria-label="Data do término"
            min={data}
            max={DATA_MAXIMA}
            disabled={campos.termino !== "em"}
            value={campos.dataTermino}
            onChange={(evento) => {
              alterar({ dataTermino: evento.target.value });
            }}
            className="w-auto"
          />
        </div>
        <div className="flex items-center gap-3">
          <RadioGroupItem value="apos" id={id("apos")} />
          <Label htmlFor={id("apos")} className="w-12 font-normal">
            Após
          </Label>
          <Input
            type="number"
            aria-label="Ocorrências"
            min={1}
            max={OCORRENCIAS_MAXIMAS}
            disabled={campos.termino !== "apos"}
            value={campos.ocorrencias}
            onChange={(evento) => {
              alterar({ ocorrencias: evento.target.value });
            }}
            className="w-20"
          />
          <span className="text-sm text-muted-foreground">ocorrências</span>
        </div>
      </RadioGroup>
    </div>
  );
}
