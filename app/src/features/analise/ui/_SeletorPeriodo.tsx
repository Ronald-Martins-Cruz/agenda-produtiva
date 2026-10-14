import { ChevronDownIcon } from "lucide-react";

import {
  ehTipoDePeriodo,
  TIPOS_DE_PERIODO,
  trocarTipoDaAnalise,
  type PeriodoAnalise,
} from "@/entities/visao";
import { Button } from "@/shared/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/shadcn/dropdown-menu";

import { NOME_DO_PERIODO } from "./_textosDaAnalise";
import { useIrParaAnalise } from "./_useIrParaAnalise";

/**
 * Semana / Mês / Ano / Personalizado, no lugar do Dia / Semana / Mês da
 * Agenda, no mesmo menu. Trocar guarda a data de referência; o Personalizado
 * começa com os dias do período que estava na tela.
 */
export function SeletorPeriodo({ periodo }: { periodo: PeriodoAnalise }) {
  const irPara = useIrParaAnalise();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-9 gap-2 rounded-full border-input bg-transparent pr-3 pl-4 text-sm hover:bg-sobreposicao"
          aria-label={`Período: ${NOME_DO_PERIODO[periodo.tipo]}`}
        >
          {NOME_DO_PERIODO[periodo.tipo]}
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-md py-2 shadow-popover">
        <DropdownMenuRadioGroup
          value={periodo.tipo}
          onValueChange={(escolhido) => {
            if (ehTipoDePeriodo(escolhido)) {
              irPara(trocarTipoDaAnalise(periodo, escolhido));
            }
          }}
        >
          {TIPOS_DE_PERIODO.map((tipo) => (
            <DropdownMenuRadioItem key={tipo} value={tipo} className="h-10 pl-4">
              {NOME_DO_PERIODO[tipo]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
