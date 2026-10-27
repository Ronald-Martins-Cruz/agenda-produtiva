import { Fragment } from "react";

import { MarcaNaoFiz } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type { BlocoAgrupado } from "../model";
import { LIGACAO_DOS_TITULOS, textoDoIntervalo } from "./_textos";

type PropsTextoDoGrupo = {
  bloco: BlocoAgrupado;
  /** O bloco tem altura para duas linhas (`MINUTOS_PARA_DUAS_LINHAS`). */
  duasLinhas: boolean;
  /** A chave da ocorrência sendo arrastada, ou `null`. */
  arrastada: string | null;
};

/**
 * O texto do bloco agrupado, como o de uma tarefa (`TextoDoBloco`): no bloco
 * alto, os títulos e, embaixo, o intervalo do grupo ("06:00 – 06:40"); no
 * curto, os títulos e o início numa linha só. Os títulos vêm ligados por
 * " + ", cada um com a situação da tarefa: riscado na concluída, com o ✕
 * antes na "Não fiz" e esmaecido enquanto ela é arrastada.
 */
export function TextoDoGrupo({ bloco, duasLinhas, arrastada }: PropsTextoDoGrupo) {
  const titulos = bloco.ocorrencias.map((ocorrencia, indice) => (
    <Fragment key={ocorrencia.chave}>
      {indice > 0 ? LIGACAO_DOS_TITULOS : null}
      <span
        className={cn(
          ocorrencia.concluida && "line-through",
          arrastada === ocorrencia.chave && "opacity-40",
        )}
      >
        {ocorrencia.naoFeita ? (
          <MarcaNaoFiz className="mr-0.5 inline-block align-[-2px]" />
        ) : null}
        {ocorrencia.titulo}
      </span>
    </Fragment>
  ));

  if (duasLinhas) {
    return (
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-medium">{titulos}</span>
        <span className="truncate">{textoDoIntervalo(bloco)}</span>
      </span>
    );
  }
  return (
    <span className="min-w-0 truncate">
      <span className="font-medium">{titulos}</span>
      {bloco.hora === null ? null : `, ${bloco.hora}`}
    </span>
  );
}
