import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";

import { ESCOPOS, type Escopo, type RespostaEscopo } from "../model";
import { FormularioEscopo } from "./_FormularioEscopo";

type PropsDialogoEscopo = {
  aberto: boolean;
  /** O título, que diz a ação: "Excluir tarefa recorrente". */
  titulo: string;
  /**
   * Os escopos oferecidos, nesta ordem; o primeiro vem marcado. Padrão: os
   * três. Mudar a repetição não oferece "esta" (design §3.1).
   */
  escopos?: readonly Escopo[];
  /** Chamado uma vez por abertura: com o escopo no OK, ou "cancelado" (Cancelar, Esc, clique fora). */
  aoResponder: (resposta: RespostaEscopo) => void;
};

/**
 * O diálogo de escopo de uma tarefa repetida (modal), como o do Google:
 * "Esta tarefa", "Esta e as seguintes" e "Todas as tarefas", com Cancelar e
 * OK. Só pergunta: quem o abre manda o escopo à API, que tem a regra.
 */
export function DialogoEscopo({
  aberto,
  titulo,
  escopos = ESCOPOS,
  aoResponder,
}: PropsDialogoEscopo) {
  return (
    <Dialog
      open={aberto}
      onOpenChange={(abrir) => {
        if (!abrir) {
          aoResponder("cancelado");
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-6 rounded-3xl p-6 shadow-popover ring-0 sm:max-w-xs"
      >
        <DialogTitle className="text-[22px] leading-7 font-normal">
          {titulo}
        </DialogTitle>
        <FormularioEscopo
          escopos={escopos}
          aoConfirmar={(escopo) => {
            aoResponder(escopo);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
