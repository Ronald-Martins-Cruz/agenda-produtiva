import { PlusIcon } from "lucide-react";

type PropsBotaoCriar = {
  /** Abre a criação (fase 12); `ancora` é o botão na tela. */
  aoCriar?: ((ancora: DOMRect) => void) | undefined;
};

/** O "Criar" da barra lateral, no formato de botão flutuante do Google. */
export function BotaoCriar({ aoCriar }: PropsBotaoCriar) {
  return (
    <button
      type="button"
      onClick={(evento) => {
        aoCriar?.(evento.currentTarget.getBoundingClientRect());
      }}
      className="flex h-14 w-fit items-center gap-3 rounded-2xl bg-criar pr-6 pl-4 text-sm font-medium text-criar-foreground shadow-criar transition-shadow outline-none hover:bg-[color-mix(in_oklab,var(--criar),var(--foreground)_6%)] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <PlusIcon aria-hidden className="size-6 text-primary" />
      Criar
    </button>
  );
}
