import type { Ref } from "react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/shared/shadcn/sheet";

import type { DestinosDaGaveta, Tela } from "../model";
import { BotaoMenu } from "./_BotaoMenu";
import { Gaveta } from "./_Gaveta";
import { MarcaDaAgenda } from "./_MarcaDaAgenda";

type PropsGavetaCompacta = {
  aberta: boolean;
  /** O `Sheet` pede para abrir ou fechar (Esc, o toque no fundo, o ≡ dela). */
  aoMudar: (aberta: boolean) => void;
  telaAtual: Tela;
  destinos: DestinosDaGaveta;
  refEspaco: Ref<HTMLDivElement>;
};

/**
 * A gaveta no compacto (escopo v3 §2): uma folha pela esquerda, sobre o
 * conteúdo, com o fundo escurecido (`dialog` "Agenda"). No topo, o ≡ e a
 * marca, no mesmo lugar dos do cabeçalho largo: o ≡ dela a fecha, como o do
 * cabeçalho a abriu. Tocar num link, no fundo ou Esc também a fecham. Dentro,
 * a mesma `Gaveta` do largo (o `navigation` com o mesmo `id` e o mesmo nome).
 * Fechada, a folha sai do DOM, e o que a tela põe nela (`NaGaveta`) só monta
 * quando ela abre.
 */
export function GavetaCompacta({
  aberta,
  aoMudar,
  telaAtual,
  destinos,
  refEspaco,
}: PropsGavetaCompacta) {
  return (
    <Sheet open={aberta} onOpenChange={aoMudar}>
      <SheetContent
        side="left"
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-0 bg-superficie data-[side=left]:w-auto"
      >
        <div className="flex h-14 shrink-0 items-center gap-1 px-1">
          <SheetClose asChild>
            <BotaoMenu gavetaAberta />
          </SheetClose>
          <SheetTitle className="font-normal">
            <MarcaDaAgenda />
          </SheetTitle>
        </div>
        <Gaveta
          aberta
          telaAtual={telaAtual}
          destinos={destinos}
          refEspaco={refEspaco}
          aoNavegar={() => {
            aoMudar(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
