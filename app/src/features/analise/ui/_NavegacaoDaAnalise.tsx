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
 * título: o período sai dos campos dele. No compacto, o título fica na
 * primeira linha do cabeçalho, e Hoje e ‹ ›, na segunda; se ele não couber
 * na primeira, corta com reticências, e o indicador e o avatar continuam
 * nela (as mesmas classes do `TituloDaTela` da casca). No largo, também
 * cede: numa janela estreita (a 1024 px, a semana que vira o ano), o título
 * corta com reticências, e o seletor de período não passa por cima do avatar.
 */
export function NavegacaoDaAnalise({ periodo, hoje }: PropsNavegacaoDaAnalise) {
  const irPara = useIrParaAnalise();
  const titulo = (
    <h1 className="ml-3 min-w-0 truncate text-[22px] leading-7 font-normal max-largo:order-1 max-largo:ml-1 max-largo:max-w-max max-largo:grow max-largo:basis-0 max-largo:text-lg">
      {tituloDaAnalise(periodo)}
    </h1>
  );
  if (periodo.tipo === "personalizado") {
    return titulo;
  }
  const { tipo, data } = periodo;

  return (
    <div className="flex min-w-0 items-center gap-1 max-largo:contents">
      <Button
        variant="outline"
        className="mr-3 h-9 rounded-full border-input bg-transparent px-4 text-sm hover:bg-sobreposicao max-largo:order-3 max-largo:mr-0 max-largo:ml-2"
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
        className="size-9 rounded-full hover:bg-sobreposicao max-largo:order-3 [&_svg:not([class*='size-'])]:size-5"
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
        className="size-9 rounded-full hover:bg-sobreposicao max-largo:order-3 [&_svg:not([class*='size-'])]:size-5"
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
