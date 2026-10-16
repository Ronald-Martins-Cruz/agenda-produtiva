import type { Ocorrencia } from "@/entities/ocorrencia";
import { Button } from "@/shared/shadcn/button";

type PropsAcoesDaSituacao = {
  ocorrencia: Ocorrencia;
  ocupado: boolean;
  aoAlternarConclusao: () => void;
  aoAlternarNaoFeita: () => void;
};

/**
 * Os botões de baixo dos detalhes: "Não fiz" (ou "Desmarcar 'Não fiz'", na
 * "Não fiz") ao lado de "Marcar como concluída" (ou "Marcar como não
 * concluída", na concluída). A "Não fiz" nunca é concluída: concluí-la tira
 * a marca (a API cuida).
 */
export function AcoesDaSituacao({
  ocorrencia,
  ocupado,
  aoAlternarConclusao,
  aoAlternarNaoFeita,
}: PropsAcoesDaSituacao) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <Button
        type="button"
        variant="outline"
        disabled={ocupado}
        onClick={aoAlternarNaoFeita}
        className="h-9 rounded-full px-4"
      >
        {ocorrencia.naoFeita ? "Desmarcar 'Não fiz'" : "Não fiz"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={ocupado}
        onClick={aoAlternarConclusao}
        className="h-9 rounded-full px-4"
      >
        {ocorrencia.concluida
          ? "Marcar como não concluída"
          : "Marcar como concluída"}
      </Button>
    </div>
  );
}
