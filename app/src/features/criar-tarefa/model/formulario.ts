import {
  duracaoDoQuando,
  quandoValido,
  repeticaoDaEscolha,
  semRepeticao,
  terminoPadrao,
  type DadosNovaTarefa,
  type EscolhaRepeticao,
  type InicioTarefa,
  type Rascunho,
  type Repeticao,
} from "@/entities/tarefa";
import { PESO_PADRAO } from "@/shared/config/constantes";
import {
  ehDataCivil,
  somarDias,
  type Agora,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { DURACAO_VAZIA, type DuracaoDigitada } from "@/shared/lib/duracao";
import { ehHora, horaDosMinutos } from "@/shared/lib/hora";
import { lerPeso, pesoDigitado } from "@/shared/lib/peso";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/**
 * Os campos do popover rápido de criação, como estão na tela: a data, a hora
 * (o "Início") e o término (`horaFim`) são o texto dos campos (podem estar
 * vazios ou incompletos enquanto o usuário digita). Com `diaInteiro`, a hora
 * e o término são ignorados, e vale a `duracao` (fase 56), que começa vazia;
 * sem ele, ela é ignorada. A repetição sai da `escolha` do seletor e da
 * última `dataValida`. A categoria começa vazia (`null`): não há padrão, e
 * sem ela não se salva (fase 27). O peso é texto (decimal positivo, sem
 * limite superior).
 */
export type FormularioCriacao = {
  titulo: string;
  data: string;
  hora: string;
  horaFim: string;
  diaInteiro: boolean;
  duracao: DuracaoDigitada;
  escolha: EscolhaRepeticao;
  dataValida: DataCivil;
  categoriaId: number | null;
  peso: string;
  descricao: string;
};

/**
 * O próximo horário cheio de agora, como o Google (às 10:00 ou 10:40, às
 * 11:00). Depois das 23:00, à meia-noite do dia seguinte. É a hora que a
 * criação deixa no campo quando abre sem hora (a faixa "dia inteiro"), para
 * quem desmarcar "Dia inteiro".
 */
export function proximaHoraCheia(agora: Agora): InicioTarefa {
  const proxima =
    (Math.floor(agora.minutos / MINUTOS_NA_HORA) + 1) * MINUTOS_NA_HORA;
  if (proxima >= MINUTOS_NO_DIA) {
    return { data: somarDias(agora.data, 1), hora: horaDosMinutos(0) };
  }
  return { data: agora.data, hora: horaDosMinutos(proxima) };
}

/**
 * O formulário de quem acabou de abrir a criação em `inicio`, com o término
 * 1 h depois (`terminoPadrao`; 15:30 → 16:30) e sem repetição. Sem hora (o
 * clique na faixa "dia inteiro"), ele vem com "Dia inteiro" marcado, e os
 * campos guardam `horaSugerida` e o término dela para quando o usuário
 * desmarcar.
 */
export function formularioInicial(
  inicio: InicioTarefa,
  horaSugerida: string,
): FormularioCriacao {
  const hora = inicio.hora ?? horaSugerida;
  return {
    titulo: "",
    data: inicio.data,
    hora,
    horaFim: terminoPadrao(hora),
    diaInteiro: inicio.hora === null,
    duracao: DURACAO_VAZIA,
    escolha: semRepeticao(inicio.data),
    dataValida: inicio.data,
    categoriaId: null,
    peso: pesoDigitado(PESO_PADRAO),
    descricao: "",
  };
}

/** O trecho de mudança ao editar a data: atualiza `dataValida` se a data for válida. */
export function mudancaDeData(data: string): Partial<FormularioCriacao> {
  return ehDataCivil(data) ? { data, dataValida: data } : { data };
}

/** A repetição escolhida no formulário, na última data válida. */
export function repeticaoDoFormulario(formulario: FormularioCriacao): Repeticao | null {
  return repeticaoDaEscolha(formulario.escolha, formulario.dataValida);
}

/**
 * Onde a tarefa vai ficar, até quando e o título até agora (o bloco
 * fantasma), ou `null` enquanto a data, ou a hora sem "Dia inteiro", não é
 * válida. O término incompleto fica `null` (o fantasma usa o padrão).
 */
export function rascunhoDo(formulario: FormularioCriacao): Rascunho | null {
  const { data, hora, horaFim, diaInteiro, titulo } = formulario;
  if (!ehDataCivil(data)) {
    return null;
  }
  if (diaInteiro) {
    return { data, hora: null, horaFim: null, titulo };
  }
  if (!ehHora(hora)) {
    return null;
  }
  return { data, hora, horaFim: ehHora(horaFim) ? horaFim : null, titulo };
}

/**
 * O corpo de `POST /tarefas`, com o término sempre que há hora, a duração da
 * de dia inteiro (`null` sem ela) e a repetição escolhida, ou `null` se
 * ainda não dá para salvar: o título vazio (ou só com espaços), peso
 * inválido, sem categoria, a data inválida, com "Dia inteiro" a duração fora
 * de 1 min a 23 h 59, ou, sem ele, o início e o término incompletos ou iguais.
 */
export function dadosDaTarefa(
  formulario: FormularioCriacao,
): DadosNovaTarefa | null {
  const titulo = formulario.titulo.trim();
  const peso = lerPeso(formulario.peso);
  const rascunho = rascunhoDo(formulario);
  const { categoriaId } = formulario;
  if (titulo === "" || peso === null || categoriaId === null || rascunho === null) {
    return null;
  }
  if (!quandoValido(formulario)) {
    return null;
  }
  return {
    titulo,
    descricao: formulario.descricao,
    data: rascunho.data,
    hora: rascunho.hora,
    horaFim: rascunho.horaFim,
    duracaoMinutos: duracaoDoQuando(formulario),
    peso,
    categoriaId,
    repeticao: repeticaoDoFormulario(formulario),
  };
}
