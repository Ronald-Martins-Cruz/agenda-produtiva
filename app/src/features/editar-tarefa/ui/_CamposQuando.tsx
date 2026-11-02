import { Clock } from "lucide-react";
import { useId } from "react";

import { CamposHorario, comDiaInteiro } from "@/entities/tarefa";
import { DATA_MAXIMA, DATA_MINIMA } from "@/shared/lib/data-civil";
import { Checkbox } from "@/shared/shadcn/checkbox";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";
import { CampoDuracao } from "@/shared/ui/CampoDuracao";

import type { FormularioEdicao } from "../model";

type PropsCamposQuando = {
  formulario: FormularioEdicao;
  /**
   * Marcar "Dia inteiro" põe na Duração a do horário (a tarefa que existe);
   * na nova, a Duração fica como está.
   */
  levarDuracao: boolean;
  aoMudarData: (data: string) => void;
  alterar: (campos: Partial<FormularioEdicao>) => void;
};

/**
 * A data, o início e o término (o par de `CamposHorario`) ou, com "Dia
 * inteiro", a Duração (fase 56), e a caixa "Dia inteiro", que leva a duração
 * entre os dois (`comDiaInteiro`).
 */
export function CamposQuando({
  formulario,
  levarDuracao,
  aoMudarData,
  alterar,
}: PropsCamposQuando) {
  const idDiaInteiro = useId();
  return (
    <div className="flex items-start gap-4">
      <Clock aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start gap-2">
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
              alterar(comDiaInteiro(formulario, marcado === true, levarDuracao));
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
