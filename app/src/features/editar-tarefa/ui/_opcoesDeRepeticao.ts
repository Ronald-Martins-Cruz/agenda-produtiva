import { descreverRepeticao } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import {
  ancoraDaEscolha,
  atalhosDaData,
  repeticaoDaEscolha,
  type EscolhaRepeticao,
} from "../model";
import { NAO_SE_REPETE, PERSONALIZAR } from "./_textos";

/** Um item do seletor de repetição: o texto e o que escolhê-lo faz. */
export type OpcaoRepeticao = {
  texto: string;
  escolha: EscolhaRepeticao | "personalizar";
};

/** O texto de uma escolha na `data`: "Não se repete" ou `descreverRepeticao` a partir da âncora. */
function textoDa(escolha: EscolhaRepeticao, data: DataCivil): string {
  const regra = repeticaoDaEscolha(escolha, data);
  return regra === null
    ? NAO_SE_REPETE
    : descreverRepeticao(regra, ancoraDaEscolha(escolha, data));
}

/**
 * Os itens do seletor de repetição e o texto do que aparece selecionado:
 * "Não se repete", os atalhos da `data` (com o texto de
 * `descreverRepeticao`, o mesmo dos detalhes), as regras fixas que não são
 * atalho (a escolhida e a com que a página abriu, para o usuário poder
 * voltar a ela) e "Personalizar…". Textos repetidos aparecem uma vez.
 */
export function opcoesDeRepeticao(
  atual: EscolhaRepeticao,
  inicial: EscolhaRepeticao,
  data: DataCivil,
): { opcoes: OpcaoRepeticao[]; selecionada: string } {
  const base: OpcaoRepeticao[] = [
    { texto: NAO_SE_REPETE, escolha: { tipo: "fixa", repeticao: null, ancora: data } },
    ...atalhosDaData(data).map(({ tipo, repeticao }) => ({
      texto: descreverRepeticao(repeticao, data),
      escolha: { tipo: "atalho", atalho: tipo } as const,
    })),
  ];
  const opcoes = [atual, inicial].reduce<OpcaoRepeticao[]>((lista, escolha) => {
    const texto = textoDa(escolha, data);
    return lista.some((opcao) => opcao.texto === texto)
      ? lista
      : [...lista, { texto, escolha }];
  }, base);
  return {
    opcoes: [...opcoes, { texto: PERSONALIZAR, escolha: "personalizar" }],
    selecionada: textoDa(atual, data),
  };
}
