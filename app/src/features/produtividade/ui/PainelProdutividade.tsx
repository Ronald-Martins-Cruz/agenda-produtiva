import type { ReactNode } from "react";

import { SecaoRecolhivel } from "@/shared/ui/SecaoRecolhivel";

import { PeriodoExibido } from "./_PeriodoExibido";

type PropsPainelProdutividade = {
  /**
   * O que vem abaixo do período exibido e recolhe com ele: na Agenda, o
   * "Planejado" e a pizza do planejado (a rota a compõe, porque ela é da
   * Análise). Ocupa a largura da gaveta, sem o recuo do painel.
   */
  children?: ReactNode;
};

/**
 * O painel "Produtividade" da gaveta da Agenda, no lugar que no Google é de
 * "Os meus calendários": título de seção recolhível e o período exibido
 * (percentual, barra, "18 de 23 pontos") e, abaixo dele, o que a rota põe
 * (a pizza do planejado). Recolher esconde tudo isso junto (escopo v3.2
 * §4.3). A calculadora de período que ficava aqui virou o Personalizado da
 * Análise (fase 30).
 */
export function PainelProdutividade({ children }: PropsPainelProdutividade) {
  return (
    <SecaoRecolhivel titulo="Produtividade">
      <PeriodoExibido />
      {children === undefined ? null : <div className="-mx-4">{children}</div>}
    </SecaoRecolhivel>
  );
}
