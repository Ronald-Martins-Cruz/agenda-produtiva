import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import {
  deslocarAnalise,
  tituloDaAnalise,
  type PeriodoAnalise,
} from "@/entities/visao";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { ROTULO_ANTERIOR, ROTULO_PROXIMO } from "./_textosDaAnalise";
import { useIrParaAnalise } from "./_useIrParaAnalise";

type PropsNavegacaoDaAnalise = {
  periodo: PeriodoAnalise;
  hoje: DataCivil;
};

/**
 * "Hoje", ‹ › e o título do período, como na Agenda. No Personalizado, só o
 * título: o período sai dos campos dele.
 */
export function NavegacaoDaAnalise({ periodo, hoje }: PropsNavegacaoDaAnalise) {
  const irPara = useIrParaAnalise();
  const titulo = (
    <h1 className="ml-3 text-[22px] leading-7 font-normal whitespace-nowrap">
      {tituloDaAnalise(periodo)}
    </h1>
  );
  if (periodo.tipo === "personalizado") {
    return titulo;
  }
  const { tipo, data } = periodo;

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        className="mr-3 h-9 rounded-full border-input bg-transparent px-4 text-sm hover:bg-sobreposicao"
        title={dataPorExtenso(hoje)}
        onClick={() => {
          irPara({ tipo, data: hoje });
        }}
      >
        Hoje
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-5"
        aria-label={ROTULO_ANTERIOR[tipo]}
        title={ROTULO_ANTERIOR[tipo]}
        onClick={() => {
          irPara({ tipo, data: deslocarAnalise(tipo, data, -1) });
        }}
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-5"
        aria-label={ROTULO_PROXIMO[tipo]}
        title={ROTULO_PROXIMO[tipo]}
        onClick={() => {
          irPara({ tipo, data: deslocarAnalise(tipo, data, 1) });
        }}
      >
        <ChevronRightIcon />
      </Button>
      {titulo}
    </div>
  );
}
