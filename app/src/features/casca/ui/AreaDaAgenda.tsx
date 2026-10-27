import type { ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { CabecalhoColunas } from "./_CabecalhoColunas";
import { NOME_DA_VISAO } from "./_textosDaVisao";

type PropsAreaDaAgenda = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  /** O corpo da visão (a grade de horários da fase 09). */
  children?: ReactNode;
};

/**
 * O conteúdo da Agenda no painel branco da casca: um contêiner por visão
 * (região com o nome da visão), com o cabeçalho das colunas e o corpo.
 */
export function AreaDaAgenda({ visao, data, hoje, children }: PropsAreaDaAgenda) {
  return (
    <section
      key={visao}
      aria-label={NOME_DA_VISAO[visao]}
      data-visao={visao}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div
        role="table"
        aria-label={`Colunas: ${NOME_DA_VISAO[visao]}`}
        // A grade abaixo rola e reserva a calha da barra de rolagem; o
        // cabeçalho reserva a mesma, para as colunas alinharem.
        className="overflow-hidden [scrollbar-gutter:stable]"
      >
        <CabecalhoColunas visao={visao} data={data} hoje={hoje} />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
