import { useState } from "react";

import { useAlteracoes, type AcaoAlteracao } from "@/entities/alteracao";
import {
  ESCOPOS,
  tarefaService,
  type AlvoOcorrencia,
  type Escopo,
  type MudancasTarefa,
  type RespostaEscopo,
} from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import {
  escoposPara,
  mudancasEntre,
  semARepeticao,
  semMudancas,
  type DadosFormulario,
  type RepeticaoAoSalvar,
} from "../model";

/** O que salvar está fazendo: nada, esperando o escopo, ou esperando a API. */
type Etapa =
  | { tipo: "parado" }
  | {
      tipo: "escopo";
      mudancas: MudancasTarefa;
      data: DataCivil;
      /** O tempo do "Feito em" que vai junto, ou `null` (fase 58). */
      minutos: number | null;
    }
  | { tipo: "salvando" };

type ParametrosSalvar = {
  /** A tarefa que a página edita, ou `null` na tarefa nova. */
  alvo: AlvoOcorrencia | null;
  /** O que a tarefa tinha quando a página abriu (a base das mudanças). */
  inicial: DadosFormulario | null;
  /** Chamado depois que a API aceitou, ou sem nada a salvar, com a data da tarefa. */
  aoSalvar: (data: DataCivil) => void;
};

/**
 * Os pedidos de uma edição, na ordem: o tempo do "Feito em" (se mudou, sem
 * escopo) e o `PATCH` (se há o que mudar, com o escopo).
 */
function pedidosDaEdicao(
  alvo: AlvoOcorrencia,
  mudancas: MudancasTarefa,
  escopo: Escopo | null,
  minutos: number | null,
): (() => Promise<number>)[] {
  return [
    ...(minutos === null ? [] : [() => tarefaService.definirTempoRealizado(alvo, minutos)]),
    ...(semMudancas(mudancas) ? [] : [() => tarefaService.editar(alvo, mudancas, escopo)]),
  ];
}

/**
 * Salvar a página (contrato 13): a tarefa nova vai por `POST /tarefas`; a
 * avulsa, por `PATCH` direto; a ocorrência de série pergunta o escopo
 * antes (sem "Esta tarefa" quando o usuário mudou a repetição, design §3.1),
 * e cancelar volta ao formulário sem salvar. O `PATCH` leva só o que mudou;
 * com "Esta tarefa", nunca a `repeticao`. Com "seguintes" e "todas" e a data
 * mudada, vai a de um atalho ou do "Personalizar…", e não a regra da série,
 * que a API anda sozinha (`mudancasEntre`). O tempo do "Feito em" (fase 58)
 * vai pela rota do tempo realizado, antes do `PATCH`: sem escopo (na série,
 * na ocorrência), e só ele não pergunta o escopo. Antes, porque nos escopos
 * "seguintes" e "todas" o tempo anda com a conclusão, e a ocorrência pode
 * deixar de estar na série de antes. Sem mudança nenhuma, nada vai à API.
 * Toda alteração aceita guarda o `alteracaoId` (como edição: sem desfazer).
 * Se a API recusar, `falhou` e a página continua.
 */
export function useSalvarEdicao({ alvo, inicial, aoSalvar }: ParametrosSalvar): {
  etapa: Etapa;
  /** Os escopos da última pergunta (ficam enquanto o diálogo some). */
  escopos: readonly Escopo[];
  falhou: boolean;
  /**
   * `repeticao`: o que a página diz da repetição (`repeticaoAoSalvar`);
   * `minutos`: o tempo do "Feito em" que mudou (`tempoAoSalvar`), ou `null`.
   */
  salvar: (
    dados: DadosFormulario,
    repeticao: RepeticaoAoSalvar,
    minutos: number | null,
  ) => void;
  responderEscopo: (resposta: RespostaEscopo) => void;
} {
  const { registrar } = useAlteracoes();
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "parado" });
  const [escopos, setEscopos] = useState<readonly Escopo[]>(ESCOPOS);
  const [falhou, setFalhou] = useState(false);

  const enviar = async (
    pedidos: readonly (() => Promise<number>)[],
    acao: AcaoAlteracao,
    data: DataCivil,
  ): Promise<void> => {
    setEtapa({ tipo: "salvando" });
    try {
      for (const pedido of pedidos) {
        registrar(await pedido(), acao);
      }
    } catch {
      setFalhou(true);
      setEtapa({ tipo: "parado" });
      return;
    }
    aoSalvar(data);
  };

  /** Manda os pedidos, ou só sai quando não há nenhum. */
  const enviarEdicao = (pedidos: (() => Promise<number>)[], data: DataCivil): void => {
    if (pedidos.length === 0) {
      aoSalvar(data);
      return;
    }
    void enviar(pedidos, "editar", data);
  };

  const salvar = (
    dados: DadosFormulario,
    repeticao: RepeticaoAoSalvar,
    minutos: number | null,
  ): void => {
    if (alvo === null || inicial === null) {
      void enviar([() => tarefaService.criar(dados)], "criar", dados.data);
      return;
    }
    const mudancas = mudancasEntre(inicial, dados, repeticao.regraDaSerie);
    if (alvo.dataOriginal === null || semMudancas(mudancas)) {
      enviarEdicao(pedidosDaEdicao(alvo, mudancas, null, minutos), dados.data);
    } else {
      setEscopos(escoposPara(repeticao.repeticaoMudou));
      setEtapa({ tipo: "escopo", mudancas, data: dados.data, minutos });
    }
  };

  const responderEscopo = (resposta: RespostaEscopo): void => {
    if (etapa.tipo !== "escopo" || alvo === null) {
      return;
    }
    if (resposta === "cancelado") {
      setEtapa({ tipo: "parado" });
      return;
    }
    const { data, minutos } = etapa;
    const mudancas =
      resposta === "esta" ? semARepeticao(etapa.mudancas) : etapa.mudancas;
    enviarEdicao(pedidosDaEdicao(alvo, mudancas, resposta, minutos), data);
  };

  return { etapa, escopos, falhou, salvar, responderEscopo };
}
