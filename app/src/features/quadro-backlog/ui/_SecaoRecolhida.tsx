import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { useId, useState } from "react";

import type { ItemBacklog } from "@/entities/backlog";
import { Button } from "@/shared/shadcn/button";

import { CartaoItem } from "./_CartaoItem";
import { rotuloDaSecao } from "./_textos";

type PropsSecaoRecolhida = {
  /** "Concluídos (N)" ou "Descartados (N)". */
  rotulo: string;
  /** Quantos são (o que a API conta). */
  total: number;
  itens: readonly ItemBacklog[];
  /** O nome da lista dos cartões ("Concluídos de Saúde"). */
  nomeDaLista: string;
};

/**
 * No fim da lista, os itens que saíram do quadro, numa seção que começa
 * recolhida: o botão "Concluídos (N)" mostra e esconde os cartões,
 * esmaecidos e riscados. Sem nenhum, o botão fica desabilitado e a seção,
 * recolhida (também a que estava aberta e esvaziou).
 */
export function SecaoRecolhida({
  rotulo,
  total,
  itens,
  nomeDaLista,
}: PropsSecaoRecolhida) {
  const [aberta, setAberta] = useState(false);
  // Sem nenhum item, a seção recolhe, qualquer que fosse o estado: o botão
  // desabilitado não a fecharia mais. Ajustar o estado no render, sem efeito.
  if (total === 0 && aberta) {
    setAberta(false);
  }
  const id = useId();
  const Seta = aberta ? ChevronDownIcon : ChevronRightIcon;

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-start self-start text-muted-foreground"
        aria-expanded={aberta}
        aria-controls={id}
        disabled={total === 0}
        onClick={() => {
          setAberta((anterior) => !anterior);
        }}
      >
        <Seta data-icon="inline-start" />
        {rotuloDaSecao(rotulo, total)}
      </Button>
      <ul id={id} aria-label={nomeDaLista} hidden={!aberta} className="space-y-2">
        {itens.map((item) => (
          <CartaoItem key={item.id} item={item} fora />
        ))}
      </ul>
    </div>
  );
}
