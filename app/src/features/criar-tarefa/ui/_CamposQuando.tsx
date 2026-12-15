import { Clock } from "lucide-react";
import { useId } from "react";

import { CamposHorario, comDiaInteiro } from "@/entities/tarefa";
import { DATA_MAXIMA, DATA_MINIMA } from "@/shared/lib/data-civil";
import { Checkbox } from "@/shared/shadcn/checkbox";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";
import { CampoDuracao } from "@/shared/ui/CampoDuracao";

import { mudancaDeData, type FormularioCriacao } from "../model";

type PropsCamposQuando = {
  formulario: FormularioCriacao;
  alterar: (campos: Partial<FormularioCriacao>) => void;
};

/**
 * A data, o início e o término (o par de `CamposHorario`) ou, com "Dia
 * inteiro", a Duração (fase 56), e a caixa "Dia inteiro". A tarefa é nova:
 * marcar a caixa não leva a duração do horário, e a Duração começa vazia.
 */
export function CamposQuando({ formulario, alterar }: PropsCamposQuando) {
  const idDiaInteiro = useId();
  return (
    <div className="flex items-start gap-4">
      <Clock aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-start gap-2">
          <Input
            type="date"
            aria-label="Data"
            min={DATA_MINIMA}
            max={DATA_MAXIMA}
            value={formulario.data}
            onChange={(evento) => {
              alterar(mudancaDeData(evento.target.value));
            }}
            className="w-auto"
          />
          {formulario.diaInteiro ? (
            <CampoDuracao
              rotulo="Duração"
              valor={formulario.duracao}
              aoMudar={(duracao) => {
                alterar({ duracao });
              }}
              vazioValido
            />
          ) : (
            <CamposHorario
              horario={{ hora: formulario.hora, horaFim: formulario.horaFim }}
              aoMudar={alterar}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id={idDiaInteiro}
            checked={formulario.diaInteiro}
            onCheckedChange={(marcado) => {
              alterar(comDiaInteiro(formulario, marcado === true, false));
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
