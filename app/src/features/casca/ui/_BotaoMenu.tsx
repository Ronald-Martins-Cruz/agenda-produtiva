import { MenuIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/shared/shadcn/button";

import { ID_GAVETA } from "./_textosDaGaveta";

type PropsBotaoMenu = Omit<ComponentProps<typeof Button>, "children"> & {
  /** Se a gaveta está aberta (o `aria-expanded`). */
  gavetaAberta: boolean;
};

/**
 * O ≡ ("Menu principal"), que abre e fecha a gaveta (`aria-controls`). No
 * compacto, a folha da gaveta tem o seu, no mesmo lugar do do cabeçalho, e é
 * ele que a fecha. Os outros atributos (o `onClick`, ou os do `SheetClose`)
 * vão para o botão.
 */
export function BotaoMenu({ gavetaAberta, ...props }: PropsBotaoMenu) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-12 rounded-full hover:bg-sobreposicao [&_svg:not([class*='size-'])]:size-6"
      aria-label="Menu principal"
      title="Menu principal"
      aria-expanded={gavetaAberta}
      aria-controls={ID_GAVETA}
      {...props}
    >
      <MenuIcon />
    </Button>
  );
}
