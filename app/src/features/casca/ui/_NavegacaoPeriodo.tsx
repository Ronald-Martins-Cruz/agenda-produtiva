import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { deslocar, tituloDoPeriodo, type Visao } from "@/entities/visao";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { ROTULO_ANTERIOR, ROTULO_PROXIMO } from "./_textosDaVisao";
import { useIrPara } from "./_useIrPara";

type PropsNavegacaoPeriodo = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/** "Hoje", ‹ › e o título do período exibido. */
export function NavegacaoPeriodo({ visao, data, hoje }: PropsNavegacaoPeriodo) {
  const irPara = useIrPara();

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        className="mr-3 h-9 rounded-full border-input bg-transparent px-4 text-sm hover:bg-sobreposicao"
        title={dataPorExtenso(hoje)}
        onClick={() => {
          irPara(visao, hoje);
        }}
      >
        Hoje
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-5"
        aria-label={ROTULO_ANTERIOR[visao]}
        title={ROTULO_ANTERIOR[visao]}
        onClick={() => {
          irPara(visao, deslocar(visao, data, -1));
        }}
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-5"
        aria-label={ROTULO_PROXIMO[visao]}
        title={ROTULO_PROXIMO[visao]}
        onClick={() => {
          irPara(visao, deslocar(visao, data, 1));
        }}
      >
        <ChevronRightIcon />
      </Button>
      <h1 className="ml-3 text-[22px] leading-7 font-normal whitespace-nowrap">
        {tituloDoPeriodo(visao, data)}
      </h1>
    </div>
  );
}
