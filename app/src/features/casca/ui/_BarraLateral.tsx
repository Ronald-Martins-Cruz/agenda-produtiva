import type { ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { BotaoCriar } from "./_BotaoCriar";
import { MiniCalendario } from "./_MiniCalendario";
import { ID_BARRA_LATERAL } from "./_textosDaVisao";

type PropsBarraLateral = {
  aberta: boolean;
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  aoCriar?: ((ancora: DOMRect) => void) | undefined;
  /** O painel Produtividade (fase 11). */
  painelProdutividade?: ReactNode;
};

/** Criar, minicalendário e o espaço do painel Produtividade. Recolhida, fica `hidden`. */
export function BarraLateral({
  aberta,
  visao,
  data,
  hoje,
  aoCriar,
  painelProdutividade,
}: PropsBarraLateral) {
  return (
    <aside
      id={ID_BARRA_LATERAL}
      aria-label="Barra lateral"
      hidden={!aberta}
      className="flex w-barra shrink-0 flex-col gap-4 overflow-y-auto pt-2 pb-4 pl-2"
    >
      <div className="pl-2">
        <BotaoCriar aoCriar={aoCriar} />
      </div>
      <MiniCalendario key={data} visao={visao} data={data} hoje={hoje} />
      <div data-espaco="painel-produtividade">{painelProdutividade}</div>
    </aside>
  );
}
