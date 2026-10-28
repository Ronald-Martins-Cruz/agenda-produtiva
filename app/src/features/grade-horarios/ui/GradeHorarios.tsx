import { useMemo, useRef } from "react";

import { useCategorias } from "@/entities/categoria";
import { useOcorrencias } from "@/entities/ocorrencia";
import type { Rascunho } from "@/entities/tarefa";
import { useAgora, useLayoutCompacto } from "@/shared/hooks";
import type { DataCivil } from "@/shared/lib/data-civil";

import {
  MINUTOS_NO_DIA,
  separarPorDia,
  trechoDoFantasma,
  type Bloco,
  type Intervalo,
} from "../model";
import { CalhaHoras } from "./_CalhaHoras";
import { ColunaHorarios } from "./_ColunaHorarios";
import { FaixaDiaInteiro } from "./_FaixaDiaInteiro";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarHorario,
  EncaixeArraste,
} from "./_interacoes";
import { LinhasDasHoras } from "./_LinhasDasHoras";
import { alturaDosMinutos } from "./_medidas";
import { useRolagemInicial } from "./_useRolagemInicial";

type PropsGradeHorarios = {
  /** Os dias das colunas: um no Dia, sete na Semana. */
  dias: readonly DataCivil[];
  /**
   * A tarefa sendo criada (o popover de criação aberto): desenhada como o
   * bloco fantasma no dia e na hora dela, ou na faixa se não tem hora.
   */
  rascunho?: Rascunho | null;
  /** O clique numa tarefa (abre os detalhes). */
  aoAbrirTarefa?: AoAbrirTarefa;
  /** O clique no ícone de uma tarefa (alterna a situação dela). */
  aoAlternarSituacao?: AoAlternarSituacao;
  /** O clique num horário vazio ou no espaço livre da faixa (abre a criação). */
  aoClicarHorario?: AoClicarHorario;
  /** O arraste das tarefas (fase 14): mudar o dia e a hora soltando. */
  arraste?: EncaixeArraste;
};

/**
 * O rascunho com hora e o trecho dele na coluna de `dia`, se ele cai nela:
 * no dia dele ou, passando da meia-noite, na manhã do dia seguinte.
 */
function fantasmaDaColuna(
  rascunho: Rascunho | null,
  dia: DataCivil,
): { rascunho: Rascunho & { hora: string }; trecho: Intervalo } | null {
  if (rascunho === null || rascunho.hora === null) {
    return null;
  }
  const trecho = trechoDoFantasma(rascunho, dia);
  return trecho === null
    ? null
    : { rascunho: { ...rascunho, hora: rascunho.hora }, trecho };
}

const NENHUM: readonly Bloco[] = [];

/**
 * O corpo do Dia e da Semana: a faixa "dia inteiro" com as tarefas sem hora
 * e, abaixo, a grade de 00:00 a 24:00 que rola, com as tarefas com hora. As
 * tarefas vêm do `ProvedorOcorrencias` (o período da tela), e as categorias,
 * que decidem quais se juntam num bloco só, do `ProvedorCategorias`; a grade
 * só desenha.
 */
export function GradeHorarios({
  dias,
  rascunho = null,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarHorario,
  arraste,
}: PropsGradeHorarios) {
  const { ocorrencias } = useOcorrencias();
  const { buscar } = useCategorias();
  const agora = useAgora();
  const rolagem = useRef<HTMLDivElement>(null);
  useRolagemInicial(rolagem);
  // A Semana compacta (fase 41): as colunas estreitas ficam sem o ícone.
  const semIcone = useLayoutCompacto() && dias.length > 1;
  const exibir = arraste?.exibir;
  const porDia = useMemo(
    () =>
      separarPorDia(
        exibir === undefined ? ocorrencias : exibir(ocorrencias),
        buscar,
      ),
    [ocorrencias, exibir, buscar],
  );

  return (
    <div className="flex h-full flex-col">
      <FaixaDiaInteiro
        dias={dias}
        porDia={porDia}
        rascunho={rascunho}
        semIcone={semIcone}
        aoAbrirTarefa={aoAbrirTarefa}
        aoAlternarSituacao={aoAlternarSituacao}
        aoClicarHorario={aoClicarHorario}
        arraste={arraste}
      />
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
                fantasma={fantasmaDaColuna(rascunho, dia)}
                semIcone={semIcone}
                aoAbrirTarefa={aoAbrirTarefa}
                aoAlternarSituacao={aoAlternarSituacao}
                aoClicarHorario={aoClicarHorario}
                arraste={arraste}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
