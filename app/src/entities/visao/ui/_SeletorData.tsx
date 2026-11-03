import { CalendarIcon } from "lucide-react";
import { useState } from "react";

import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/shadcn/popover";

import { GradeDoSeletor } from "./_GradeDoSeletor";

type PropsSeletorData = {
  rotulo: "De" | "Até";
  selecionada: DataCivil | null;
  hoje: DataCivil;
  aoEscolher: (data: DataCivil) => void;
};

/** O botão de calendário ao lado do campo e o popover com o mês, como o seletor de data do Google. */
export function SeletorData({
  rotulo,
  selecionada,
  hoje,
  aoEscolher,
}: PropsSeletorData) {
  const [aberto, setAberto] = useState(false);
  const nome = `Escolher a data: ${rotulo}`;

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={nome}
          title={nome}
          className="size-8 shrink-0 rounded-full hover:bg-sobreposicao"
        >
          <CalendarIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={nome}
        align="end"
        className="w-64 rounded-2xl p-3 shadow-popover ring-0"
      >
        <GradeDoSeletor
          selecionada={selecionada}
          hoje={hoje}
          aoEscolher={(data) => {
            aoEscolher(data);
            setAberto(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
