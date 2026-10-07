import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";

import type { Bloco } from "../model";
import { BlocoTarefa } from "./_BlocoTarefa";
import { LinhaHoraAtual } from "./_LinhaHoraAtual";

type PropsColunaHorarios = {
  dia: DataCivil;
  blocos: readonly Bloco[];
  /** O minuto de agora, só na coluna de hoje (`null` nas outras). */
  minutosAgora: number | null;
};

/**
 * A coluna de um dia na grade, da meia-noite à meia-noite. É também o alvo de
 * soltar da fase 14: nome acessível "Horários de <data por extenso>" e a data
 * em `data-data`; a hora sai da posição vertical (a altura da coluna é 24 ×
 * `--altura-hora`). À direita fica uma margem livre, como no Google.
 */
export function ColunaHorarios({
  dia,
  blocos,
  minutosAgora,
}: PropsColunaHorarios) {
  return (
    <div
      role="group"
      aria-label={`Horários de ${dataPorExtenso(dia)}`}
      data-data={dia}
      className="relative min-w-0 flex-1 border-l border-linha"
    >
      <div className="absolute inset-y-0 right-3 left-0">
        {blocos.map((bloco) => (
          <BlocoTarefa key={bloco.ocorrencia.chave} bloco={bloco} />
        ))}
      </div>
      {minutosAgora === null ? null : <LinhaHoraAtual minutos={minutosAgora} />}
    </div>
  );
}
