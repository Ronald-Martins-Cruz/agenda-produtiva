import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { ehDataExibivel } from "@/entities/visao";
import { mesEAno, somarMeses, type DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

type PropsCabecalhoDoSeletor = {
  idTitulo: string;
  mesExibido: DataCivil;
  aoMudarMes: (passos: number) => void;
};

/** O mês mostrado no seletor e as setas que só trocam esse mês (como no minicalendário). */
export function CabecalhoDoSeletor({
  idTitulo,
  mesExibido,
  aoMudarMes,
}: PropsCabecalhoDoSeletor) {
  return (
    <div className="flex items-center justify-between pb-1 pl-2">
      <h2 id={idTitulo} className="text-sm font-medium">
        {mesEAno(mesExibido)}
      </h2>
      <div className="flex">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-sobreposicao"
          aria-label="Mês anterior"
          disabled={!ehDataExibivel(somarMeses(mesExibido, -1))}
          onClick={() => {
            aoMudarMes(-1);
          }}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-sobreposicao"
          aria-label="Próximo mês"
          disabled={!ehDataExibivel(somarMeses(mesExibido, 1))}
          onClick={() => {
            aoMudarMes(1);
          }}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
}
