import { nomeDoFantasma, tituloDoRascunho, type Rascunho } from "@/entities/tarefa";

type PropsFantasmaDiaInteiro = { rascunho: Rascunho };

/** A tarefa sem hora que está sendo criada, na faixa "dia inteiro" do dia dela. */
export function FantasmaDiaInteiro({ rascunho }: PropsFantasmaDiaInteiro) {
  return (
    <div
      role="img"
      aria-label={nomeDoFantasma(rascunho)}
      className="pointer-events-none flex h-5.5 w-full min-w-0 shrink-0 items-center rounded bg-tarefa px-1.5 text-xs font-medium text-tarefa-foreground shadow-popover"
    >
      <span className="min-w-0 truncate">{tituloDoRascunho(rascunho)}</span>
    </div>
  );
}
