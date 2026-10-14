import type { Ocorrencia } from "@/entities/ocorrencia";

import { textoDoIntervalo } from "./_textos";

type PropsTextoDoBloco = {
  ocorrencia: Ocorrencia;
  /** O bloco tem altura para duas linhas (`MINUTOS_PARA_DUAS_LINHAS`). */
  duasLinhas: boolean;
};

/**
 * O texto do bloco, como no Google: no bloco alto, o título e, embaixo, o
 * intervalo ("14:00 – 16:30"); no curto, o título e o início numa linha só
 * ("título, 14:00"). Cada linha é cortada com reticências.
 */
export function TextoDoBloco({ ocorrencia, duasLinhas }: PropsTextoDoBloco) {
  if (duasLinhas) {
    return (
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-medium">{ocorrencia.titulo}</span>
        <span className="truncate">{textoDoIntervalo(ocorrencia)}</span>
      </span>
    );
  }
  return (
    <span className="min-w-0 truncate">
      <span className="font-medium">{ocorrencia.titulo}</span>
      {ocorrencia.hora === null ? null : `, ${ocorrencia.hora}`}
    </span>
  );
}
