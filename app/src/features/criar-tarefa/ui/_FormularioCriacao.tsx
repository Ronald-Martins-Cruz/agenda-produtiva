import { X } from "lucide-react";
import type { Ref, SyntheticEvent } from "react";

import {
  CampoCategoria,
  SeletorRepeticao,
  semRepeticao,
} from "@/entities/tarefa";
import { TITULO_MAXIMO } from "@/shared/config/constantes";
import { Button } from "@/shared/shadcn/button";
import { CampoDescricao } from "@/shared/ui/CampoDescricao";
import { CampoPeso } from "@/shared/ui/CampoPeso";

import { dadosDaTarefa, type FormularioCriacao as Formulario } from "../model";
import { BotaoMaisOpcoes } from "./_BotaoMaisOpcoes";
import { CamposQuando } from "./_CamposQuando";
import { useSalvarTarefa } from "./_useSalvarTarefa";

type PropsFormularioCriacao = {
  formulario: Formulario;
  alterar: (campos: Partial<Formulario>) => void;
  aoPersonalizar: () => void;
  fechar: () => void;
  refTitulo: Ref<HTMLInputElement>;
};

/**
 * Os campos do popover rápido, no molde do Google: o título grande no topo,
 * a data, o início e o término (ou "Dia inteiro"), a repetição, a categoria,
 * o peso, a descrição em Markdown e "Salvar", que fica desabilitado enquanto
 * o título está vazio, falta a categoria, o peso é inválido ou o término é
 * igual ao início (`dadosDaTarefa`). Enter no título salva; o Enter que
 * escolhe na lista da categoria, não.
 */
export function FormularioCriacao({
  formulario,
  alterar,
  aoPersonalizar,
  fechar,
  refTitulo,
}: PropsFormularioCriacao) {
  const { salvando, falhou, salvar } = useSalvarTarefa(fechar);
  const dados = dadosDaTarefa(formulario);
  const aoEnviar = (evento: SyntheticEvent): void => {
    evento.preventDefault();
    if (dados !== null && !salvando) {
      void salvar(dados);
    }
  };

  return (
    <form className="flex flex-col gap-4 px-5 pt-2 pb-4" onSubmit={aoEnviar}>
      <div className="-mr-3 flex justify-end">
        <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={fechar}>
          <X />
        </Button>
      </div>
      <input
        ref={refTitulo}
        aria-label="Título"
        placeholder="Adicionar título"
        maxLength={TITULO_MAXIMO}
        value={formulario.titulo}
        onChange={(evento) => alterar({ titulo: evento.target.value })}
        className="ml-9 border-b-2 border-linha bg-transparent pb-1 text-[22px] leading-8 outline-none placeholder:text-muted-foreground focus:border-primary"
      />
      <CamposQuando formulario={formulario} alterar={alterar} />
      <SeletorRepeticao
        escolha={formulario.escolha}
        inicial={semRepeticao(formulario.dataValida)}
        data={formulario.dataValida}
        aoMudar={(escolha) => alterar({ escolha })}
        aoPersonalizar={aoPersonalizar}
      />
      <CampoCategoria
        categoriaId={formulario.categoriaId}
        aoMudar={(categoriaId) => alterar({ categoriaId })}
      />
      <CampoPeso peso={formulario.peso} aoMudar={(peso) => alterar({ peso })} />
      <CampoDescricao
        descricao={formulario.descricao}
        aoMudar={(descricao) => alterar({ descricao })}
      />
      {falhou ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível salvar a tarefa.
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <BotaoMaisOpcoes formulario={formulario} />
        <Button type="submit" disabled={dados === null || salvando} className="h-9 rounded-full px-6">
          Salvar
        </Button>
      </div>
    </form>
  );
}
