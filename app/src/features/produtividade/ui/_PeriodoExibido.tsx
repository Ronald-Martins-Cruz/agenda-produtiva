import {
  textoDoPercentual,
  textoDosPontos,
  useProdutividade,
} from "@/entities/produtividade";

import { BarraDeProgresso } from "./_BarraDeProgresso";

/** O percentual, a barra e "18 de 23 pontos" do período exibido. */
export function PeriodoExibido() {
  const { periodo, carregando } = useProdutividade();
  const percentual = periodo?.percentual ?? null;

  return (
    <div role="group" aria-label="Período exibido" className="flex flex-col gap-2">
      <p
        role="status"
        aria-label="Produtividade do período"
        className="min-h-9 text-3xl leading-9"
      >
        {carregando ? "" : textoDoPercentual(percentual)}
      </p>
      <BarraDeProgresso percentual={percentual} />
      {periodo !== null && periodo.percentual !== null ? (
        <p className="text-xs text-muted-foreground">
          {textoDosPontos(periodo)}
        </p>
      ) : null}
    </div>
  );
}
