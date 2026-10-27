import type { ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { NavegacaoPeriodo } from "./_NavegacaoPeriodo";
import { SeletorVisao } from "./_SeletorVisao";

type PropsControlesDaAgenda = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  /** O indicador de produtividade, logo depois do título do período (fase 11). */
  produtividade?: ReactNode;
};

/**
 * Os controles da Agenda no cabeçalho (design §5.2): "Hoje", ‹ ›, o título do
 * período, o indicador de produtividade e, à direita, o seletor Dia / Semana.
 * A rota da agenda os põe no cabeçalho com o `NoCabecalho`. No compacto, o
 * título e o indicador vão para a primeira linha; Hoje, ‹ › e o seletor, para
 * a segunda (o `order` de cada um, ver o `Cabecalho`).
 */
export function ControlesDaAgenda({
  visao,
  data,
  hoje,
  produtividade,
}: PropsControlesDaAgenda) {
  return (
    <>
      <NavegacaoPeriodo visao={visao} data={data} hoje={hoje} />
      <div
        data-espaco="produtividade"
        className="flex items-center max-largo:order-1"
      >
        {produtividade}
      </div>
      <div className="flex-1 max-largo:order-3" />
      <div className="contents max-largo:order-3 max-largo:flex">
        <SeletorVisao visao={visao} data={data} />
      </div>
    </>
  );
}
