import type { Repeticao } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Dialog, DialogContent, DialogTitle } from "@/shared/shadcn/dialog";

import { FormularioPersonalizar } from "./_FormularioPersonalizar";

type PropsDialogoPersonalizar = {
  aberto: boolean;
  /** A repetição atual, com que o diálogo abre. */
  repeticao: Repeticao | null;
  /** A data do formulário: dela vêm o dia da semana e o ordinal no mês. */
  data: DataCivil;
  /** A regra e se o usuário mexeu em algum campo do diálogo. */
  aoConcluir: (repeticao: Repeticao, alterou: boolean) => void;
  aoCancelar: () => void;
};

/**
 * O diálogo "Repetição personalizada" (modal), no molde do Google. O
 * conteúdo monta a cada abertura, com a repetição atual. "Concluir" devolve
 * a regra (e se algum campo mudou); "Cancelar", Esc e clique fora não mudam
 * nada.
 */
export function DialogoPersonalizar({
  aberto,
  repeticao,
  data,
  aoConcluir,
  aoCancelar,
}: PropsDialogoPersonalizar) {
  return (
    <Dialog
      open={aberto}
      onOpenChange={(abrir) => {
        if (!abrir) {
          aoCancelar();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-6 rounded-3xl p-6 shadow-popover ring-0 sm:max-w-md"
      >
        <DialogTitle className="text-[22px] leading-7 font-normal">
          Repetição personalizada
        </DialogTitle>
        <FormularioPersonalizar
          repeticao={repeticao}
          data={data}
          aoConcluir={aoConcluir}
        />
      </DialogContent>
    </Dialog>
  );
}
