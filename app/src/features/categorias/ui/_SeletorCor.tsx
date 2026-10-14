import { CheckIcon } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import {
  ehCorDaPaleta,
  NOME_DA_COR,
  tokensDaCor,
  type CorCategoria,
} from "@/entities/categoria";
import { PALETA_CATEGORIAS } from "@/shared/config/constantes";
import { FieldLegend, FieldSet } from "@/shared/shadcn/field";

import { TEXTOS } from "./_textos";

type PropsSeletorCor = {
  cor: CorCategoria;
  aoMudar: (cor: CorCategoria) => void;
};

/**
 * As dez cores da paleta em círculos, como o seletor de cor do Google, com a
 * marcada num ✓. A cor não é a única pista: cada círculo tem o nome dela
 * (nome acessível e dica no hover).
 */
export function SeletorCor({ cor, aoMudar }: PropsSeletorCor) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{TEXTOS.cor}</FieldLegend>
      <RadioGroupPrimitive.Root
        aria-label={TEXTOS.cor}
        value={cor}
        onValueChange={(valor) => {
          if (ehCorDaPaleta(valor)) {
            aoMudar(valor);
          }
        }}
        className="flex flex-wrap gap-2"
      >
        {PALETA_CATEGORIAS.map((opcao) => {
          const tokens = tokensDaCor(opcao);
          return (
            <RadioGroupPrimitive.Item
              key={opcao}
              value={opcao}
              aria-label={NOME_DA_COR[opcao]}
              title={NOME_DA_COR[opcao]}
              className="flex size-8 items-center justify-center rounded-full outline-none data-[state=checked]:ring-2 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-background"
              style={{ backgroundColor: tokens.fundo, color: tokens.texto }}
            >
              <RadioGroupPrimitive.Indicator>
                <CheckIcon aria-hidden className="size-4" />
              </RadioGroupPrimitive.Indicator>
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroupPrimitive.Root>
    </FieldSet>
  );
}
