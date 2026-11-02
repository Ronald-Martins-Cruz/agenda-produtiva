import type { Ocorrencia } from "@/entities/ocorrencia";
import {
  duracaoDoQuando,
  quandoValido,
  terminoPadrao,
  type InicioTarefa,
  type Repeticao,
  type Tarefa,
} from "@/entities/tarefa";
import {
  PESO_MAXIMO,
  PESO_MINIMO,
  PESO_PADRAO,
} from "@/shared/config/constantes";
import {
  ehDataCivil,
  somarDias,
  type Agora,
  type DataCivil,
} from "@/shared/lib/data-civil";
import {
  DURACAO_VAZIA,
  duracaoDigitada,
  mesmaDuracao,
  type DuracaoDigitada,
} from "@/shared/lib/duracao";
import { horaDosMinutos } from "@/shared/lib/hora";

import {
  escolhaInicial,
  mesmaEscolhaNaData,
  repeticaoDaEscolha,
  semRepeticao,
  type EscolhaRepeticao,
} from "./escolha";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/**
 * Os campos da página de edição, como estão na tela: a data, a hora (o
 * "Início") e o término (`horaFim`) são o texto dos campos (podem estar
 * vazios ou incompletos enquanto o usuário digita); com `diaInteiro`, a hora
 * e o término são ignorados, e vale a `duracao` (fase 56), o texto das duas
 * caixas da Duração; sem ele, ela é ignorada. A categoria (fase 27) é a da
 * tarefa (a da ocorrência, numa série), ou `null` na tarefa nova até o
 * usuário escolher.
 *
 * A repetição não fica guardada: ela sai da `escolha` do seletor (ver
 * `EscolhaRepeticao`) e da data do formulário, então ir e voltar na data
 * devolve a mesma regra. `dataValida` é a última data válida do campo (a
 * própria data, quando ela é válida), em que a repetição e os atalhos são
 * calculados.
 */
export type FormularioEdicao = {
  titulo: string;
  data: string;
  hora: string;
  horaFim: string;
  diaInteiro: boolean;
  duracao: DuracaoDigitada;
  categoriaId: number | null;
  peso: number;
  descricao: string;
  escolha: EscolhaRepeticao;
  dataValida: DataCivil;
};

/** O que vem digitado do popover rápido ("Mais opções"). */
export type CamposDigitados = Pick<
  FormularioEdicao,
  | "titulo"
  | "data"
  | "hora"
  | "horaFim"
  | "diaInteiro"
  | "duracao"
  | "categoriaId"
  | "peso"
  | "descricao"
>;

/** O que a tarefa vai ter ao salvar, já validado. */
export type DadosFormulario = {
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  /** O término; `null` sem hora. */
  horaFim: string | null;
  /** A duração da de dia inteiro (fase 56); `null` sem ela e com hora. */
  duracaoMinutos: number | null;
  peso: number;
  categoriaId: number;
  repeticao: Repeticao | null;
};

/** Os pesos que o seletor oferece, de `PESO_MINIMO` a `PESO_MAXIMO`. */
export const PESOS: readonly number[] = Array.from(
  { length: PESO_MAXIMO - PESO_MINIMO + 1 },
  (_, indice) => PESO_MINIMO + indice,
);

/**
 * Onde abre uma tarefa nova sem nada digitado: no próximo horário cheio de
 * hoje, como o Google (depois das 23:00, à meia-noite do dia seguinte).
 */
export function inicioPadrao(agora: Agora): InicioTarefa {
  const proxima =
    (Math.floor(agora.minutos / MINUTOS_NA_HORA) + 1) * MINUTOS_NA_HORA;
  return proxima >= MINUTOS_NO_DIA
    ? { data: somarDias(agora.data, 1), hora: horaDosMinutos(0) }
    : { data: agora.data, hora: horaDosMinutos(proxima) };
}

/**
 * O formulário de uma tarefa que já existe. Numa série, os campos são os da
 * `ocorrencia` (que pode ter sido editada ou movida sozinha), inclusive o
 * término, a duração e a categoria; sem ela, os da série na `dataOriginal`. `horaSugerida` e o
 * término dela (`terminoPadrao`) ficam nos campos de uma tarefa de dia
 * inteiro, para quando o usuário desmarcar "Dia inteiro".
 */
export function formularioDaTarefa(
  tarefa: Tarefa,
  ocorrencia: Ocorrencia | null,
  dataOriginal: DataCivil | null,
  horaSugerida: string,
): FormularioEdicao {
  const fonte = ocorrencia ?? { ...tarefa, data: dataOriginal ?? tarefa.data };
  const hora = fonte.hora ?? horaSugerida;
  return {
    titulo: fonte.titulo,
    data: fonte.data,
    hora,
    horaFim: fonte.horaFim ?? terminoPadrao(hora),
    diaInteiro: fonte.hora === null,
    duracao: duracaoDigitada(fonte.duracaoMinutos),
    categoriaId: fonte.categoriaId,
    peso: fonte.peso,
    descricao: fonte.descricao,
    escolha: escolhaInicial(
      tarefa.repeticao,
      dataOriginal ?? tarefa.data,
      fonte.data,
    ),
    dataValida: fonte.data,
  };
}

/**
 * O formulário de uma tarefa nova: o que veio digitado do popover rápido
 * ("Mais opções", com o término, a duração e a categoria), ou vazio em
 * `inicio`, com o término 1 h depois, sem duração e sem categoria. Começa
 * sem repetição.
 */
export function formularioNovo(
  digitado: CamposDigitados | null,
  inicio: InicioTarefa,
  horaSugerida: string,
): FormularioEdicao {
  if (digitado !== null) {
    const dataValida = ehDataCivil(digitado.data) ? digitado.data : inicio.data;
    return { ...digitado, escolha: semRepeticao(dataValida), dataValida };
  }
  const hora = inicio.hora ?? horaSugerida;
  return {
    titulo: "",
    data: inicio.data,
    hora,
    horaFim: terminoPadrao(hora),
    diaInteiro: inicio.hora === null,
    duracao: DURACAO_VAZIA,
    categoriaId: null,
    peso: PESO_PADRAO,
    descricao: "",
    escolha: semRepeticao(inicio.data),
    dataValida: inicio.data,
  };
}

/** O formulário com a data digitada; uma data válida passa a ser a `dataValida`. */
export function comData(
  formulario: FormularioEdicao,
  data: string,
): FormularioEdicao {
  return ehDataCivil(data)
    ? { ...formulario, data, dataValida: data }
    : { ...formulario, data };
}

/** A data válida em que os atalhos e a repetição são calculados. */
export function dataDosAtalhos(formulario: FormularioEdicao): DataCivil {
  return formulario.dataValida;
}

/** A repetição mostrada: a da escolha, na data do formulário. */
export function repeticaoDoFormulario(
  formulario: FormularioEdicao,
): Repeticao | null {
  return repeticaoDaEscolha(formulario.escolha, formulario.dataValida);
}

/**
 * O usuário mudou a repetição: a mostrada não é a que a página mostraria
 * nesta data se ele nunca tivesse tocado no seletor (a regra inicial
 * acompanhando a data do mesmo jeito). É o que tira "Esta tarefa" dos
 * escopos (design §3.1).
 */
export function repeticaoMudou(
  inicial: FormularioEdicao,
  atual: FormularioEdicao,
): boolean {
  return !mesmaEscolhaNaData(inicial.escolha, atual.escolha, atual.dataValida);
}

/** O que salvar precisa saber da repetição, além dela. */
export type RepeticaoAoSalvar = {
  /** O usuário mudou a repetição (`repeticaoMudou`): decide os escopos. */
  repeticaoMudou: boolean;
  /**
   * A repetição mostrada é a regra da série, que a API anda sozinha quando a
   * data muda (a escolha fixa com que a página abriu, e não "Não se repete").
   * Com a data mudada, ela não vai no `PATCH` (`mudancasEntre`).
   */
  regraDaSerie: boolean;
};

/** O que salvar precisa saber da repetição, de `inicial` para `atual`. */
export function repeticaoAoSalvar(
  inicial: FormularioEdicao,
  atual: FormularioEdicao,
): RepeticaoAoSalvar {
  const { escolha } = atual;
  return {
    repeticaoMudou: repeticaoMudou(inicial, atual),
    regraDaSerie: escolha.tipo === "fixa" && escolha.repeticao !== null,
  };
}

/**
 * O que a tarefa vai ter ao salvar, ou `null` se ainda não dá: o título
 * vazio (ou só com espaços), sem categoria, a data inválida, com "Dia
 * inteiro" a duração fora de 1 min a 23 h 59, ou, sem ele, o início e o
 * término incompletos ou iguais.
 */
export function dadosDoFormulario(
  formulario: FormularioEdicao,
): DadosFormulario | null {
  const titulo = formulario.titulo.trim();
  const { data, hora, horaFim, diaInteiro, categoriaId } = formulario;
  if (
    titulo === "" ||
    categoriaId === null ||
    !ehDataCivil(data) ||
    !quandoValido(formulario)
  ) {
    return null;
  }
  return {
    titulo,
    descricao: formulario.descricao,
    data,
    hora: diaInteiro ? null : hora,
    horaFim: diaInteiro ? null : horaFim,
    duracaoMinutos: duracaoDoQuando(formulario),
    peso: formulario.peso,
    categoriaId,
    repeticao: repeticaoDoFormulario(formulario),
  };
}

/**
 * Algo na tela mudou desde que a página abriu (é o que perguntar ao sair
 * protege). Com "Dia inteiro", a hora e o término dos campos não contam, e a
 * duração conta; sem ele, ela não conta.
 */
export function formularioMudou(
  inicial: FormularioEdicao,
  atual: FormularioEdicao,
): boolean {
  const iguais = [
    inicial.titulo === atual.titulo,
    inicial.data === atual.data,
    inicial.diaInteiro === atual.diaInteiro,
    atual.diaInteiro || inicial.hora === atual.hora,
    atual.diaInteiro || inicial.horaFim === atual.horaFim,
    !atual.diaInteiro || mesmaDuracao(inicial.duracao, atual.duracao),
    inicial.categoriaId === atual.categoriaId,
    inicial.peso === atual.peso,
    inicial.descricao === atual.descricao,
    !repeticaoMudou(inicial, atual),
  ];
  return !iguais.every(Boolean);
}
