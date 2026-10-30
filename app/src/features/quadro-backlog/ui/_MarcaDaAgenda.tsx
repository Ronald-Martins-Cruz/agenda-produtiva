import { CalendarClockIcon, CalendarIcon, CalendarX2Icon } from "lucide-react";

import { marcaDaAgenda, type ItemBacklog, type MarcaDaAgenda as Marca } from "@/entities/backlog";
import { cn } from "@/shared/lib/tailwind";

const ICONES = {
  agendado: CalendarIcon,
  atrasado: CalendarClockIcon,
  naoFiz: CalendarX2Icon,
} as const;

const CORES: Record<Marca["tipo"], string> = {
  agendado: "text-primary",
  atrasado: "font-medium text-destructive",
  naoFiz: "text-muted-foreground",
};

/**
 * A marca da agenda no cartão (design §5.13), embaixo do peso e da espera:
 * a data da tarefa agendada ("qui, 08/10 · 14:00"), "Atrasado desde seg,
 * 05/10" em destaque, ou a última tentativa ("Não fiz em seg, 05/10"). Sem
 * nenhuma, ou no cartão concluído ou descartado, nada. A situação é a que a
 * API deu contra o hoje do navegador.
 */
export function MarcaDaAgenda({ item }: { item: ItemBacklog }) {
  const marca = marcaDaAgenda(item);
  if (marca === null) {
    return null;
  }
  const Icone = ICONES[marca.tipo];
  return (
    <p
      data-testid="marca-da-agenda"
      className={cn("flex items-center gap-1 text-xs leading-4", CORES[marca.tipo])}
    >
      <Icone aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{marca.texto}</span>
    </p>
  );
}
