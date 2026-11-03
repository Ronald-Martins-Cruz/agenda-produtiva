import type { ReactNode } from "react";

import { useLayoutCompacto } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";
import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";
import { Sheet, SheetContent } from "@/shared/shadcn/sheet";

type PropsJanelaDaMeta = {
  /** O título, que também dá o nome da janela ("Nova meta", "Excluir a meta?"). */
  titulo: string;
  /** Cancelar, Esc e o clique (ou o toque) fora. */
  aoFechar: () => void;
  children: ReactNode;
};

/** O que o diálogo e a folha dividem: a folga, a sombra do popover e a rolagem própria. */
const CLASSES_DA_JANELA = "max-h-[90svh] gap-6 overflow-y-auto p-6 shadow-popover ring-0";

/**
 * A janela do formulário da meta e das confirmações, aberta enquanto existe:
 * no largo, o diálogo no meio da tela, como os de Categorias; no compacto,
 * uma folha pela base, na largura toda, de até 90 % da altura e com rolagem
 * própria, como os detalhes do item do backlog (escopo v3.2 §5).
 */
export function JanelaDaMeta({ titulo, aoFechar, children }: PropsJanelaDaMeta) {
  const compacto = useLayoutCompacto();
  const aoMudarAberto = (aberto: boolean): void => {
    if (!aberto) {
      aoFechar();
    }
  };
  const cabecalho = (
    <DialogTitle className="text-[22px] leading-7 font-normal">{titulo}</DialogTitle>
  );

  if (compacto) {
    return (
      <Sheet open onOpenChange={aoMudarAberto}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          aria-describedby={undefined}
          className={cn(CLASSES_DA_JANELA, "rounded-t-2xl")}
        >
          {cabecalho}
          {children}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Dialog open onOpenChange={aoMudarAberto}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className={cn(CLASSES_DA_JANELA, "rounded-3xl sm:max-w-md")}
      >
        {cabecalho}
        {children}
      </DialogContent>
    </Dialog>
  );
}
