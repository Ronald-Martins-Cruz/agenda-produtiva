type PropsBarraDeProgresso = {
  /** 0 a 100, como a API o devolveu; `null` sem número (barra indeterminada, vazia). */
  percentual: number | null;
};

/** A barra do painel: trilho cinza e preenchimento na cor de destaque. */
export function BarraDeProgresso({ percentual }: PropsBarraDeProgresso) {
  return (
    <div
      role="progressbar"
      aria-label="Produtividade do período"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentual ?? undefined}
      className="h-2 w-full overflow-hidden rounded-full bg-sobreposicao"
    >
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${String(percentual ?? 0)}%` }}
      />
    </div>
  );
}
