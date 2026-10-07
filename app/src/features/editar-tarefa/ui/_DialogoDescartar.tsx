import { Button } from "@/shared/shadcn/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";

type PropsDialogoDescartar = {
  aberto: boolean;
  aoContinuar: () => void;
  aoDescartar: () => void;
};

/**
 * A pergunta ao sair com mudança não salva, como a do Google: "Continuar
 * editando" (também Esc e clique fora) fica na página; "Descartar" sai sem
 * salvar.
 */
export function DialogoDescartar({
  aberto,
  aoContinuar,
  aoDescartar,
}: PropsDialogoDescartar) {
  return (
    <Dialog
      open={aberto}
      onOpenChange={(abrir) => {
        if (!abrir) {
          aoContinuar();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-6 rounded-3xl p-6 shadow-popover ring-0 sm:max-w-sm"
      >
        <DialogTitle className="text-[22px] leading-7 font-normal">
          Descartar alterações não salvas?
        </DialogTitle>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" className="text-primary" onClick={aoContinuar}>
            Continuar editando
          </Button>
          <Button type="button" variant="ghost" className="text-primary" onClick={aoDescartar}>
            Descartar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
