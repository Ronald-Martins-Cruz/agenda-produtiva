import { CampoData } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { periodoDigitado } from "../model";

type PropsCamposDoPeriodo = {
  de: string;
  ate: string;
  hoje: DataCivil;
  aoMudar: (campos: { de: string; ate: string }) => void;
};

/**
 * O "De" e o "Até" da meta de período fixo: os campos de data do
 * Personalizado da Análise (dd/mm/aaaa ou o seletor), os dois inclusos, com
 * as mesmas validações e os mesmos erros em texto (formato, ordem e no máximo
 * `PERIODO_MAXIMO_DIAS`).
 */
export function CamposDoPeriodo({ de, ate, hoje, aoMudar }: PropsCamposDoPeriodo) {
  const entrada = periodoDigitado(de, ate);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-4">
        <CampoData
          rotulo="De"
          valor={de}
          hoje={hoje}
          aoMudar={(texto) => {
            aoMudar({ de: texto, ate });
          }}
        />
        <CampoData
          rotulo="Até"
          valor={ate}
          hoje={hoje}
          aoMudar={(texto) => {
            aoMudar({ de, ate: texto });
          }}
        />
      </div>
      {entrada.tipo === "erro" ? (
        <p className="text-sm text-destructive">{entrada.mensagem}</p>
      ) : null}
    </div>
  );
}
