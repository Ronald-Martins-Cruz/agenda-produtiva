import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/shared/shadcn/button";

import type { LinhaDaSecao } from "../model";
import { ItemCategoria } from "./_ItemCategoria";
import { ID_ARQUIVADAS, rotuloDasArquivadas, TEXTOS } from "./_textos";
import type { EventosDaLinha } from "./_tipos";

type PropsSecaoArquivadas = EventosDaLinha & {
  linhas: readonly LinhaDaSecao[];
  /** Quantas categorias e subcategorias estão arquivadas. */
  total: number;
};

/**
 * As arquivadas, numa seção própria que começa recolhida: o botão
 * "Arquivadas (N)" mostra e esconde a lista. Quem a monta só a desenha com
 * alguma arquivada, e por isso ela volta recolhida quando reaparece.
 */
export function SecaoArquivadas({
  linhas,
  total,
  erro,
  aoEscolher,
}: PropsSecaoArquivadas) {
  const [aberta, setAberta] = useState(false);
  const Seta = aberta ? ChevronDownIcon : ChevronRightIcon;

  return (
    <section className="flex flex-col gap-1">
      <Button
        type="button"
        variant="ghost"
        className="self-start rounded-full"
        aria-expanded={aberta}
        aria-controls={ID_ARQUIVADAS}
        onClick={() => {
          setAberta((anterior) => !anterior);
        }}
      >
        <Seta data-icon="inline-start" />
        {rotuloDasArquivadas(total)}
      </Button>
      <ul id={ID_ARQUIVADAS} aria-label={TEXTOS.arquivadas} hidden={!aberta}>
        {linhas.map((linha) => (
          <ItemCategoria
            key={linha.categoria.id}
            linha={linha}
            erro={erro}
            aoEscolher={aoEscolher}
          />
        ))}
      </ul>
    </section>
  );
}
