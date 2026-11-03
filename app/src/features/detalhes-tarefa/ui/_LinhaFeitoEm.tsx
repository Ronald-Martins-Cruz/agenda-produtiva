import { Timer } from "lucide-react";
import { useState } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import {
  duracaoDigitada,
  minutosDaDuracao,
  textoDaDuracao,
  type DuracaoDigitada,
} from "@/shared/lib/duracao";
import { Button } from "@/shared/shadcn/button";
import { CampoDuracao } from "@/shared/ui/CampoDuracao";

/** O texto antes do tempo, e o nome do campo que o corrige. */
const FEITO_EM = "Feito em";

type PropsLinhaFeitoEm = {
  ocorrencia: Ocorrencia;
  ocupado: boolean;
  /** Salvar o tempo digitado, em minutos (de 1 min a 23 h 59). */
  aoSalvar: (minutos: number) => void;
};

/**
 * A linha "Feito em 5 h de 5 h" da concluída com duração (fase 58): o tempo
 * feito (o realizado informado, ou o planejado sem ele) e o planejado, no
 * formato da Análise. O clique no tempo o troca pelo campo de duração
 * (`CampoDuracao`, "Feito em"), aberto com o tempo feito, com "Cancelar" (volta
 * à linha) e "Salvar" (só com uma duração válida). A pendente, a "Não fiz" e
 * a de dia inteiro sem duração não têm a linha.
 */
export function LinhaFeitoEm({ ocorrencia, ocupado, aoSalvar }: PropsLinhaFeitoEm) {
  const [digitado, setDigitado] = useState<DuracaoDigitada | null>(null);
  const feitos = ocorrencia.minutosFeitos;
  const planejado = ocorrencia.duracao;
  if (feitos === null || planejado === null) {
    return null;
  }
  const doPlanejado = `de ${textoDaDuracao(planejado)}`;

  if (digitado === null) {
    return (
      <div className="flex items-center gap-4">
        <Timer aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <p className="text-sm">
          {`${FEITO_EM} `}
          <button
            type="button"
            title="Corrigir o tempo"
            disabled={ocupado}
            onClick={() => {
              setDigitado(duracaoDigitada(feitos));
            }}
            className="rounded-sm px-0.5 font-medium underline decoration-dotted underline-offset-4 hover:bg-sobreposicao"
          >
            {textoDaDuracao(feitos)}
          </button>
          {` ${doPlanejado}`}
        </p>
      </div>
    );
  }

  const minutos = minutosDaDuracao(digitado);
  return (
    <div className="flex items-start gap-4">
      <Timer aria-hidden className="mt-2.5 size-4 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
          <CampoDuracao
            rotulo={FEITO_EM}
            valor={digitado}
            aoMudar={setDigitado}
            vazioValido={false}
          />
          <span className="flex h-9 items-center text-sm">{doPlanejado}</span>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDigitado(null);
            }}
            className="rounded-full px-4"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={ocupado || minutos === null}
            onClick={() => {
              if (minutos !== null) {
                aoSalvar(minutos);
              }
            }}
            className="rounded-full px-4"
          >
            Salvar
          </Button>
        </div>
      </div>
    </div>
  );
}
