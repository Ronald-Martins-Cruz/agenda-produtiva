import { atravessaMeiaNoite, type Escopo, type Rascunho } from "../model";

/** O que o campo Categoria mostra enquanto não há categoria escolhida (fase 27). */
export const ESCOLHA_A_CATEGORIA = "Escolha a categoria";

/**
 * A categoria como o campo a mostra: o caminho ("Saúde › Sono"), com
 * "(arquivada)" quando ela é a da tarefa e foi arquivada depois.
 */
export function textoDaCategoria(categoria: { caminho: string; arquivada: boolean }): string {
  return categoria.arquivada ? `${categoria.caminho} (arquivada)` : categoria.caminho;
}

/** O que vem depois do término que atravessa a meia-noite (fase 25). */
export const TEXTO_DIA_SEGUINTE = "(dia seguinte)";

/**
 * O horário de uma tarefa com hora, como os detalhes o mostram: "14:00 –
 * 16:30"; "23:00 – 07:00 (dia seguinte)" quando atravessa a meia-noite; só a
 * hora, sem término.
 */
export function textoDoHorario(hora: string, horaFim: string | null): string {
  if (horaFim === null) {
    return hora;
  }
  const intervalo = `${hora} – ${horaFim}`;
  return atravessaMeiaNoite(hora, horaFim)
    ? `${intervalo} ${TEXTO_DIA_SEGUINTE}`
    : intervalo;
}

/** O título digitado, ou "(Sem título)" enquanto ele está vazio, como no Google. */
export function tituloDoRascunho(rascunho: Rascunho): string {
  const titulo = rascunho.titulo.trim();
  return titulo === "" ? "(Sem título)" : titulo;
}

/**
 * O nome acessível do bloco fantasma (a tarefa sendo criada) nas grades:
 * "Nova tarefa: <título ou (Sem título)>[, hora]".
 */
export function nomeDoFantasma(rascunho: Rascunho): string {
  const hora = rascunho.hora === null ? "" : `, ${rascunho.hora}`;
  return `Nova tarefa: ${tituloDoRascunho(rascunho)}${hora}`;
}

/** As opções do diálogo de escopo, com os textos do Google (design §3.1). */
export const TEXTO_DO_ESCOPO: Record<Escopo, string> = {
  esta: "Esta tarefa",
  seguintes: "Esta e as seguintes",
  todas: "Todas as tarefas",
};
