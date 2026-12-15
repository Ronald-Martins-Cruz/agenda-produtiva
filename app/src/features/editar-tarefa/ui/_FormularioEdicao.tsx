import {
  CampoCategoria,
  SeletorRepeticao,
  type EscolhaRepeticao,
} from "@/entities/tarefa";
import { Separator } from "@/shared/shadcn/separator";
import { CampoDescricao } from "@/shared/ui/CampoDescricao";
import { CampoPeso } from "@/shared/ui/CampoPeso";

import { dataDosAtalhos, type FormularioEdicao } from "../model";
import { CabecalhoEdicao } from "./_CabecalhoEdicao";
import { CampoFeitoEm } from "./_CampoFeitoEm";
import { CamposQuando } from "./_CamposQuando";
import { SemRepeticao } from "./_SemRepeticao";
import { ERRO_AO_SALVAR } from "./_textos";

type PropsFormularioEdicao = {
  formulario: FormularioEdicao;
  /** A escolha de repetição com que a página abriu. */
  escolhaInicial: EscolhaRepeticao;
  podeSalvar: boolean;
  falhou: boolean;
  /** A tarefa veio de um item do backlog (fase 49): não se repete. */
  doBacklog: boolean;
  /** A tarefa já existe: marcar "Dia inteiro" leva a duração do horário (fase 56). */
  levarDuracao: boolean;
  alterar: (campos: Partial<FormularioEdicao>) => void;
  aoMudarData: (data: string) => void;
  aoPersonalizar: () => void;
  aoSalvar: () => void;
  aoFechar: () => void;
};

/**
 * Os campos da página, no molde da página "Mais opções" do Google: o topo
 * (fechar, título, salvar), a data e a hora ou "Dia inteiro", o "Feito em"
 * (na concluída com duração, fase 58), a repetição e,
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
  levarDuracao,
  alterar,
  aoMudarData,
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
        <CamposQuando
          formulario={formulario}
          levarDuracao={levarDuracao}
          aoMudarData={aoMudarData}
          alterar={alterar}
        />
        <CampoFeitoEm formulario={formulario} alterar={alterar} />
        {doBacklog ? (
          <SemRepeticao />
        ) : (
          <SeletorRepeticao
            escolha={formulario.escolha}
            inicial={escolhaInicial}
            data={dataDosAtalhos(formulario)}
            aoMudar={(escolha) => {
              alterar({ escolha });
            }}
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
        <CampoDescricao
          descricao={formulario.descricao}
          altura="min-h-32"
          aoMudar={(descricao) => {
            alterar({ descricao });
          }}
        />
      </div>
    </form>
  );
}
