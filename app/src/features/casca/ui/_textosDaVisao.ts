import type { Visao } from "@/entities/visao";

/** O nome de cada visão na tela (seletor e região da área principal). */
export const NOME_DA_VISAO: Record<Visao, string> = {
  dia: "Dia",
  semana: "Semana",
  mes: "Mês",
};

/** Nome do botão ‹ em cada visão. */
export const ROTULO_ANTERIOR: Record<Visao, string> = {
  dia: "Dia anterior",
  semana: "Semana anterior",
  mes: "Mês anterior",
};

/** Nome do botão › em cada visão. */
export const ROTULO_PROXIMO: Record<Visao, string> = {
  dia: "Próximo dia",
  semana: "Próxima semana",
  mes: "Próximo mês",
};

/** O `id` da barra lateral, alvo do `aria-controls` do ≡. */
export const ID_BARRA_LATERAL = "barra-lateral";
