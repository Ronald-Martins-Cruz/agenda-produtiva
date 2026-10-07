import type { ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { CabecalhoColunas } from "./_CabecalhoColunas";
import { NOME_DA_VISAO } from "./_textosDaVisao";

type PropsAreaPrincipal = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  /** Com a barra lateral recolhida, a área ganha margem à esquerda. */
  barraAberta: boolean;
  /** O corpo da visão (as grades das fases 09 e 10); vazio nesta fase. */
  children?: ReactNode;
};

/**
 * O painel branco (token `--background`) à direita da barra lateral: um
 * contêiner por visão (região com o nome da visão), com o cabeçalho das
 * colunas e o corpo.
 */
export function AreaPrincipal({
  visao,
  data,
  hoje,
  barraAberta,
  children,
}: PropsAreaPrincipal) {
  return (
    <main
      className={cn(
        "mr-4 mb-4 flex min-w-0 flex-1 flex-col overflow-hidden rounded-painel bg-background",
        !barraAberta && "ml-4",
      )}
    >
      <section
        key={visao}
        aria-label={NOME_DA_VISAO[visao]}
        data-visao={visao}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div
          role="table"
          aria-label={`Colunas: ${NOME_DA_VISAO[visao]}`}
          // No Dia e na Semana, a grade abaixo rola e reserva a calha da barra
          // de rolagem; o cabeçalho reserva a mesma, para as colunas alinharem.
          className={cn(
            visao !== "mes" && "overflow-hidden [scrollbar-gutter:stable]",
          )}
        >
          <CabecalhoColunas visao={visao} data={data} hoje={hoje} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </section>
    </main>
  );
}
