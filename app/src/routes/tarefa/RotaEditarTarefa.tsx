import { Link } from "react-router-dom";

import { Button } from "@/shared/shadcn/button";

/**
 * `/tarefas/:id/editar` (com `?data=` numa ocorrência de série): o destino
 * do "Editar tarefa" dos detalhes. A página de edição é da fase 13; até lá,
 * esta rota só avisa.
 */
export function RotaEditarTarefa() {
  return (
    <main className="flex h-svh flex-col items-center justify-center gap-4 bg-superficie text-foreground">
      <h1 className="text-[22px]">Editar tarefa</h1>
      <p className="text-sm text-muted-foreground">
        A página de edição ainda não está pronta.
      </p>
      <Button asChild variant="outline" className="rounded-full">
        <Link to="/">Voltar à agenda</Link>
      </Button>
    </main>
  );
}
