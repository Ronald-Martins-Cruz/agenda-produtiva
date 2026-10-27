import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import {
  deslocar,
  tituloCurtoDoPeriodo,
  tituloDoPeriodo,
  type Visao,
} from "@/entities/visao";
import { useLayoutCompacto } from "@/shared/hooks";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { ROTULO_ANTERIOR, ROTULO_PROXIMO } from "./_textosDaVisao";
import { TituloDaTela } from "./TituloDaTela";
import { useIrPara } from "./_useIrPara";

type PropsNavegacaoPeriodo = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/**
 * "Hoje", ‹ › e o título do período exibido. No compacto, o título é o curto
 * e fica na primeira linha do cabeçalho; Hoje e ‹ ›, na segunda.
 */
export function NavegacaoPeriodo({ visao, data, hoje }: PropsNavegacaoPeriodo) {
  const irPara = useIrPara();
  const compacto = useLayoutCompacto();
  const titulo = compacto
    ? tituloCurtoDoPeriodo(visao, data)
    : tituloDoPeriodo(visao, data);

  return (
    <div className="flex items-center gap-1 max-largo:contents">
      <Button
        variant="outline"
        className="mr-3 h-9 rounded-full border-input bg-transparent px-4 text-sm hover:bg-sobreposicao max-largo:order-3 max-largo:mr-0 max-largo:ml-2"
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
        className="size-9 rounded-full hover:bg-sobreposicao max-largo:order-3 [&_svg:not([class*='size-'])]:size-5"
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
        className="size-9 rounded-full hover:bg-sobreposicao max-largo:order-3 [&_svg:not([class*='size-'])]:size-5"
        aria-label={ROTULO_PROXIMO[visao]}
        title={ROTULO_PROXIMO[visao]}
        onClick={() => {
          irPara(visao, deslocar(visao, data, 1));
        }}
      >
        <ChevronRightIcon />
      </Button>
      <TituloDaTela>{titulo}</TituloDaTela>
    </div>
  );
}
