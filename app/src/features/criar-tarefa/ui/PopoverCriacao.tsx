import { useRef } from "react";

import { Popover, PopoverContent } from "@/shared/shadcn/popover";
import { AncoraFixa } from "@/shared/ui/AncoraFixa";

import type { ControleCriacao } from "./ControleCriacao";
import { FormularioCriacao } from "./_FormularioCriacao";

type PropsPopoverCriacao = { criacao: ControleCriacao };

/**
 * O popover rápido de criação (design §5.5), ancorado onde foi aberto. Esc,
 * clique fora e Fechar descartam. Precisa estar dentro do
 * `ProvedorOcorrencias` (salvar recarrega a grade e a produtividade) e do
 * `ProvedorAlteracoes` (guarda o `alteracaoId`).
 */
export function PopoverCriacao({ criacao }: PropsPopoverCriacao) {
  const { formulario, ancora, abertura, alterar, fecharAbertura } = criacao;
  const titulo = useRef<HTMLInputElement>(null);

  if (formulario === null || ancora === null) {
    return null;
  }
  // Tudo o que este popover fecha é ele mesmo: um salvar que termina depois
  // de o usuário abrir outra criação não a fecha.
  const fechar = (): void => {
    fecharAbertura(abertura);
  };
  return (
    <Popover
      key={abertura}
      open
      onOpenChange={(aberto) => {
        if (!aberto) {
          fechar();
        }
      }}
    >
      <AncoraFixa retangulo={ancora} />
      <PopoverContent
        aria-label="Nova tarefa"
        side="right"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        onOpenAutoFocus={(evento) => {
          evento.preventDefault();
          titulo.current?.focus();
        }}
        className="w-104 gap-0 rounded-2xl p-0 shadow-popover ring-0"
      >
        <FormularioCriacao
          formulario={formulario}
          alterar={alterar}
          fechar={fechar}
          refTitulo={titulo}
        />
      </PopoverContent>
    </Popover>
  );
}
