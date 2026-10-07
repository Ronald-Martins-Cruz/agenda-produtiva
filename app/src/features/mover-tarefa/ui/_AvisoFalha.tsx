import { X } from "lucide-react";
import { createPortal } from "react-dom";

type PropsAvisoFalha = { mensagem: string; aoFechar: () => void };

/**
 * O aviso de que mover falhou, no canto inferior esquerdo (onde o Google
 * mostra os avisos), até o usuário fechar ou soltar outra tarefa.
 */
export function AvisoFalha({ mensagem, aoFechar }: PropsAvisoFalha) {
  return createPortal(
    <div
      role="alert"
      className="fixed bottom-6 left-6 z-50 flex items-center gap-3 rounded-md bg-foreground py-2 pr-2 pl-4 text-sm text-background shadow-popover"
    >
      {mensagem}
      <button
        type="button"
        aria-label="Fechar"
        onClick={aoFechar}
        className="flex size-7 items-center justify-center rounded-full hover:bg-background/15"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>,
    document.body,
  );
}
