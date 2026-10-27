import { CalendarCheck2Icon } from "lucide-react";

import { cn } from "@/shared/lib/tailwind";

/**
 * O ícone e o nome "Agenda", no lugar da marca do Google: no cabeçalho do
 * largo e, no compacto, no topo da folha da gaveta (o cabeçalho compacto não
 * tem espaço para eles).
 */
export function MarcaDaAgenda({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 pl-1", className)}>
      <CalendarCheck2Icon
        aria-hidden
        strokeWidth={1.75}
        className="size-9 text-primary"
      />
      <span className="text-[22px] leading-7 text-muted-foreground">
        Agenda
      </span>
    </span>
  );
}
