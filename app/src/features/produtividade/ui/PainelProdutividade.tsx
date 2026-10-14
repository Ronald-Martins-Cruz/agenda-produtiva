import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useId, useState } from "react";

import { PeriodoExibido } from "./_PeriodoExibido";

/**
 * O painel "Produtividade" da gaveta da Agenda, no lugar que no Google é de
 * "Os meus calendários": título de seção recolhível e o período exibido
 * (percentual, barra, "18 de 23 pontos"). A calculadora de período que
 * ficava aqui virou o Personalizado da Análise (fase 30).
 */
export function PainelProdutividade() {
  const [aberto, setAberto] = useState(true);
  const idTitulo = useId();
  const idConteudo = useId();

  return (
    <section aria-labelledby={idTitulo} className="px-2">
      <h2 id={idTitulo}>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={idConteudo}
          onClick={() => {
            setAberto((atual) => !atual);
          }}
          className="flex h-10 w-full items-center justify-between rounded-lg px-2 text-left text-sm font-medium outline-none hover:bg-sobreposicao focus-visible:ring-2 focus-visible:ring-ring"
        >
          Produtividade
          {aberto ? (
            <ChevronUpIcon aria-hidden className="size-5" />
          ) : (
            <ChevronDownIcon aria-hidden className="size-5" />
          )}
        </button>
      </h2>
      <div
        id={idConteudo}
        hidden={!aberto}
        className="flex flex-col gap-4 px-2 pt-1 pb-2"
      >
        <PeriodoExibido />
      </div>
    </section>
  );
}
