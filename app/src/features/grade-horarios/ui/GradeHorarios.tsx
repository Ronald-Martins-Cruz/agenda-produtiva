import { useMemo, useRef } from "react";

import { useOcorrencias } from "@/entities/ocorrencia";
import type { DataCivil } from "@/shared/lib/data-civil";

import { MINUTOS_NO_DIA, separarPorDia, type Bloco } from "../model";
import { CalhaHoras } from "./_CalhaHoras";
import { ColunaHorarios } from "./_ColunaHorarios";
import { FaixaDiaInteiro } from "./_FaixaDiaInteiro";
import { LinhasDasHoras } from "./_LinhasDasHoras";
import { alturaDosMinutos } from "./_medidas";
import { useAgora } from "./_useAgora";
import { useRolagemInicial } from "./_useRolagemInicial";

type PropsGradeHorarios = {
  /** Os dias das colunas: um no Dia, sete na Semana. */
  dias: readonly DataCivil[];
};

const NENHUM: readonly Bloco[] = [];

/**
 * O corpo do Dia e da Semana: a faixa "dia inteiro" com as tarefas sem hora
 * e, abaixo, a grade de 00:00 a 24:00 que rola, com as tarefas com hora. As
 * tarefas vêm do `ProvedorOcorrencias` (o período da tela); a grade só
 * desenha.
 */
export function GradeHorarios({ dias }: PropsGradeHorarios) {
  const { ocorrencias } = useOcorrencias();
  const agora = useAgora();
  const rolagem = useRef<HTMLDivElement>(null);
  useRolagemInicial(rolagem);
  const porDia = useMemo(() => separarPorDia(ocorrencias), [ocorrencias]);

  return (
    <div className="flex h-full flex-col">
      <FaixaDiaInteiro dias={dias} porDia={porDia} />
      <div
        ref={rolagem}
        className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
      >
        <div className="flex" style={{ height: alturaDosMinutos(MINUTOS_NO_DIA) }}>
          <CalhaHoras />
          <div className="relative flex min-w-0 flex-1">
            <LinhasDasHoras />
            {dias.map((dia) => (
              <ColunaHorarios
                key={dia}
                dia={dia}
                blocos={porDia.get(dia)?.blocos ?? NENHUM}
                minutosAgora={dia === agora.data ? agora.minutos : null}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
