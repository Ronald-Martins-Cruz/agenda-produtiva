import { Input } from "@/shared/shadcn/input";

import {
  atravessaMeiaNoite,
  comInicio,
  terminoIgualAoInicio,
  type HorarioDigitado,
} from "../model";
import { TEXTO_DIA_SEGUINTE } from "./textos";

const AVISO_DO_TERMINO = "O término precisa ser diferente do início.";

type PropsCamposHorario = {
  horario: HorarioDigitado;
  aoMudar: (horario: HorarioDigitado) => void;
};

/**
 * O par "Início" – "Término" da criação e da edição (fase 25), como no
 * Google: mudar o início leva o término junto, mantendo a duração; mudar o
 * término muda só a duração. Ao lado do término, "(dia seguinte)" quando ele
 * atravessa a meia-noite; embaixo, o aviso quando ele é igual ao início (quem
 * usa o par desabilita o Salvar, por `horarioValido`).
 */
export function CamposHorario({ horario, aoMudar }: PropsCamposHorario) {
  const { hora, horaFim } = horario;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <Input
          type="time"
          aria-label="Início"
          value={hora}
          onChange={(evento) => {
            aoMudar(comInicio(horario, evento.target.value));
          }}
          className="w-auto"
        />
        <span aria-hidden className="text-sm text-muted-foreground">
          –
        </span>
        <Input
          type="time"
          aria-label="Término"
          value={horaFim}
          onChange={(evento) => {
            aoMudar({ hora, horaFim: evento.target.value });
          }}
          className="w-auto"
        />
        {atravessaMeiaNoite(hora, horaFim) ? (
          <span className="text-sm whitespace-nowrap text-muted-foreground">
            {TEXTO_DIA_SEGUINTE}
          </span>
        ) : null}
      </div>
      {terminoIgualAoInicio(horario) ? (
        <p className="text-sm text-destructive">{AVISO_DO_TERMINO}</p>
      ) : null}
    </div>
  );
}
