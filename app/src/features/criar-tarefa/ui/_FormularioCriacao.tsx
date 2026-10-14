import { TextAlignStart, X } from "lucide-react";
import type { Ref } from "react";

import { DESCRICAO_MAXIMA, TITULO_MAXIMO } from "@/shared/config/constantes";
import { Button } from "@/shared/shadcn/button";
import { Textarea } from "@/shared/shadcn/textarea";

import { dadosDaTarefa, type FormularioCriacao as Formulario } from "../model";
import { BotaoMaisOpcoes } from "./_BotaoMaisOpcoes";
import { CampoPeso } from "./_CampoPeso";
import { CamposQuando } from "./_CamposQuando";
import { useSalvarTarefa } from "./_useSalvarTarefa";

type PropsFormularioCriacao = {
  formulario: Formulario;
  alterar: (campos: Partial<Formulario>) => void;
  fechar: () => void;
  refTitulo: Ref<HTMLInputElement>;
};

/**
 * Os campos do popover rápido, no molde do Google: o título grande no topo,
 * a data, o início e o término (ou "Dia inteiro"), o peso, a descrição e
 * "Salvar", que fica desabilitado enquanto o título está vazio ou o término
 * é igual ao início (`dadosDaTarefa`). Enter no título salva.
 */
export function FormularioCriacao({
  formulario,
  alterar,
  fechar,
  refTitulo,
}: PropsFormularioCriacao) {
  const { salvando, falhou, salvar } = useSalvarTarefa(fechar);
  const dados = dadosDaTarefa(formulario);

  return (
    <form
      className="flex flex-col gap-4 px-5 pt-2 pb-4"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (dados !== null && !salvando) {
          void salvar(dados);
        }
      }}
    >
      <div className="-mr-3 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Fechar"
          onClick={fechar}
        >
          <X />
        </Button>
      </div>
      <input
        ref={refTitulo}
        aria-label="Título"
        placeholder="Adicionar título"
        maxLength={TITULO_MAXIMO}
        value={formulario.titulo}
        onChange={(evento) => {
          alterar({ titulo: evento.target.value });
        }}
        className="ml-9 border-b-2 border-linha bg-transparent pb-1 text-[22px] leading-8 outline-none placeholder:text-muted-foreground focus:border-primary"
      />
      <CamposQuando formulario={formulario} alterar={alterar} />
      <CampoPeso
        peso={formulario.peso}
        aoMudar={(peso) => {
          alterar({ peso });
        }}
      />
      <div className="flex items-start gap-4">
        <TextAlignStart
          aria-hidden
          className="mt-2 size-5 shrink-0 text-muted-foreground"
        />
        <Textarea
          aria-label="Descrição"
          placeholder="Adicionar descrição"
          maxLength={DESCRICAO_MAXIMA}
          value={formulario.descricao}
          onChange={(evento) => {
            alterar({ descricao: evento.target.value });
          }}
          className="max-h-40 min-h-10"
        />
      </div>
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
