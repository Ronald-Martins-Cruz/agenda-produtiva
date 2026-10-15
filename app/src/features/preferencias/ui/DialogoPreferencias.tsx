import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";

import { FormularioPreferencias } from "./_FormularioPreferencias";
import { TEXTOS } from "./_textos";

type PropsDialogoPreferencias = {
  aberto: boolean;
  /** Cancelar, Esc, o clique fora, e depois de salvar. */
  aoFechar: () => void;
};

/**
 * O diálogo "Preferências" (escopo v2.1 §3, design §5.12), aberto pelo menu
 * do avatar: por enquanto, o "Abrir a agenda em" Dia, Semana ou Mês. Salvar
 * grava na API e não muda a tela aberta: a escolha vale na próxima vez que
 * a agenda abrir pela raiz. Sem desfazer: Cancelar fecha sem gravar.
 */
export function DialogoPreferencias({ aberto, aoFechar }: PropsDialogoPreferencias) {
  return (
    <Dialog
      open={aberto}
      onOpenChange={(abrir) => {
        if (!abrir) {
          aoFechar();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-6 rounded-3xl p-6 shadow-popover ring-0 sm:max-w-sm"
      >
        <DialogTitle className="text-[22px] leading-7 font-normal">
          {TEXTOS.titulo}
        </DialogTitle>
        <FormularioPreferencias aoFechar={aoFechar} />
      </DialogContent>
    </Dialog>
  );
}
