import type { ReactNode } from "react";

import { useLayoutCompacto } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";
import { Dialog, DialogContent } from "@/shared/shadcn/dialog";
import { Sheet, SheetContent } from "@/shared/shadcn/sheet";
import { ESTILO_DA_FOLHA, porCimaDasFolhas } from "@/shared/ui/porCimaDasFolhas";

type PropsJanelaDoItem = {
  /**
   * O nome da janela, na etapa sem título ("Detalhes do item"); nas outras,
   * `undefined`, e o nome vem do `DialogTitle` da etapa.
   */
  rotulo: string | undefined;
  aoFechar: () => void;
  children: ReactNode;
};

/** O que o diálogo e a folha dividem: sem vão nem recuo, com a sombra do popover e a rolagem própria. */
const CLASSES_DA_JANELA = "max-h-[90svh] gap-0 overflow-y-auto p-0 shadow-popover ring-0";

/**
 * A janela dos detalhes do item, aberta enquanto existe: no largo, o diálogo
 * no meio da tela; no compacto (`useLayoutCompacto`), uma folha modal pela
 * base, na largura toda, de até 90 % da altura e com rolagem própria, como
 * as janelas da tarefa (design §5.5). O `DialogTitle` das etapas vale nos
 * dois (a folha é o mesmo diálogo do Radix). Esc e o toque fora fecham. O
 * aviso de desfazer fica por cima da folha (`porCimaDasFolhas`): tocar nele
 * não a fecha, e enquanto ele está na tela a folha deixa livre, na base, o
 * espaço dele.
 */
export function JanelaDoItem({ rotulo, aoFechar, children }: PropsJanelaDoItem) {
  const compacto = useLayoutCompacto();
  const aoMudarAberto = (aberto: boolean): void => {
    if (!aberto) {
      aoFechar();
    }
  };

  if (compacto) {
    return (
      <Sheet open onOpenChange={aoMudarAberto}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          aria-describedby={undefined}
          aria-label={rotulo}
          onInteractOutside={(evento) => {
            // O aviso está por cima da folha, não fora dela.
            if (porCimaDasFolhas(evento.target)) {
              evento.preventDefault();
            }
          }}
          className={cn(CLASSES_DA_JANELA, "rounded-t-2xl")}
          style={ESTILO_DA_FOLHA}
        >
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
        aria-label={rotulo}
        className={cn(CLASSES_DA_JANELA, "rounded-3xl sm:max-w-lg")}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
