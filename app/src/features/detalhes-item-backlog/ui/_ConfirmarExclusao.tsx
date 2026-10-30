import { Button } from "@/shared/shadcn/button";
import { DialogTitle } from "@/shared/shadcn/dialog";

import { TEXTOS, textoDaExclusao } from "./_textos";

type PropsConfirmarExclusao = {
  titulo: string;
  ocupado: boolean;
  erro: string | null;
  aoConfirmar: () => void;
  aoCancelar: () => void;
};

/**
 * "Excluir item?", no lugar dos detalhes: diz o que sai (o item e o
 * histórico; as tarefas da agenda ficam). "Excluir" exclui, com o aviso de
 * desfazer; "Cancelar" volta aos detalhes.
 */
export function ConfirmarExclusao({
  titulo,
  ocupado,
  erro,
  aoConfirmar,
  aoCancelar,
}: PropsConfirmarExclusao) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <DialogTitle className="text-[22px] leading-7 font-normal">{TEXTOS.excluirItem}</DialogTitle>
      <p className="text-sm break-words text-muted-foreground">{textoDaExclusao(titulo)}</p>
      {erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="rounded-full text-primary" onClick={aoCancelar}>
          {TEXTOS.cancelar}
        </Button>
        <Button type="button" variant="ghost" className="rounded-full text-destructive" disabled={ocupado} onClick={aoConfirmar}>
          {TEXTOS.excluir}
        </Button>
      </div>
    </div>
  );
}
