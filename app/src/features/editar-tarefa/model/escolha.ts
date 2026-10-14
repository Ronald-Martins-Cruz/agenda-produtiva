import type { Repeticao } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import { atalhoDa, regraDoAtalhoNaData, type TipoAtalho } from "./atalhos";
import { ancoraEquivalente, mesmaRepeticao } from "./comparacao";
import { regraAndada } from "./regraAndada";

/**
 * O que está escolhido no seletor de repetição, de que a repetição mostrada
 * sai junto com a data atual do formulário (e não do caminho que a data fez):
 * - `atalho`: um atalho, que acompanha a data ("cada terça" numa terça vira
 *   "cada quinta" numa quinta);
 * - `regra`: uma regra do "Personalizar…" que não é atalho. Como toda escolha
 *   do usuário, ela parte da data atual: o que a regra não carrega (o dia do
 *   mês, o dia da semana da mensal, o dia e o mês da anual) e o texto saem
 *   dela, que é também o que a API faz com a data de início ("Mensal no dia
 *   6" levada a 08/10 é "Mensal no dia 8");
 * - `fixa`: "Não se repete", ou a regra com que a página abriu quando ela não
 *   é atalho na data mostrada (uma regra própria da série, ou a da série numa
 *   ocorrência movida para um dia em que ela significaria outra coisa). Na
 *   data com que a página abriu (`aberta`), ela é a da série, e o texto sai
 *   da `ancora` (a data original da ocorrência, de que a série parte). Em
 *   outra data, ela anda como a API a anda sem `repeticao` no `PATCH`: d dias,
 *   da `ancora` até a data (fase 19, `regraAndada`). O que "Esta e as
 *   seguintes" e "Todas as tarefas" gravam é o que ela mostra.
 */
export type EscolhaRepeticao =
  | { tipo: "atalho"; atalho: TipoAtalho }
  | { tipo: "regra"; repeticao: Repeticao }
  | {
      tipo: "fixa";
      repeticao: Repeticao | null;
      ancora: DataCivil;
      aberta: DataCivil;
    };

/** "Não se repete". */
export function semRepeticao(data: DataCivil): EscolhaRepeticao {
  return { tipo: "fixa", repeticao: null, ancora: data, aberta: data };
}

/**
 * A escolha com que a página abre: a `repeticao` da tarefa, que parte de
 * `original` (a data original da ocorrência, ou o início), mostrada em
 * `mostrada` (a data no formulário, que numa ocorrência movida com "esta" é
 * outra). Ela só é um atalho se for o mesmo atalho, com o mesmo significado,
 * nas duas datas; senão fica fixa: a da série na data mostrada, andando
 * com a data a partir de `original` quando ela muda.
 */
export function escolhaInicial(
  repeticao: Repeticao | null,
  original: DataCivil,
  mostrada: DataCivil,
): EscolhaRepeticao {
  if (repeticao === null) {
    return semRepeticao(mostrada);
  }
  const naOriginal = atalhoDa(repeticao, original);
  const mesmoAtalho =
    naOriginal !== null &&
    naOriginal.tipo === atalhoDa(repeticao, mostrada)?.tipo &&
    ancoraEquivalente(repeticao, original, mostrada);
  return mesmoAtalho
    ? { tipo: "atalho", atalho: naOriginal.tipo }
    : { tipo: "fixa", repeticao, ancora: original, aberta: mostrada };
}

/** A escolha de uma regra feita na `data` (o "Personalizar…"): atalho, se ela for um. */
export function escolhaDe(repeticao: Repeticao, data: DataCivil): EscolhaRepeticao {
  const atalho = atalhoDa(repeticao, data);
  return atalho === null
    ? { tipo: "regra", repeticao }
    : { tipo: "atalho", atalho: atalho.tipo };
}

/**
 * A escolha depois de "Concluir" no "Personalizar…" com a `repeticao` que
 * ele devolveu: concluir sem mudar nada (sem tocar nos campos, ou com a
 * mesma estrutura da repetição mostrada) mantém a escolha (a regra da série
 * numa ocorrência movida continua a da série). Sem repetição mostrada, a
 * regra do diálogo vale sempre.
 */
export function escolhaAoConcluir(
  atual: EscolhaRepeticao,
  repeticao: Repeticao,
  alterou: boolean,
  data: DataCivil,
): EscolhaRepeticao {
  const mostrada = repeticaoDaEscolha(atual, data);
  const semMudar =
    mostrada !== null && (!alterou || mesmaRepeticao(repeticao, mostrada));
  return semMudar ? atual : escolhaDe(repeticao, data);
}

/**
 * A repetição mostrada com a `escolha` na `data` do formulário. A fixa sai
 * só da data, e não do caminho que ela fez: voltar à data com que a página
 * abriu devolve a regra da série.
 */
export function repeticaoDaEscolha(
  escolha: EscolhaRepeticao,
  data: DataCivil,
): Repeticao | null {
  switch (escolha.tipo) {
    case "atalho":
      return regraDoAtalhoNaData(escolha.atalho, data);
    case "regra":
      return escolha.repeticao;
    case "fixa":
      return escolha.repeticao === null || escolha.aberta === data
        ? escolha.repeticao
        : regraAndada(escolha.repeticao, escolha.ancora, data);
  }
}

/**
 * A data de que a repetição mostrada parte: a âncora numa fixa, na data com
 * que a página abriu; senão, a do formulário (a regra andou até ela).
 */
export function ancoraDaEscolha(escolha: EscolhaRepeticao, data: DataCivil): DataCivil {
  return escolha.tipo === "fixa" && escolha.aberta === data ? escolha.ancora : data;
}

/**
 * As duas escolhas mostram, na `data`, a mesma regra com o mesmo significado.
 * É o que diz se o usuário mudou a repetição: escolher outro atalho e voltar
 * ao original não é mudança, nem o atalho que acompanhou a data.
 */
export function mesmaEscolhaNaData(
  a: EscolhaRepeticao,
  b: EscolhaRepeticao,
  data: DataCivil,
): boolean {
  const regraA = repeticaoDaEscolha(a, data);
  const regraB = repeticaoDaEscolha(b, data);
  return (
    mesmaRepeticao(regraA, regraB) &&
    (regraA === null ||
      ancoraEquivalente(regraA, ancoraDaEscolha(a, data), ancoraDaEscolha(b, data)))
  );
}
