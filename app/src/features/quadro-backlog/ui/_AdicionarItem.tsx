import { PlusIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { Button } from "@/shared/shadcn/button";

import { FormularioNovoItem } from "./_FormularioNovoItem";
import { TEXTOS } from "./_textos";

/**
 * "+ Adicionar um item", no fim da lista: abre o campo do título no lugar do
 * botão, e o campo recolhido volta a ser o botão.
 */
export function AdicionarItem({ categoriaId }: { categoriaId: number }) {
  const [aberto, setAberto] = useState(false);
  const fechar = useCallback(() => {
    setAberto(false);
  }, []);

  return aberto ? (
    <FormularioNovoItem categoriaId={categoriaId} aoFechar={fechar} />
  ) : (
    <Button
      type="button"
      variant="ghost"
      className="justify-start text-muted-foreground hover:bg-sobreposicao"
      onClick={() => {
        setAberto(true);
      }}
    >
      <PlusIcon data-icon="inline-start" />
      {TEXTOS.adicionarUmItem}
    </Button>
  );
}
