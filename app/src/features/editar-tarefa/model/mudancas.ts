import { ESCOPOS, type Escopo, type MudancasTarefa } from "@/entities/tarefa";

import { mesmaRepeticao } from "./comparacao";
import type { DadosFormulario } from "./formulario";

/**
 * A `repeticao` vai no `PATCH` (com "Esta e as seguintes" e "Todas"; "Esta
 * tarefa" nunca a leva). Sem mudar a data, só quando a regra mudou: a igual à
 * da série não vai. Com a data mudada (fase 19, handoff 18):
 * - a regra da série (`regraDaSerie`), que a tela mostra andada, não vai,
 *   porque a API a anda sozinha a partir da ocorrência. Mandá-la recomeçaria
 *   o "após N" em "Esta e as seguintes";
 * - um atalho ou uma regra do "Personalizar…" vai sempre, mesmo com a
 *   estrutura da série ("Todos os dias úteis"): a API grava como veio, e sem
 *   ela andaria os dias da semana junto com a data;
 * - "Não se repete" vai quando a tarefa tinha repetição.
 */
function repeticaoVai(
  inicial: DadosFormulario,
  atual: DadosFormulario,
  regraDaSerie: boolean,
): boolean {
  if (atual.data === inicial.data) {
    return !mesmaRepeticao(atual.repeticao, inicial.repeticao);
  }
  if (atual.repeticao === null) {
    return inicial.repeticao !== null;
  }
  return !regraDaSerie;
}

/**
 * O corpo do `PATCH`: só os campos que mudaram de `inicial` para `atual`
 * (emenda da fase 05). `data` só quando a data mudou; a `hora`, o
 * `horaFim` e a `duracaoMinutos` os três juntos quando qualquer um mudou
 * (handoff 21: só o término, com "seguintes" ou "todas", juntaria a hora da
 * série ao término novo; handoff 53: só a duração juntaria a hora da série à
 * duração, e a API a recusa; no dia inteiro, a hora e o término nulos, com
 * a duração; com hora, a duração nula); a `categoriaId` só quando mudou
 * (fase 27: a que não vai, em "seguintes" e "todas", é a da série); e a
 * `repeticao` como diz `repeticaoVai`. Vazio quando nada mudou, e aí não há o que salvar.
 * `regraDaSerie`: a repetição mostrada é a regra da série, que a API anda
 * sozinha com a data (a escolha fixa com que a página abriu).
 */
export function mudancasEntre(
  inicial: DadosFormulario,
  atual: DadosFormulario,
  regraDaSerie: boolean,
): MudancasTarefa {
  const mudancas: MudancasTarefa = {};
  if (atual.titulo !== inicial.titulo) {
    mudancas.titulo = atual.titulo;
  }
  if (atual.descricao !== inicial.descricao) {
    mudancas.descricao = atual.descricao;
  }
  if (atual.data !== inicial.data) {
    mudancas.data = atual.data;
  }
  if (
    atual.hora !== inicial.hora ||
    atual.horaFim !== inicial.horaFim ||
    atual.duracaoMinutos !== inicial.duracaoMinutos
  ) {
    mudancas.hora = atual.hora;
    mudancas.horaFim = atual.horaFim;
    mudancas.duracaoMinutos = atual.duracaoMinutos;
  }
  if (atual.peso !== inicial.peso) {
    mudancas.peso = atual.peso;
  }
  if (atual.categoriaId !== inicial.categoriaId) {
    mudancas.categoriaId = atual.categoriaId;
  }
  if (repeticaoVai(inicial, atual, regraDaSerie)) {
    mudancas.repeticao = atual.repeticao;
  }
  return mudancas;
}

/** Nenhum campo mudou. */
export function semMudancas(mudancas: MudancasTarefa): boolean {
  return Object.keys(mudancas).length === 0;
}

/** As mudanças sem a `repeticao`: o que vai com "Esta tarefa", que não muda a regra. */
export function semARepeticao(mudancas: MudancasTarefa): MudancasTarefa {
  const { repeticao: _repeticao, ...resto } = mudancas;
  return resto;
}

const SEM_ESTA: readonly Escopo[] = ["seguintes", "todas"];

/**
 * Os escopos que salvar uma ocorrência de série oferece (design §3.1,
 * decisão do subcoordenador na revisão da fase 13): os três, ou só "Esta e
 * as seguintes" e "Todas as tarefas" quando o **usuário** mudou a repetição
 * (`repeticaoMudou`). Mudar a data, a hora ou o título oferece os três; o
 * atalho que só acompanhou a data não conta como mudança da repetição.
 */
export function escoposPara(usuarioMudouARepeticao: boolean): readonly Escopo[] {
  return usuarioMudouARepeticao ? SEM_ESTA : ESCOPOS;
}
