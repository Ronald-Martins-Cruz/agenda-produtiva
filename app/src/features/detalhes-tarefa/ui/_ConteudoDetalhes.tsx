import { TextAlignStart, Weight } from "lucide-react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";
import { Button } from "@/shared/shadcn/button";

import { textoDaData } from "./_textos";
import { useTextoDaRepeticao } from "./_useTextoDaRepeticao";

type PropsConteudoDetalhes = {
  ocorrencia: Ocorrencia;
  hoje: DataCivil;
  ocupado: boolean;
  erro: string | null;
  aoAlternarConclusao: () => void;
};

/**
 * O corpo dos detalhes: o título, a data e a hora, a repetição em texto, o
 * peso, a descrição e, embaixo, "Marcar como concluída" (ou "Marcar como não
 * concluída").
 */
export function ConteudoDetalhes({
  ocorrencia,
  hoje,
  ocupado,
  erro,
  aoAlternarConclusao,
}: PropsConteudoDetalhes) {
  const repeticao = useTextoDaRepeticao(ocorrencia);
  return (
    <div className="flex flex-col gap-3 px-5 pb-4">
      <div className="flex gap-4">
        <span aria-hidden className="mt-2 size-3.5 shrink-0 rounded bg-tarefa" />
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            className={cn(
              "text-[22px] leading-7 break-words",
              ocorrencia.concluida && "line-through",
            )}
          >
            {ocorrencia.titulo}
          </h2>
          <p className="text-sm">{textoDaData(ocorrencia, hoje)}</p>
          {repeticao === null ? null : <p className="text-sm">{repeticao}</p>}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Weight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <p className="text-sm">Peso {ocorrencia.peso}</p>
      </div>
      {ocorrencia.descricao === "" ? null : (
        <div className="flex items-start gap-4">
          <TextAlignStart
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <p className="min-w-0 text-sm break-words whitespace-pre-wrap">
            {ocorrencia.descricao}
          </p>
        </div>
      )}
      {erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <div className="flex justify-end pt-1">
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
    </div>
  );
}
