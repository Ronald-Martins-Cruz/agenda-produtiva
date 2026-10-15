import type { Visao } from "@/entities/visao";

export const TEXTOS = {
  titulo: "Preferências",
  abrirEm: "Abrir a agenda em",
  cancelar: "Cancelar",
  salvar: "Salvar",
  falhaAoSalvar: "Não foi possível salvar as preferências.",
} as const;

/** O nome de cada visão nas opções, como no seletor do cabeçalho. */
export const NOME_DA_VISAO: Readonly<Record<Visao, string>> = {
  dia: "Dia",
  semana: "Semana",
  mes: "Mês",
};
