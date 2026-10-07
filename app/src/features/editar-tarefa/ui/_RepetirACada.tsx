import type { FrequenciaRepeticao } from "@/entities/tarefa";
import { INTERVALO_REPETICAO_MAXIMO } from "@/shared/config/constantes";
import { Input } from "@/shared/shadcn/input";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";

import type { Personalizada } from "../model";
import { UNIDADES } from "./_textos";

const FREQUENCIAS: readonly FrequenciaRepeticao[] = [
  "diaria",
  "semanal",
  "mensal",
  "anual",
];

type PropsRepetirACada = {
  campos: Personalizada;
  alterar: (mudanca: Partial<Personalizada>) => void;
};

/** "Repetir a cada [N] [dia | semana | mês | ano]", no plural quando N passa de 1. */
export function RepetirACada({ campos, alterar }: PropsRepetirACada) {
  const plural = campos.intervalo.trim() !== "1";
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">Repetir a cada</span>
      <Input
        type="number"
        aria-label="Repetir a cada"
        min={1}
        max={INTERVALO_REPETICAO_MAXIMO}
        value={campos.intervalo}
        onChange={(evento) => {
          alterar({ intervalo: evento.target.value });
        }}
        className="w-18"
      />
      <NativeSelect
        aria-label="Unidade"
        value={campos.frequencia}
        onChange={(evento) => {
          const frequencia = FREQUENCIAS.find((valor) => valor === evento.target.value);
          if (frequencia !== undefined) {
            alterar({ frequencia });
          }
        }}
      >
        {FREQUENCIAS.map((frequencia) => (
          <NativeSelectOption key={frequencia} value={frequencia}>
            {UNIDADES[frequencia][plural ? 1 : 0]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
