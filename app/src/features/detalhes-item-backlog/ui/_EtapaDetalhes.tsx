import { X } from "lucide-react";
import { useState } from "react";

import type { ItemBacklog } from "@/entities/backlog";
import { Button } from "@/shared/shadcn/button";
import { Separator } from "@/shared/shadcn/separator";

import {
  formularioDoItem,
  formularioMudou,
  mudancasDoItem,
  type FormularioItem,
} from "../model";
import { AcoesDoItem } from "./_AcoesDoItem";
import { AgendaDoItem } from "./_AgendaDoItem";
import { CamposDoItem } from "./_CamposDoItem";
import { TEXTOS } from "./_textos";
import type { AcoesItem } from "./_useAcoesItem";
import { useHistorico } from "./_useHistorico";

type PropsEtapaDetalhes = {
  item: ItemBacklog;
  acoes: AcoesItem;
  aoAgendar: () => void;
  aoReagendar: () => void;
  aoExcluir: () => void;
  aoVerNaAgenda: () => void;
  aoFechar: () => void;
};

/**
 * Os detalhes do item: os campos editáveis com "Salvar" (só com mudança), a
 * entrada, a agenda e o histórico, e as ações. Com mudança não salva, as
 * ações esperam o "Salvar" (um "Agendar" levaria o título de antes).
 */
export function EtapaDetalhes({
  item,
  acoes,
  aoAgendar,
  aoReagendar,
  aoExcluir,
  aoVerNaAgenda,
  aoFechar,
}: PropsEtapaDetalhes) {
  const [formulario, setFormulario] = useState(() => formularioDoItem(item));
  const historico = useHistorico(item.id);
  const mudancas = mudancasDoItem(item, formulario);
  // Difere do item (trava as ações) não é o mesmo que dá para salvar.
  const mudou = formularioMudou(item, formulario);
  const alterar = (campos: Partial<FormularioItem>): void => {
    setFormulario((atual) => ({ ...atual, ...campos }));
  };

  return (
    <div className="flex flex-col gap-4 px-6 pt-2 pb-5">
      <div className="-mr-4 flex justify-end">
        <Button type="button" variant="ghost" size="icon" aria-label={TEXTOS.fechar} title={TEXTOS.fechar} onClick={aoFechar}>
          <X />
        </Button>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (mudancas !== null && !acoes.ocupado) {
            void acoes.salvar(mudancas);
          }
        }}
      >
        <CamposDoItem formulario={formulario} alterar={alterar} />
        <Button type="submit" disabled={mudancas === null || acoes.ocupado} className="h-9 self-end rounded-full px-6">
          {TEXTOS.salvar}
        </Button>
      </form>
      <Separator />
      <AgendaDoItem item={item} historico={historico} aoVerNaAgenda={aoVerNaAgenda} />
      {acoes.erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {acoes.erro}
        </p>
      )}
      <AcoesDoItem
        item={item}
        desabilitadas={acoes.ocupado || mudou}
        aoAgendar={aoAgendar}
        aoReagendar={aoReagendar}
        aoConcluir={() => {
          void acoes.concluir();
        }}
        aoDescartar={() => {
          void acoes.descartar();
        }}
        aoRestaurar={() => {
          void acoes.restaurar();
        }}
        aoExcluir={aoExcluir}
      />
      {mudou ? (
        <p className="text-right text-xs text-muted-foreground">{TEXTOS.salveAntes}</p>
      ) : null}
    </div>
  );
}
