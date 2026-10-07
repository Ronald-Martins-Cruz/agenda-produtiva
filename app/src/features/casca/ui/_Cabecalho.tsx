import { CalendarCheck2Icon, MenuIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { NavegacaoPeriodo } from "./_NavegacaoPeriodo";
import { SeletorVisao } from "./_SeletorVisao";
import { ID_BARRA_LATERAL } from "./_textosDaVisao";

type PropsCabecalho = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  barraAberta: boolean;
  aoAlternarBarra: () => void;
  menuUsuario: ReactNode;
  /** O indicador de produtividade (fase 11). */
  produtividade?: ReactNode;
};

/**
 * ≡, ícone e "Agenda" (na largura da barra lateral), a navegação do período,
 * o espaço da produtividade, o seletor de visão e o avatar.
 */
export function Cabecalho({
  visao,
  data,
  hoje,
  barraAberta,
  aoAlternarBarra,
  menuUsuario,
  produtividade,
}: PropsCabecalho) {
  return (
    <header className="flex h-cabecalho shrink-0 items-center gap-2 pr-4 pl-2">
      <div className="flex w-barra shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-12 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-6"
          aria-label="Menu principal"
          title="Menu principal"
          aria-expanded={barraAberta}
          aria-controls={ID_BARRA_LATERAL}
          onClick={aoAlternarBarra}
        >
          <MenuIcon />
        </Button>
        <div className="flex items-center gap-2 pl-1">
          <CalendarCheck2Icon
            aria-hidden
            strokeWidth={1.75}
            className="size-9 text-primary"
          />
          <span className="text-[22px] leading-7 text-muted-foreground">
            Agenda
          </span>
        </div>
      </div>
      <NavegacaoPeriodo visao={visao} data={data} hoje={hoje} />
      <div data-espaco="produtividade" className="flex items-center">
        {produtividade}
      </div>
      <div className="flex-1" />
      <SeletorVisao visao={visao} data={data} />
      {menuUsuario}
    </header>
  );
}
