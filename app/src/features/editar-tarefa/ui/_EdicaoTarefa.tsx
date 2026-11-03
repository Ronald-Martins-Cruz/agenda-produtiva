import { useState } from "react";

import { usePreferencias } from "@/entities/preferencias";
import { DialogoEscopo, type AlvoOcorrencia } from "@/entities/tarefa";

import {
  comData,
  dadosDoFormulario,
  dataDosAtalhos,
  destinoAoFechar,
  destinoAoSalvar,
  escolhaAoConcluir,
  formularioMudou,
  repeticaoAoSalvar,
  repeticaoDoFormulario,
  tempoAoSalvar,
  type FormularioEdicao as Formulario,
} from "../model";
import { DialogoDescartar } from "./_DialogoDescartar";
import { DialogoPersonalizar } from "./_DialogoPersonalizar";
import { FormularioEdicao } from "./_FormularioEdicao";
import { useSaida } from "./_useSaida";
import { useSalvarEdicao } from "./_useSalvarEdicao";

type PropsEdicaoTarefa = {
  /** "Editar tarefa" (uma que existe) ou "Nova tarefa". */
  nome: "Editar tarefa" | "Nova tarefa";
  /** A tarefa editada, ou `null` na nova. */
  alvo: AlvoOcorrencia | null;
  /** O formulário com que a página abre (só a primeira renderização conta). */
  inicial: Formulario;
  /** O caminho da agenda de onde a página foi aberta, ou `null`. */
  voltar: string | null;
  /** A tarefa veio de um item do backlog (fase 49): sem a repetição. */
  doBacklog?: boolean;
};

/**
 * A página de edição aberta: o formulário, a pergunta do escopo ao salvar
 * uma ocorrência de série, o "Repetição personalizada" e a pergunta ao sair
 * com mudança não salva (na tarefa nova, também com o título que veio
 * digitado do popover rápido).
 */
export function EdicaoTarefa({ nome, alvo, inicial, voltar, doBacklog = false }: PropsEdicaoTarefa) {
  const [base] = useState(inicial);
  const [formulario, setFormulario] = useState(inicial);
  const [personalizando, setPersonalizando] = useState(false);
  const alterar = (campos: Partial<Formulario>): void => {
    setFormulario((atual) => ({ ...atual, ...campos }));
  };
  const protegida =
    formularioMudou(base, formulario) ||
    (alvo === null && formulario.titulo.trim() !== "");
  const { bloqueio, sair, sairSalvo } = useSaida(protegida);
  const { visaoInicial } = usePreferencias().preferencias;
  const salvamento = useSalvarEdicao({
    alvo,
    inicial: alvo === null ? null : dadosDoFormulario(base),
    aoSalvar: (data) => {
      sairSalvo(destinoAoSalvar(voltar, data, visaoInicial));
    },
  });
  const dados = dadosDoFormulario(formulario);
  const { etapa } = salvamento;

  return (
    <main aria-label={nome} className="h-svh overflow-y-auto bg-background text-foreground">
      <h1 className="sr-only">{nome}</h1>
      <FormularioEdicao
        formulario={formulario}
        escolhaInicial={base.escolha}
        podeSalvar={dados !== null && etapa.tipo === "parado"}
        falhou={salvamento.falhou}
        doBacklog={doBacklog}
        levarDuracao={alvo !== null}
        alterar={alterar}
        aoMudarData={(data) => {
          setFormulario((atual) => comData(atual, data));
        }}
        aoPersonalizar={() => {
          setPersonalizando(true);
        }}
        aoSalvar={() => {
          if (dados !== null && etapa.tipo === "parado") {
            const tempo = tempoAoSalvar(base, formulario);
            salvamento.salvar(dados, repeticaoAoSalvar(base, formulario), tempo);
          }
        }}
        aoFechar={() => {
          sair(destinoAoFechar(voltar, base.dataValida, visaoInicial));
        }}
      />
      <DialogoPersonalizar
        aberto={personalizando}
        repeticao={repeticaoDoFormulario(formulario)}
        data={dataDosAtalhos(formulario)}
        aoConcluir={(repeticao, alterou) => {
          const { escolha, dataValida } = formulario;
          alterar({ escolha: escolhaAoConcluir(escolha, repeticao, alterou, dataValida) });
          setPersonalizando(false);
        }}
        aoCancelar={() => {
          setPersonalizando(false);
        }}
      />
      <DialogoEscopo
        aberto={etapa.tipo === "escopo"}
        titulo="Editar tarefa recorrente"
        escopos={salvamento.escopos}
        aoResponder={salvamento.responderEscopo}
      />
      <DialogoDescartar
        aberto={bloqueio.state === "blocked"}
        aoContinuar={() => {
          bloqueio.reset?.();
        }}
        aoDescartar={() => {
          bloqueio.proceed?.();
        }}
      />
    </main>
  );
}
