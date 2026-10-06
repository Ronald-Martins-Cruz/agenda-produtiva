import { ChevronDownIcon } from "lucide-react";

import { ehVisao, VISOES, type Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/shadcn/dropdown-menu";

import { NOME_DA_VISAO } from "./_textosDaVisao";
import { useIrPara } from "./_useIrPara";

type PropsSeletorVisao = {
  visao: Visao;
  data: DataCivil;
};

/** Dia / Semana / Mês, num menu como o do Google; trocar mantém a data. */
export function SeletorVisao({ visao, data }: PropsSeletorVisao) {
  const irPara = useIrPara();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-9 gap-2 rounded-full border-input bg-transparent pr-3 pl-4 text-sm hover:bg-sobreposicao"
          aria-label={`Visão: ${NOME_DA_VISAO[visao]}`}
        >
          {NOME_DA_VISAO[visao]}
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 rounded-md py-2 shadow-popover">
        <DropdownMenuRadioGroup
          value={visao}
          onValueChange={(escolhida) => {
            if (ehVisao(escolhida)) {
              irPara(escolhida, data);
            }
          }}
        >
          {VISOES.map((opcao) => (
            <DropdownMenuRadioItem key={opcao} value={opcao} className="h-10 pl-4">
              {NOME_DA_VISAO[opcao]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
