import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/shared/lib/tailwind";

type PropsSecaoRecolhivel = {
  /** O título do cabeçalho, que é também o nome da seção ("Produtividade"). */
  titulo: string;
  children: ReactNode;
  /** O arranjo do conteúdo (padrão: uma coluna, com o recuo do título). */
  className?: string | undefined;
};

/**
 * Uma seção recolhível da gaveta, como "Os meus calendários" no Google: o
 * cabeçalho é um botão com o título e a seta, que recolhe e mostra o
 * conteúdo. Começa aberta, e cada seção recolhe sozinha. Recolhida, o
 * conteúdo fica `hidden`, mas montado (o que ele carrega continua em dia).
 */
export function SecaoRecolhivel({
  titulo,
  children,
  className,
}: PropsSecaoRecolhivel) {
  const [aberta, setAberta] = useState(true);
  const idTitulo = useId();
  const idConteudo = useId();

  return (
    <section aria-labelledby={idTitulo} className="px-2">
      <h2 id={idTitulo}>
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={idConteudo}
          onClick={() => {
            setAberta((atual) => !atual);
          }}
          className="flex h-10 w-full items-center justify-between rounded-lg px-2 text-left text-sm font-medium outline-none hover:bg-sobreposicao focus-visible:ring-2 focus-visible:ring-ring"
        >
          {titulo}
          {aberta ? (
            <ChevronUpIcon aria-hidden className="size-5" />
          ) : (
            <ChevronDownIcon aria-hidden className="size-5" />
          )}
        </button>
      </h2>
      <div
        id={idConteudo}
        hidden={!aberta}
        className={cn("flex flex-col gap-4 px-2 pt-1 pb-2", className)}
      >
        {children}
      </div>
    </section>
  );
}
