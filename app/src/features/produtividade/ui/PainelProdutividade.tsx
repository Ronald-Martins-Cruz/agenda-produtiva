import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useId, useState } from "react";

import { Calculadora } from "./_Calculadora";
import { PeriodoExibido } from "./_PeriodoExibido";

/**
 * O painel "Produtividade" da barra lateral, no lugar que no Google é de "Os
 * meus calendários": título de seção recolhível, o período exibido (percentual,
 * barra, "18 de 23 pontos") e a calculadora de período. Recolhido, o conteúdo
 * fica oculto, mas montado (a calculadora guarda o que foi digitado).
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
        <Calculadora />
      </div>
    </section>
  );
}
