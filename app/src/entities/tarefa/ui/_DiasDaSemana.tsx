import { ToggleGroup, ToggleGroupItem } from "@/shared/shadcn/toggle-group";

import { DIAS_DA_SEMANA } from "./_textosRepeticao";

type PropsDiasDaSemana = {
  /** Os dias escolhidos (0 = domingo). */
  dias: readonly number[];
  aoMudar: (dias: number[]) => void;
};

/**
 * "Repetir:" e os dias da semana, D S T Q Q S S, como no Google: cada dia é
 * um botão que fica pressionado quando escolhido (o nome acessível é o dia
 * por extenso).
 */
export function DiasDaSemana({ dias, aoMudar }: PropsDiasDaSemana) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm">Repetir:</span>
      <ToggleGroup
        type="multiple"
        spacing={2}
        value={dias.map(String)}
        onValueChange={(valores) => {
          aoMudar(valores.map(Number).sort((a, b) => a - b));
        }}
      >
        {DIAS_DA_SEMANA.map((dia, indice) => (
          <ToggleGroupItem
            key={dia.nome}
            value={String(indice)}
            aria-label={dia.nome}
            title={dia.nome}
            className="size-8 rounded-full text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {dia.inicial}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
