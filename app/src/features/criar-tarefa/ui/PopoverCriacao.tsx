import { useRef } from "react";

import { PopoverOuFolha } from "@/shared/ui/PopoverOuFolha";

import type { ControleCriacao } from "./ControleCriacao";
import { FormularioCriacao } from "./_FormularioCriacao";

type PropsPopoverCriacao = { criacao: ControleCriacao };

/**
 * O popover rápido de criação (design §5.5), ancorado onde foi aberto; no
 * compacto, a folha pela base (`PopoverOuFolha`). Esc, clique fora e Fechar
 * descartam. Precisa estar dentro do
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
    <PopoverOuFolha
      key={abertura}
      aberto
      aoMudarAberto={(aberto) => {
        if (!aberto) {
          fechar();
        }
      }}
      ancora={ancora}
      rotulo="Nova tarefa"
      largura="w-104"
      aoAbrirFoco={(evento) => {
        evento.preventDefault();
        titulo.current?.focus();
      }}
    >
      <FormularioCriacao
        formulario={formulario}
        alterar={alterar}
        fechar={fechar}
        refTitulo={titulo}
      />
    </PopoverOuFolha>
  );
}
