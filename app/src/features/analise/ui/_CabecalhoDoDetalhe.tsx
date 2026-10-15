import { ChevronLeftIcon } from "lucide-react";

import type { CategoriaDaAnalise } from "@/entities/analise";
import { AmostraCor } from "@/entities/categoria";
import { Button } from "@/shared/shadcn/button";

import { corDaCategoria } from "./_dadosDosGraficos";

type PropsCabecalhoDoDetalhe = {
  categoria: CategoriaDaAnalise;
  aoVoltar: () => void;
};

/**
 * Acima dos gráficos, no detalhe: "‹ Todas as categorias", que volta, e o
 * nome da categoria aberta, com a cor dela.
 */
export function CabecalhoDoDetalhe({
  categoria,
  aoVoltar,
}: PropsCabecalhoDoDetalhe) {
  return (
    <div className="flex items-center gap-4">
      <Button variant="ghost" size="sm" onClick={aoVoltar}>
        <ChevronLeftIcon data-icon="inline-start" />
        Todas as categorias
      </Button>
      <h2 className="flex items-center gap-2 text-base font-medium">
        <AmostraCor cor={corDaCategoria(categoria)} />
        {categoria.nome}
      </h2>
    </div>
  );
}
