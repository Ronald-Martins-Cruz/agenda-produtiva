import { ToggleGroup, ToggleGroupItem } from "@/shared/shadcn/toggle-group";

import { ehUnidade, type Unidade } from "../model";

type PropsAlternadorUnidade = {
  valor: Unidade;
  aoMudar: (unidade: Unidade) => void;
};

/**
 * Pontos | Horas, no topo da tela. Clicar no que já está marcado não o
 * desmarca: sempre há uma unidade.
 */
export function AlternadorUnidade({ valor, aoMudar }: PropsAlternadorUnidade) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      aria-label="Pontos ou horas"
      value={valor}
      onValueChange={(escolhida) => {
        if (ehUnidade(escolhida)) {
          aoMudar(escolhida);
        }
      }}
    >
      <ToggleGroupItem value="pontos" className="px-4">
        Pontos
      </ToggleGroupItem>
      <ToggleGroupItem value="horas" className="px-4">
        Horas
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
