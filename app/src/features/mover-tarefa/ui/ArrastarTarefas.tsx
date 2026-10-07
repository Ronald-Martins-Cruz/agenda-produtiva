import { useCallback, useMemo, useState, type ReactNode } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { DialogoEscopo } from "@/entities/tarefa";

import { comMovimento } from "../model";
import { AvisoFalha } from "./_AvisoFalha";
import { FantasmaArraste } from "./_FantasmaArraste";
import { LojaFantasma } from "./_LojaFantasma";
import { TITULO_DO_ESCOPO } from "./_textos";
import { useArraste } from "./_useArraste";
import { useMover } from "./_useMover";
import type { EncaixeArraste } from "./EncaixeArraste";

type PropsArrastarTarefas = {
  /** As grades, que recebem o encaixe do arraste. */
  children: (arraste: EncaixeArraste) => ReactNode;
};

/**
 * Arrastar e soltar tarefas nas grades (design §5.8), sem abrir formulário.
 * Envolve a grade da visão e lhe dá o encaixe: o `pointerdown` das tarefas,
 * a tarefa sendo arrastada e as ocorrências com a movida já no destino. Põe
 * na tela o fantasma que segue o ponteiro, o diálogo de escopo e o aviso de
 * falha. Precisa estar dentro do `ProvedorOcorrencias` e do
 * `ProvedorAlteracoes`.
 */
export function ArrastarTarefas({ children }: PropsArrastarTarefas) {
  const [loja] = useState(() => new LojaFantasma());
  const mover = useMover();
  const { movimento } = mover;
  const { pressionar, arrastada } = useArraste(
    loja,
    mover.soltar,
    movimento !== null,
  );
  const exibir = useCallback(
    (ocorrencias: readonly Ocorrencia[]) => comMovimento(ocorrencias, movimento),
    [movimento],
  );
  const encaixe = useMemo<EncaixeArraste>(
    () => ({ aoPressionar: pressionar, arrastada, exibir }),
    [pressionar, arrastada, exibir],
  );

  return (
    <>
      {children(encaixe)}
      <FantasmaArraste loja={loja} />
      <DialogoEscopo
        aberto={mover.perguntando}
        titulo={TITULO_DO_ESCOPO}
        aoResponder={mover.responder}
      />
      {mover.erro === null ? null : (
        <AvisoFalha mensagem={mover.erro} aoFechar={mover.fecharErro} />
      )}
    </>
  );
}
