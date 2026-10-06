import { PlusIcon } from "lucide-react";

type PropsBotaoCriar = {
  /** Sem ação até a fase 12. */
  aoCriar?: (() => void) | undefined;
};

/** O "Criar" da barra lateral, no formato de botão flutuante do Google. */
export function BotaoCriar({ aoCriar }: PropsBotaoCriar) {
  return (
    <button
      type="button"
      onClick={aoCriar}
      className="flex h-14 w-fit items-center gap-3 rounded-2xl bg-criar pr-6 pl-4 text-sm font-medium text-criar-foreground shadow-criar transition-shadow outline-none hover:bg-[color-mix(in_oklab,var(--criar),var(--foreground)_6%)] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <PlusIcon aria-hidden className="size-6 text-primary" />
      Criar
    </button>
  );
}
