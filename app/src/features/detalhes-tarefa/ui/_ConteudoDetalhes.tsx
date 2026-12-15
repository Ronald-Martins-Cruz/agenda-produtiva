import { TextAlignStart, Weight } from "lucide-react";

import { AmostraCor, useCategoriaDaTarefa } from "@/entities/categoria";
import { MarcaNaoFiz, type Ocorrencia } from "@/entities/ocorrencia";
import type { DataCivil } from "@/shared/lib/data-civil";
import { formatarPontos } from "@/shared/lib/pontos";
import { cn } from "@/shared/lib/tailwind";
import { TextoMarkdown } from "@/shared/ui/TextoMarkdown";

import { AcoesDaSituacao } from "./_AcoesDaSituacao";
import { LinhaFeitoEm } from "./_LinhaFeitoEm";
import { OrigemNoBacklog } from "./_OrigemNoBacklog";
import { QuadradinhoDaTarefa } from "./_QuadradinhoDaTarefa";
import { textoDaData } from "./_textos";
import { useTextoDaRepeticao } from "./_useTextoDaRepeticao";

type PropsConteudoDetalhes = {
  ocorrencia: Ocorrencia;
  hoje: DataCivil;
  ocupado: boolean;
  erro: string | null;
  aoAlternarConclusao: () => void;
  aoAlternarNaoFeita: () => void;
  aoCorrigirTempo: (minutos: number) => void;
};

/**
 * O corpo dos detalhes: o título (com o quadradinho na cor da tarefa, vazado
 * na "Não fiz"), a data e a hora, a repetição em texto, "Não fiz" com o ✕
 * (na "Não fiz"), "Feito em 5 h de 5 h" (na concluída com duração, fase
 * 58, `LinhaFeitoEm`), a categoria pelo caminho ("Saúde › Sono", com a cor dela;
 * a arquivada também, sem marca), de que item do backlog ela veio (fase 49),
 * o peso, a descrição e, embaixo, os botões
 * do "Não fiz" e da conclusão (`AcoesDaSituacao`).
 */
export function ConteudoDetalhes({
  ocorrencia,
  hoje,
  ocupado,
  erro,
  aoAlternarConclusao,
  aoAlternarNaoFeita,
  aoCorrigirTempo,
}: PropsConteudoDetalhes) {
  const repeticao = useTextoDaRepeticao(ocorrencia);
  const categoria = useCategoriaDaTarefa(ocorrencia.categoriaId);
  return (
    <div className="flex flex-col gap-3 px-5 pb-4">
      <div className="flex gap-4">
        <QuadradinhoDaTarefa ocorrencia={ocorrencia} />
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
      {ocorrencia.naoFeita ? (
        <div className="flex items-center gap-4">
          <MarcaNaoFiz className="size-4 text-muted-foreground" />
          <p className="text-sm">Não fiz</p>
        </div>
      ) : null}
      <LinhaFeitoEm ocorrencia={ocorrencia} ocupado={ocupado} aoSalvar={aoCorrigirTempo} />
      {categoria === null ? null : (
        <div className="flex items-center gap-4">
          <AmostraCor cor={categoria.cor} className="mx-0.5 rounded-sm" />
          <p className="min-w-0 text-sm break-words">{categoria.caminho}</p>
        </div>
      )}
      <OrigemNoBacklog ocorrencia={ocorrencia} />
      <div className="flex items-center gap-4">
        <Weight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <p className="text-sm">Peso {formatarPontos(ocorrencia.peso)}</p>
      </div>
      {ocorrencia.descricao === "" ? null : (
        <div className="flex items-start gap-4">
          <TextAlignStart
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          />
          <TextoMarkdown texto={ocorrencia.descricao} className="flex-1" />
        </div>
      )}
      {erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <AcoesDaSituacao
        ocorrencia={ocorrencia}
        ocupado={ocupado}
        aoAlternarConclusao={aoAlternarConclusao}
        aoAlternarNaoFeita={aoAlternarNaoFeita}
      />
    </div>
  );
}
