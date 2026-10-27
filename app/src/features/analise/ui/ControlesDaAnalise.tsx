import type { ReactNode } from "react";

import type { PeriodoAnalise } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { NavegacaoDaAnalise } from "./_NavegacaoDaAnalise";
import { SeletorPeriodo } from "./_SeletorPeriodo";

type PropsControlesDaAnalise = {
  periodo: PeriodoAnalise;
  hoje: DataCivil;
  /** O indicador de produtividade do período, logo depois do título (design §5.2). */
  produtividade?: ReactNode;
};

/**
 * Os controles da Análise no cabeçalho (design §5.2), como os da Agenda:
 * "Hoje", ‹ ›, o título do período, o indicador de produtividade e, à
 * direita, o seletor Semana / Mês / Ano / Personalizado. No Personalizado,
 * sem "Hoje" e sem ‹ ›. A rota os põe no cabeçalho com o `NoCabecalho`. No
 * compacto, como na Agenda, o título e o indicador vão para a primeira linha
 * do cabeçalho (`max-largo:order-1`); Hoje, ‹ › e o seletor, para a segunda
 * (`max-largo:order-3`).
 */
export function ControlesDaAnalise({
  periodo,
  hoje,
  produtividade,
}: PropsControlesDaAnalise) {
  return (
    <>
      <NavegacaoDaAnalise periodo={periodo} hoje={hoje} />
      <div
        data-espaco="produtividade"
        className="flex items-center max-largo:order-1"
      >
        {produtividade}
      </div>
      <div className="flex-1 max-largo:order-3" />
      <div className="contents max-largo:order-3 max-largo:flex">
        <SeletorPeriodo periodo={periodo} />
      </div>
    </>
  );
}
