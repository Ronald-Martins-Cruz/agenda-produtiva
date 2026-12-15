import type { Ocorrencia } from "@/entities/ocorrencia";
import {
  duracaoDoQuando,
  escolhaDe,
  escolhaInicial,
  mesmaEscolhaNaData,
  quandoValido,
  repeticaoDaEscolha,
  semRepeticao,
  terminoPadrao,
  type EscolhaRepeticao,
  type InicioTarefa,
  type Repeticao,
  type Tarefa,
} from "@/entities/tarefa";
import { PESO_PADRAO } from "@/shared/config/constantes";
import {
  ehDataCivil,
  somarDias,
  type Agora,
  type DataCivil,
} from "@/shared/lib/data-civil";
import {
  DURACAO_VAZIA,
  duracaoDigitada,
  duracaoValida,
  duracaoVazia,
  mesmaDuracao,
  minutosDaDuracao,
  type DuracaoDigitada,
} from "@/shared/lib/duracao";
import { horaDosMinutos } from "@/shared/lib/hora";
import { lerPeso, mesmoPeso, pesoDigitado } from "@/shared/lib/peso";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/**
 * Os campos da página de edição, como estão na tela: a data, a hora (o
 * "Início") e o término (`horaFim`) são o texto dos campos (podem estar
 * vazios ou incompletos enquanto o usuário digita); com `diaInteiro`, a hora
 * e o término são ignorados, e vale a `duracao` (fase 56), o texto das duas
 * caixas da Duração; sem ele, ela é ignorada. A categoria (fase 27) é a da
 * tarefa (a da ocorrência, numa série), ou `null` na tarefa nova até o
 * usuário escolher. `feitoEm` é o texto do campo do tempo realizado (fase
 * 58), na tarefa que abriu concluída com duração (aberto com o tempo feito);
 * nas outras, `null`, sem o campo.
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
  peso: string;
  descricao: string;
  feitoEm: DuracaoDigitada | null;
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
> & {
  repeticao?: Repeticao | null;
};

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
 * término, a duração, a categoria e o tempo feito; sem ela, os da série na
 * `dataOriginal` (sem tempo feito, que é de cada ocorrência). `horaSugerida` e o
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
  const feitos = (ocorrencia ?? tarefa).minutosFeitos;
  return {
    titulo: fonte.titulo,
    data: fonte.data,
    hora,
    horaFim: fonte.horaFim ?? terminoPadrao(hora),
    diaInteiro: fonte.hora === null,
    duracao: duracaoDigitada(fonte.duracaoMinutos),
    categoriaId: fonte.categoriaId,
    peso: pesoDigitado(fonte.peso),
    descricao: fonte.descricao,
    feitoEm: feitos === null ? null : duracaoDigitada(feitos),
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
    const { repeticao = null, ...campos } = digitado;
    const escolha =
      repeticao === null ? semRepeticao(dataValida) : escolhaDe(repeticao, dataValida);
    return { ...campos, feitoEm: null, escolha, dataValida };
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
    peso: pesoDigitado(PESO_PADRAO),
    descricao: "",
    feitoEm: null,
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
 * inteiro" a duração fora de 1 min a 23 h 59, sem ele, o início e o
 * término incompletos ou iguais, ou o "Feito em" à vista e fora de 1 min a
 * 23 h 59 (fase 58). O tempo feito não vai aqui: vai por outra rota
 * (`tempoAoSalvar`).
 */
export function dadosDoFormulario(
  formulario: FormularioEdicao,
): DadosFormulario | null {
  const titulo = formulario.titulo.trim();
  const peso = lerPeso(formulario.peso);
  const { data, hora, horaFim, diaInteiro, categoriaId } = formulario;
  if (
    titulo === "" ||
    peso === null ||
    categoriaId === null ||
    !ehDataCivil(data) ||
    !quandoValido(formulario) ||
    !feitoEmValido(formulario)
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
    peso,
    categoriaId,
    repeticao: repeticaoDoFormulario(formulario),
  };
}

/**
 * O campo "Feito em" aparece (fase 58): a tarefa abriu concluída com duração
 * e continua com ela (some com "Dia inteiro" e a Duração vazia, e aí o tempo
 * não vai: a API o apaga com a duração).
 */
export function comFeitoEm(formulario: FormularioEdicao): boolean {
  return (
    formulario.feitoEm !== null &&
    !(formulario.diaInteiro && duracaoVazia(formulario.duracao))
  );
}

/** O "Feito em" pode ser salvo: sem o campo, ou com uma duração de 1 min a 23 h 59. */
export function feitoEmValido(formulario: FormularioEdicao): boolean {
  return (
    !comFeitoEm(formulario) ||
    (formulario.feitoEm !== null && duracaoValida(formulario.feitoEm, false))
  );
}

/** O tempo do "Feito em" mudou desde que a página abriu (com o campo à vista). */
function feitoEmMudou(inicial: FormularioEdicao, atual: FormularioEdicao): boolean {
  return (
    comFeitoEm(atual) &&
    inicial.feitoEm !== null &&
    atual.feitoEm !== null &&
    !mesmaDuracao(inicial.feitoEm, atual.feitoEm)
  );
}

/**
 * O tempo que salvar manda pela rota do tempo realizado (fase 58), em
 * minutos: o do "Feito em", quando ele está à vista e mudou desde que a
 * página abriu; senão, `null`, e a rota não é chamada.
 */
export function tempoAoSalvar(
  inicial: FormularioEdicao,
  atual: FormularioEdicao,
): number | null {
  return feitoEmMudou(inicial, atual) && atual.feitoEm !== null
    ? minutosDaDuracao(atual.feitoEm)
    : null;
}

/**
 * Algo na tela mudou desde que a página abriu (é o que perguntar ao sair
 * protege). Com "Dia inteiro", a hora e o término dos campos não contam, e a
 * duração conta; sem ele, ela não conta. O "Feito em" (fase 58) conta
 * quando está à vista.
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
    mesmoPeso(inicial.peso, atual.peso),
    inicial.descricao === atual.descricao,
    !feitoEmMudou(inicial, atual),
    !repeticaoMudou(inicial, atual),
  ];
  return !iguais.every(Boolean);
}
