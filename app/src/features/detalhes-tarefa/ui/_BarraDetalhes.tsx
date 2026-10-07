import { Pencil, Trash, X } from "lucide-react";

import { Button } from "@/shared/shadcn/button";

type PropsBarraDetalhes = {
  ocupado: boolean;
  aoEditar: () => void;
  aoExcluir: () => void;
  aoFechar: () => void;
};

/** Os ícones do topo dos detalhes, como no Google: editar, excluir e fechar. */
export function BarraDetalhes({
  ocupado,
  aoEditar,
  aoExcluir,
  aoFechar,
}: PropsBarraDetalhes) {
  return (
    <div className="flex justify-end gap-1 px-2 pt-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Editar tarefa"
        title="Editar tarefa"
        disabled={ocupado}
        onClick={aoEditar}
      >
        <Pencil />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Excluir tarefa"
        title="Excluir tarefa"
        disabled={ocupado}
        onClick={aoExcluir}
      >
        <Trash />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Fechar"
        title="Fechar"
        onClick={aoFechar}
      >
        <X />
      </Button>
    </div>
  );
}
