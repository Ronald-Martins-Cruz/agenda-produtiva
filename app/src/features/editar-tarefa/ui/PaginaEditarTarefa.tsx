import { Link } from "react-router-dom";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { agora, type DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { formularioDaTarefa, inicioPadrao } from "../model";
import { EdicaoTarefa } from "./_EdicaoTarefa";
import { ERRO_AO_CARREGAR } from "./_textos";
import { useCarregarEdicao } from "./_useCarregarEdicao";

type PropsPaginaEditarTarefa = {
  tarefaId: number;
  /** A data original da ocorrência (`?data=`), numa série. */
  dataOriginal: DataCivil | null;
  /** A ocorrência como os detalhes a mostravam (o estado da navegação), se veio. */
  ocorrencia: Ocorrencia | null;
  /** O caminho da agenda de onde a página foi aberta, se veio. */
  voltar: string | null;
};

/**
 * A página de edição de uma tarefa que existe (`/tarefas/:id/editar`):
 * carrega a tarefa (e a ocorrência, numa série) e abre o formulário com os
 * campos dela. Salvar numa ocorrência de série pergunta o escopo. A tarefa
 * agendada de um item do backlog não oferece a repetição (fase 49).
 */
export function PaginaEditarTarefa({
  tarefaId,
  dataOriginal,
  ocorrencia,
  voltar,
}: PropsPaginaEditarTarefa) {
  const carga = useCarregarEdicao(tarefaId, dataOriginal, ocorrencia);

  if (carga.tipo === "carregando") {
    return <main aria-label="Editar tarefa" aria-busy className="h-svh bg-background" />;
  }
  if (carga.tipo === "falhou") {
    return (
      <main
        aria-label="Editar tarefa"
        className="flex h-svh flex-col items-center justify-center gap-4 bg-background text-foreground"
      >
        <p role="alert" className="text-sm">
          {ERRO_AO_CARREGAR}
        </p>
        <Button asChild variant="outline" className="rounded-full">
          <Link to={voltar ?? "/"}>Voltar à agenda</Link>
        </Button>
      </main>
    );
  }
  const horaSugerida = inicioPadrao(agora()).hora ?? "";
  return (
    <EdicaoTarefa
      nome="Editar tarefa"
      alvo={{ tarefaId, dataOriginal: carga.dataOriginal }}
      inicial={formularioDaTarefa(
        carga.tarefa,
        carga.ocorrencia,
        carga.dataOriginal,
        horaSugerida,
      )}
      voltar={voltar}
      doBacklog={carga.tarefa.origemBacklog !== null}
    />
  );
}
