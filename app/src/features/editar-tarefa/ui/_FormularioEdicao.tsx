import { TextAlignStart } from "lucide-react";

import { CampoCategoria } from "@/entities/tarefa";
import { DESCRICAO_MAXIMA } from "@/shared/config/constantes";
import { Separator } from "@/shared/shadcn/separator";
import { Textarea } from "@/shared/shadcn/textarea";

import {
  dataDosAtalhos,
  type EscolhaRepeticao,
  type FormularioEdicao,
} from "../model";
import { CabecalhoEdicao } from "./_CabecalhoEdicao";
import { CampoPeso } from "./_CampoPeso";
import { CamposQuando } from "./_CamposQuando";
import { SemRepeticao } from "./_SemRepeticao";
import { SeletorRepeticao } from "./_SeletorRepeticao";
import { ERRO_AO_SALVAR } from "./_textos";

type PropsFormularioEdicao = {
  formulario: FormularioEdicao;
  /** A escolha de repetição com que a página abriu. */
  escolhaInicial: EscolhaRepeticao;
  podeSalvar: boolean;
  falhou: boolean;
  /** A tarefa veio de um item do backlog (fase 49): não se repete. */
  doBacklog: boolean;
  alterar: (campos: Partial<FormularioEdicao>) => void;
  aoMudarData: (data: string) => void;
  aoMudarRepeticao: (escolha: EscolhaRepeticao) => void;
  aoPersonalizar: () => void;
  aoSalvar: () => void;
  aoFechar: () => void;
};

/**
 * Os campos da página, no molde da página "Mais opções" do Google: o topo
 * (fechar, título, salvar), a data e a hora ou "Dia inteiro", a repetição e,
 * abaixo de uma linha, a categoria, o peso e a descrição. Na tarefa do
 * backlog, o seletor de repetição dá lugar a "Tarefas do backlog não se
 * repetem.".
 */
export function FormularioEdicao({
  formulario,
  escolhaInicial,
  podeSalvar,
  falhou,
  doBacklog,
  alterar,
  aoMudarData,
  aoMudarRepeticao,
  aoPersonalizar,
  aoSalvar,
  aoFechar,
}: PropsFormularioEdicao) {
  return (
    <form
      className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-6 py-4"
      onSubmit={(evento) => {
        evento.preventDefault();
        aoSalvar();
      }}
    >
      <CabecalhoEdicao
        titulo={formulario.titulo}
        podeSalvar={podeSalvar}
        aoMudarTitulo={(titulo) => {
          alterar({ titulo });
        }}
        aoFechar={aoFechar}
      />
      {falhou ? (
        <p role="alert" className="ml-14 text-sm text-destructive">
          {ERRO_AO_SALVAR}
        </p>
      ) : null}
      <div className="ml-3 flex flex-col gap-4">
        <CamposQuando formulario={formulario} aoMudarData={aoMudarData} alterar={alterar} />
        {doBacklog ? (
          <SemRepeticao />
        ) : (
          <SeletorRepeticao
            escolha={formulario.escolha}
            inicial={escolhaInicial}
            data={dataDosAtalhos(formulario)}
            aoMudar={aoMudarRepeticao}
            aoPersonalizar={aoPersonalizar}
          />
        )}
        <Separator />
        <CampoCategoria
          categoriaId={formulario.categoriaId}
          aoMudar={(categoriaId) => {
            alterar({ categoriaId });
          }}
        />
        <CampoPeso
          peso={formulario.peso}
          aoMudar={(peso) => {
            alterar({ peso });
          }}
        />
        <div className="flex items-start gap-4">
          <TextAlignStart aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
          <Textarea
            aria-label="Descrição"
            placeholder="Adicionar descrição"
            maxLength={DESCRICAO_MAXIMA}
            value={formulario.descricao}
            onChange={(evento) => {
              alterar({ descricao: evento.target.value });
            }}
            className="min-h-32"
          />
        </div>
      </div>
    </form>
  );
}
