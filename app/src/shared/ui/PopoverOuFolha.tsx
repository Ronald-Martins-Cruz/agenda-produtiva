import type { ReactElement, ReactNode } from "react";

import { useLayoutCompacto } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/shadcn/popover";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/shadcn/sheet";
import { AncoraFixa } from "@/shared/ui/AncoraFixa";
import { ESTILO_DA_FOLHA, porCimaDasFolhas } from "@/shared/ui/porCimaDasFolhas";

/**
 * Onde a janela se ancora no largo: num retângulo fixo da tela, capturado no
 * clique (`AncoraFixa`: a criação e os detalhes), ou no próprio elemento que
 * a abre (o bloco agrupado), que vira o gatilho do popover no largo e o da
 * folha no compacto.
 */
type Ancoragem =
  | { ancora: DOMRect; gatilho?: never }
  | { gatilho: ReactElement; ancora?: never };

type PropsPopoverOuFolha = Ancoragem & {
  /** Aberta ou não: quem usa controla. */
  aberto: boolean;
  /**
   * O `onOpenChange` do Radix, nos dois layouts: `false` com Esc, o toque
   * fora e, na folha, o foco que vai para outra janela (como no popover).
   */
  aoMudarAberto: (aberto: boolean) => void;
  /** O nome da janela (o `aria-label` do `dialog`): "Nova tarefa". */
  rotulo: string;
  /** A largura do popover no largo ("w-104"); a folha tem a largura da tela. */
  largura: string;
  /** O foco inicial (o `onOpenAutoFocus` do Radix); sem ele, o padrão do Radix. */
  aoAbrirFoco?: ((evento: Event) => void) | undefined;
  /**
   * Enquanto verdadeiro (ex.: um diálogo modal aberto por cima desta janela,
   * como "Repetição personalizada"), interação externa e Esc não a fecham.
   */
  travaFechamento?: boolean;
  children: ReactNode;
};

/** O visual que o popover e a folha dividem (o cartão do Google). */
const CLASSES_DA_JANELA = "gap-0 p-0 shadow-popover ring-0";

/**
 * Uma janela da tarefa (a criação, os detalhes, o bloco agrupado) que
 * escolhe pelo layout (`useLayoutCompacto`) e é o único lugar dessa escolha
 * (decisões da v3). No largo, o popover de sempre, ao lado do que foi
 * clicado (`side="right"`, `align="start"`, 8 px, 16 px das bordas, virando
 * para a esquerda sem espaço). No compacto, uma folha modal pela base, na
 * largura toda, de até 90 % da altura, com rolagem própria e o fundo
 * escurecido. Os dois têm os mesmos `children`, o mesmo nome e o mesmo
 * `onOpenChange`: Esc e o toque fora fecham. A folha também fecha quando o
 * foco vai para outra janela (os detalhes abertos de uma linha do grupo),
 * como o popover. O que fica por cima das folhas (o aviso de desfazer,
 * `porCimaDasFolhas`) não conta como fora: tocar nele não fecha a folha, e
 * enquanto ele está na tela a folha deixa livre, na base, o espaço dele.
 */
function bloquearSeTravado(travado: boolean) {
  return (evento: { preventDefault: () => void }): void => {
    if (travado) {
      evento.preventDefault();
    }
  };
}

export function PopoverOuFolha({
  aberto,
  aoMudarAberto,
  rotulo,
  largura,
  aoAbrirFoco,
  travaFechamento = false,
  children,
  ...ancoragem
}: PropsPopoverOuFolha) {
  const compacto = useLayoutCompacto();
  const bloquear = bloquearSeTravado(travaFechamento);
  const aoMudar = (proximo: boolean): void => {
    if (proximo || !travaFechamento) {
      aoMudarAberto(proximo);
    }
  };

  if (compacto) {
    return (
      <Sheet open={aberto} onOpenChange={aoMudar}>
        {ancoragem.gatilho === undefined ? null : (
          <SheetTrigger asChild>{ancoragem.gatilho}</SheetTrigger>
        )}
        <SheetContent
          side="bottom"
          showCloseButton={false}
          aria-label={rotulo}
          onOpenAutoFocus={aoAbrirFoco}
          onEscapeKeyDown={bloquear}
          onInteractOutside={(evento) => {
            if (travaFechamento || porCimaDasFolhas(evento.target)) {
              evento.preventDefault();
            }
          }}
          onFocusOutside={(evento) => {
            if (travaFechamento) {
              evento.preventDefault();
            } else if (aberto && !porCimaDasFolhas(evento.target)) {
              aoMudarAberto(false);
            }
          }}
          className={cn(CLASSES_DA_JANELA, "max-h-[90svh] overflow-y-auto rounded-t-2xl")}
          style={ESTILO_DA_FOLHA}
        >
          {children}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Popover open={aberto} onOpenChange={aoMudar}>
      {ancoragem.gatilho === undefined ? (
        <AncoraFixa retangulo={ancoragem.ancora} />
      ) : (
        <PopoverTrigger asChild>{ancoragem.gatilho}</PopoverTrigger>
      )}
      <PopoverContent
        aria-label={rotulo}
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        onOpenAutoFocus={aoAbrirFoco}
        onEscapeKeyDown={bloquear}
        onInteractOutside={bloquear}
        onFocusOutside={bloquear}
        className={cn(CLASSES_DA_JANELA, "max-h-[90svh] overflow-y-auto rounded-2xl", largura)}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
