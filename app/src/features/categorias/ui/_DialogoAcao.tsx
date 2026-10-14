import type { ReactNode } from "react";

import { Button } from "@/shared/shadcn/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";

import { TEXTOS } from "./_textos";

type PropsDialogoAcao = {
  /** Diz a ação: "Nova categoria", `Renomear "Trabalho"`. */
  titulo: string;
  /** O botão que confirma ("Salvar" ou "Excluir"). */
  confirmar: string;
  /** Falso enquanto o que foi preenchido não pode ir à API. */
  podeConfirmar: boolean;
  /** Um pedido está em curso: nada confirma de novo. */
  executando: boolean;
  aoConfirmar: () => void;
  /** Cancelar, Esc e o clique fora. */
  aoCancelar: () => void;
  children: ReactNode;
};

/**
 * A moldura dos diálogos da tela, como os da agenda: o título, os campos, e
 * Cancelar e o botão que confirma. Fica aberto enquanto montado: quem o
 * monta o tira para fechar. Enter num campo confirma (o `form`).
 */
export function DialogoAcao({
  titulo,
  confirmar,
  podeConfirmar,
  executando,
  aoConfirmar,
  aoCancelar,
  children,
}: PropsDialogoAcao) {
  return (
    <Dialog
      open
      onOpenChange={(abrir) => {
        if (!abrir) {
          aoCancelar();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-6 rounded-3xl p-6 shadow-popover ring-0 sm:max-w-sm"
      >
        <DialogTitle className="text-[22px] leading-7 font-normal">
          {titulo}
        </DialogTitle>
        <form
          className="flex flex-col gap-6"
          onSubmit={(evento) => {
            evento.preventDefault();
            if (podeConfirmar && !executando) {
              aoConfirmar();
            }
          }}
        >
          {children}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-primary"
              onClick={aoCancelar}
            >
              {TEXTOS.cancelar}
            </Button>
            <Button
              type="submit"
              disabled={!podeConfirmar || executando}
              className="h-9 rounded-full px-6"
            >
              {confirmar}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
