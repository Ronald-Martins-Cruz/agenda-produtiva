import { X } from "lucide-react";

import { TITULO_MAXIMO } from "@/shared/config/constantes";
import { Button } from "@/shared/shadcn/button";

type PropsCabecalhoEdicao = {
  titulo: string;
  podeSalvar: boolean;
  aoMudarTitulo: (titulo: string) => void;
  aoFechar: () => void;
};

/**
 * O topo da página, como o do Google: o "×" de fechar, o título grande e
 * "Salvar" (o `submit` do formulário), desabilitado enquanto não dá para
 * salvar.
 */
export function CabecalhoEdicao({
  titulo,
  podeSalvar,
  aoMudarTitulo,
  aoFechar,
}: PropsCabecalhoEdicao) {
  return (
    <div className="flex items-center gap-4">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Fechar"
        title="Fechar"
        onClick={aoFechar}
      >
        <X />
      </Button>
      <input
        aria-label="Título"
        placeholder="Adicionar título"
        maxLength={TITULO_MAXIMO}
        value={titulo}
        onChange={(evento) => {
          aoMudarTitulo(evento.target.value);
        }}
        className="min-w-0 flex-1 border-b-2 border-linha bg-transparent pb-1 text-[22px] leading-8 outline-none placeholder:text-muted-foreground focus:border-primary"
      />
      <Button
        type="submit"
        disabled={!podeSalvar}
        className="h-9 rounded-full px-6"
      >
        Salvar
      </Button>
    </div>
  );
}
