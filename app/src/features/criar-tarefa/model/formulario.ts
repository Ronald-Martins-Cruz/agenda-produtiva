import type {
  DadosNovaTarefa,
  InicioTarefa,
  Rascunho,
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
} from "@/shared/lib/data-civil";
import { ehHora, horaDosMinutos } from "@/shared/lib/hora";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/**
 * Os campos do popover rápido de criação, como estão na tela: a data e a
 * hora são o texto dos campos (podem estar vazios ou incompletos enquanto o
 * usuário digita). Com `diaInteiro`, a hora é ignorada.
 */
export type FormularioCriacao = {
  titulo: string;
  data: string;
  hora: string;
  diaInteiro: boolean;
  peso: number;
  descricao: string;
};

/** Os pesos que o seletor oferece, de `PESO_MINIMO` a `PESO_MAXIMO`. */
export const PESOS: readonly number[] = Array.from(
  { length: PESO_MAXIMO - PESO_MINIMO + 1 },
  (_, indice) => PESO_MINIMO + indice,
);

/**
 * O próximo horário cheio de agora, como o Google (às 10:00 ou 10:40, às
 * 11:00). Depois das 23:00, à meia-noite do dia seguinte. É a hora que a
 * criação deixa no campo quando abre sem hora (a faixa "dia inteiro" e o
 * Mês), para quem desmarcar "Dia inteiro".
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
 * O formulário de quem acabou de abrir a criação em `inicio`. Sem hora (o
 * clique num dia do Mês ou na faixa), ele vem com "Dia inteiro" marcado, e o
 * campo de hora guarda `horaSugerida` para quando o usuário desmarcar.
 */
export function formularioInicial(
  inicio: InicioTarefa,
  horaSugerida: string,
): FormularioCriacao {
  return {
    titulo: "",
    data: inicio.data,
    hora: inicio.hora ?? horaSugerida,
    diaInteiro: inicio.hora === null,
    peso: PESO_PADRAO,
    descricao: "",
  };
}

/**
 * Onde a tarefa vai ficar e o título até agora (o bloco fantasma), ou
 * `null` enquanto a data, ou a hora sem "Dia inteiro", não é válida.
 */
export function rascunhoDo(formulario: FormularioCriacao): Rascunho | null {
  const { data, hora, diaInteiro, titulo } = formulario;
  if (!ehDataCivil(data)) {
    return null;
  }
  if (diaInteiro) {
    return { data, hora: null, titulo };
  }
  return ehHora(hora) ? { data, hora, titulo } : null;
}

/**
 * O corpo de `POST /tarefas`, ou `null` se ainda não dá para salvar: o
 * título vazio (ou só com espaços), a data ou a hora inválidas.
 */
export function dadosDaTarefa(
  formulario: FormularioCriacao,
): DadosNovaTarefa | null {
  const titulo = formulario.titulo.trim();
  const rascunho = rascunhoDo(formulario);
  if (titulo === "" || rascunho === null) {
    return null;
  }
  return {
    titulo,
    descricao: formulario.descricao,
    data: rascunho.data,
    hora: rascunho.hora,
    peso: formulario.peso,
  };
}
