import { GraficoPizza } from "@/shared/ui/GraficoPizza";
import { LegendaDoGrafico } from "@/shared/ui/LegendaDoGrafico";

import type { DadosDaPizza } from "./_dadosDosGraficos";
import { FiguraDoGrafico } from "./_FiguraDoGrafico";

type PropsPizzaDaAnalise = DadosDaPizza & {
  nome: string;
  periodo: string;
  detalhe: string;
  /** A cor de fundo de onde a pizza está: a do vão entre as fatias. */
  superficie: string;
  /** No nível das categorias, abre o detalhe da fatia clicada. */
  aoClicar?: ((chave: string) => void) | undefined;
  className?: string | undefined;
};

/**
 * Uma pizza com o rótulo e a legenda embaixo, em texto (o nome e o valor de
 * cada fatia). Sem nada na unidade, só o texto de vazio, sem fatia.
 */
export function PizzaDaAnalise({
  nome,
  periodo,
  detalhe,
  fatias,
  legenda,
  vazio,
  superficie,
  aoClicar,
  className,
}: PropsPizzaDaAnalise) {
  return (
    <FiguraDoGrafico
      nome={nome}
      periodo={periodo}
      detalhe={detalhe}
      className={className}
    >
      {vazio === null ? (
        <>
          <GraficoPizza
            fatias={fatias}
            superficie={superficie}
            aoClicar={aoClicar}
          />
          <LegendaDoGrafico itens={legenda} rotulo={`Legenda: ${nome}`} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{vazio}</p>
      )}
    </FiguraDoGrafico>
  );
}
