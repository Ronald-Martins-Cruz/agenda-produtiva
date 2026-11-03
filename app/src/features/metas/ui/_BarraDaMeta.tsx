import { tokensDaCor, type CorCategoria } from "@/entities/categoria";
import type { ProgressoDaMeta } from "@/entities/meta";

const CEM_POR_CENTO = 100;

type PropsBarraDaMeta = {
  progresso: ProgressoDaMeta;
  /** A cor da categoria do alvo; sem ela (todas as tarefas), a cor de destaque. */
  cor: CorCategoria | null;
  /** A encerrada: a barra em cinza, como o resto do cartão. */
  apagada: boolean;
};

/**
 * A barra do período: quanto do valor o número já cobre, até cheia (vezes e
 * horas podem passar do valor, e a barra satura). Sem número (a neutra), vazia.
 */
export function BarraDaMeta({ progresso, cor, apagada }: PropsBarraDaMeta) {
  const parte =
    progresso.numero === null || progresso.valor <= 0
      ? 0
      : Math.min(CEM_POR_CENTO, Math.floor((progresso.numero * CEM_POR_CENTO) / progresso.valor));
  const preenchimento = apagada
    ? "var(--muted-foreground)"
    : cor === null
      ? "var(--primary)"
      : tokensDaCor(cor).fundo;

  return (
    <div
      role="progressbar"
      aria-label="Progresso"
      aria-valuemin={0}
      aria-valuemax={CEM_POR_CENTO}
      aria-valuenow={parte}
      className="h-2 w-full overflow-hidden rounded-full bg-sobreposicao"
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${String(parte)}%`, backgroundColor: preenchimento }}
      />
    </div>
  );
}
