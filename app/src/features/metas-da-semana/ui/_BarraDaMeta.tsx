type PropsBarraDaMeta = {
  /** De 0 a 100 (`parteDaBarra`). */
  parte: number;
  /** A cor do preenchimento: a da categoria do alvo, ou a de destaque. */
  cor: string;
};

/** A barrinha de uma meta: o trilho cinza e o preenchimento na cor do alvo. */
export function BarraDaMeta({ parte, cor }: PropsBarraDaMeta) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={parte}
      className="h-1.5 w-full overflow-hidden rounded-full bg-sobreposicao"
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${String(parte)}%`, backgroundColor: cor }}
      />
    </div>
  );
}
