import { ESCOPOS, type Escopo, type MudancasTarefa } from "@/entities/tarefa";

import { mesmaRepeticao } from "./comparacao";
import type { DadosFormulario } from "./formulario";

/**
 * O corpo do `PATCH`: só os campos que mudaram de `inicial` para `atual`
 * (emenda da fase 05). `data` só quando a data mudou e `repeticao` só quando
 * a regra mudou; vazio quando nada mudou, e aí não há o que salvar.
 */
export function mudancasEntre(
  inicial: DadosFormulario,
  atual: DadosFormulario,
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
  if (atual.hora !== inicial.hora) {
    mudancas.hora = atual.hora;
  }
  if (atual.peso !== inicial.peso) {
    mudancas.peso = atual.peso;
  }
  if (!mesmaRepeticao(atual.repeticao, inicial.repeticao)) {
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
