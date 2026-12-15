import { useRef, useState } from "react";

import { DialogoPersonalizar, escolhaAoConcluir } from "@/entities/tarefa";
import { PopoverOuFolha } from "@/shared/ui/PopoverOuFolha";

import { repeticaoDoFormulario } from "../model";
import type { ControleCriacao } from "./ControleCriacao";
import { FormularioCriacao } from "./_FormularioCriacao";

type PropsPopoverCriacao = { criacao: ControleCriacao };

/**
 * O popover rápido de criação (design §5.5), ancorado onde foi aberto; no
 * compacto, a folha pela base (`PopoverOuFolha`). Esc, clique fora e Fechar
 * descartam. "Personalizar…" abre o diálogo de repetição por cima sem fechar
 * o popover. Precisa estar dentro do `ProvedorOcorrencias` (salvar recarrega
 * a grade e a produtividade) e do `ProvedorAlteracoes` (guarda o
 * `alteracaoId`).
 */
export function PopoverCriacao({ criacao }: PropsPopoverCriacao) {
  const { formulario, ancora, abertura, alterar, fecharAbertura } = criacao;
  const titulo = useRef<HTMLInputElement>(null);
  const [personalizando, setPersonalizando] = useState(false);

  if (formulario === null || ancora === null) {
    return null;
  }
  // Tudo o que este popover fecha é ele mesmo: um salvar que termina depois
  // de o usuário abrir outra criação não a fecha.
  const fechar = (): void => {
    setPersonalizando(false);
    fecharAbertura(abertura);
  };
  return (
    <>
      <PopoverOuFolha
        key={abertura}
        aberto
        travaFechamento={personalizando}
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
          aoPersonalizar={() => {
            setPersonalizando(true);
          }}
          fechar={fechar}
          refTitulo={titulo}
        />
      </PopoverOuFolha>
      <DialogoPersonalizar
        aberto={personalizando}
        repeticao={repeticaoDoFormulario(formulario)}
        data={formulario.dataValida}
        aoConcluir={(repeticao, alterou) => {
          const { escolha, dataValida } = formulario;
          alterar({
            escolha: escolhaAoConcluir(escolha, repeticao, alterou, dataValida),
          });
          setPersonalizando(false);
        }}
        aoCancelar={() => {
          setPersonalizando(false);
        }}
      />
    </>
  );
}
