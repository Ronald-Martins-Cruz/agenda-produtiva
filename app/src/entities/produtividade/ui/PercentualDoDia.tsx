import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { textoDoPercentual, textoDosPontos } from "../model";
import { useProdutividade } from "./useProdutividade";

type PropsPercentualDoDia = {
  dia: DataCivil;
  /** O dia é do mês exibido; os dos meses vizinhos ficam esmaecidos. */
  doMes?: boolean;
  className?: string;
};

/**
 * O % de um dia, discreto, como a API o devolve. Só existe para os dias até
 * hoje que têm algo que conta: dia futuro, dia sem nada que conte e carga
 * que falhou não mostram nada. A posição é de quem o usa (`className`).
 */
export function PercentualDoDia({
  dia,
  doMes = true,
  className,
}: PropsPercentualDoDia) {
  const { dias } = useProdutividade();
  const produtividade = dias.get(dia);
  if (produtividade === undefined || produtividade.percentual === null) {
    return null;
  }
  const percentual = textoDoPercentual(produtividade.percentual);
  return (
    <span
      role="img"
      aria-label={`Produtividade do dia: ${percentual}`}
      title={textoDosPontos(produtividade)}
      className={cn(
        "text-[11px] leading-none font-medium text-muted-foreground",
        !doMes && "opacity-60",
        className,
      )}
    >
      {percentual}
    </span>
  );
}
