import { CalendarCheck2Icon, MenuIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";

import { Button } from "@/shared/shadcn/button";

import { ID_GAVETA } from "./_textosDaGaveta";

type PropsCabecalho = {
  gavetaAberta: boolean;
  aoAlternarGaveta: () => void;
  menuUsuario: ReactNode;
  /** O elemento onde a tela aberta desenha os controles dela (`NoCabecalho`). */
  refEspaco: Ref<HTMLDivElement>;
};

/**
 * O que é de todas as telas: ≡, ícone e "Agenda" (na largura da gaveta) e o
 * avatar. Entre eles, o espaço dos controles da tela aberta.
 */
export function Cabecalho({
  gavetaAberta,
  aoAlternarGaveta,
  menuUsuario,
  refEspaco,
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
          aria-expanded={gavetaAberta}
          aria-controls={ID_GAVETA}
          onClick={aoAlternarGaveta}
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
      <div ref={refEspaco} className="flex min-w-0 flex-1 items-center gap-2" />
      {menuUsuario}
    </header>
  );
}
