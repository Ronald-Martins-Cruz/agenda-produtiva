import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import {
  detalheDaCarga,
  horasDaCarga,
  pontosDaCarga,
  textoDaCarga,
} from "./_textosDaCarga";
import { useProdutividade } from "./useProdutividade";

/**
 * O "·" entre os pontos e as horas, desenhado depois dos pontos (`::after`)
 * no vão entre eles (`gap-x-3`): não é um item da linha nem entra no texto
 * dos pontos.
 */
const SEPARADOR =
  "relative after:absolute after:top-0 after:left-full after:w-3 after:text-center after:content-['·']";

type PropsPlanejadoDoDia = {
  dia: DataCivil;
  /**
   * Só os pontos ("12 pts"), sem as horas: a Semana compacta (fase 41). O
   * nome e o detalhe continuam os da carga inteira.
   */
  soPontos?: boolean;
  className?: string;
};

/**
 * A carga planejada de um dia ("12 pts · 5 h"), discreta, como a API a soma,
 * com o detalhe no hover. Dia sem tarefa, carga que falhou e provedor que não
 * pede a carga não mostram nada. A posição e a largura máxima são de quem o
 * usa (`className`).
 *
 * Os pontos e as horas são duas partes: quando não cabem numa linha, as horas
 * descem para a segunda, embaixo dos pontos. O "·" entre elas é desenhado
 * depois dos pontos, no vão entre as duas (que só existe na mesma linha),
 * sem ocupar lugar; quando elas descem, ele sobra à direita dos pontos, fora
 * da caixa, e é cortado (`overflow-hidden`). Por não ser um item da linha,
 * ele nunca desce sozinho para uma linha só dele: a carga tem no máximo duas
 * linhas. Uma parte mais larga que a caixa (a coluna estreita do largo, com a
 * gaveta aberta) encolhe e é cortada pela direita, com reticências, e nunca
 * pela esquerda, que mostraria outro número: a 1024 px, a caixa de 23,5 px
 * mostra "10 …" sobre "30 …"; de ~1065 a ~1110 px, "10 p…".
 */
export function PlanejadoDoDia({ dia, soPontos = false, className }: PropsPlanejadoDoDia) {
  const { carga } = useProdutividade();
  const doDia = carga.get(dia);
  if (doDia === undefined) {
    return null;
  }
  const horas = soPontos ? null : horasDaCarga(doDia);
  return (
    <span
      role="img"
      aria-label={`Planejado do dia: ${textoDaCarga(doDia)}`}
      title={detalheDaCarga(doDia)}
      className={cn(
        "flex flex-wrap justify-end gap-x-3 overflow-hidden text-[11px] leading-none font-medium text-muted-foreground",
        className,
      )}
    >
      <span className={cn("min-w-0", horas !== null && SEPARADOR)}>
        <span className="block truncate">{pontosDaCarga(doDia)}</span>
      </span>
      {horas !== null && <span className="min-w-0 truncate">{horas}</span>}
    </span>
  );
}
