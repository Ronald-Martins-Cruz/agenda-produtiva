import type { ItemBacklog } from "@/entities/backlog";
import { Button } from "@/shared/shadcn/button";

import { TEXTOS } from "./_textos";

type PropsAcoesDoItem = {
  item: ItemBacklog;
  /** Uma ação espera a API, ou há mudança não salva: tudo fica desabilitado. */
  desabilitadas: boolean;
  aoAgendar: () => void;
  aoReagendar: () => void;
  aoConcluir: () => void;
  aoDescartar: () => void;
  aoRestaurar: () => void;
  aoExcluir: () => void;
};

const CLASSES = "h-9 rounded-full px-4";

/**
 * Os botões de baixo, pelos que valem na situação do item (a API confere de
 * novo). No quadro: "Excluir", "Descartar", "Concluir" e "Agendar"; com a
 * tarefa atrasada, também "Não fiz e agendar de novo". Com uma tarefa
 * agendada, "Agendar" e "Descartar" ficam desabilitados, e a linha de baixo
 * diz por que não se descarta. O descartado tem "Restaurar"; o concluído e o
 * descartado, "Excluir".
 */
export function AcoesDoItem({
  item,
  desabilitadas,
  aoAgendar,
  aoReagendar,
  aoConcluir,
  aoDescartar,
  aoRestaurar,
  aoExcluir,
}: PropsAcoesDoItem) {
  const noQuadro = item.situacao === "quadro";
  const agendado = item.tarefaAgendada !== null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" disabled={desabilitadas} onClick={aoExcluir} className={`${CLASSES} mr-auto text-destructive`}>
          {TEXTOS.excluir}
        </Button>
        {item.situacao === "descartado" ? (
          <Button type="button" variant="outline" disabled={desabilitadas} onClick={aoRestaurar} className={CLASSES}>
            {TEXTOS.restaurar}
          </Button>
        ) : null}
        {noQuadro ? (
          <>
            <Button type="button" variant="outline" disabled={desabilitadas || agendado} onClick={aoDescartar} className={CLASSES}>
              {TEXTOS.descartar}
            </Button>
            <Button type="button" variant="outline" disabled={desabilitadas} onClick={aoConcluir} className={CLASSES}>
              {TEXTOS.concluir}
            </Button>
            {item.situacaoAgendamento === "atrasado" ? (
              <Button type="button" disabled={desabilitadas} onClick={aoReagendar} className={CLASSES}>
                {TEXTOS.reagendar}
              </Button>
            ) : null}
            <Button type="button" variant={agendado ? "outline" : "default"} disabled={desabilitadas || agendado} onClick={aoAgendar} className={CLASSES}>
              {TEXTOS.agendar}
            </Button>
          </>
        ) : null}
      </div>
      {noQuadro && agendado ? (
        <p className="text-right text-xs text-muted-foreground">{TEXTOS.motivoDoDescarte}</p>
      ) : null}
    </div>
  );
}
