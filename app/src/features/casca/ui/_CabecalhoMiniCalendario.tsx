import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/shared/shadcn/button";

type PropsCabecalhoMiniCalendario = {
  idTitulo: string;
  titulo: string;
  podeVoltar: boolean;
  podeAvancar: boolean;
  aoMudarMes: (passos: number) => void;
};

/** O mês mostrado no minicalendário e as setas que só trocam esse mês. */
export function CabecalhoMiniCalendario({
  idTitulo,
  titulo,
  podeVoltar,
  podeAvancar,
  aoMudarMes,
}: PropsCabecalhoMiniCalendario) {
  return (
    <div className="flex items-center justify-between pb-1 pl-2">
      <h2 id={idTitulo} className="text-sm font-medium">
        {titulo}
      </h2>
      <div className="flex">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-sobreposicao"
          aria-label="Mês anterior"
          disabled={!podeVoltar}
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
          disabled={!podeAvancar}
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
