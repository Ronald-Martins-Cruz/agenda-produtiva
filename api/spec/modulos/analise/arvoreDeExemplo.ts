import { Categoria, type CorCategoria } from "../../../src/modulos/categoria/Categoria.js";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import { type OcorrenciaDaAnalise } from "../../../src/modulos/analise/Analise.js";

/**
 * A arvore dos testes puros da Analise: a lista inicial com os ids da massa
 * do usuario 1 (`007-categorias.sql`). `arvore({ ... })` muda o pai ou
 * arquiva, como as acoes da tela Categorias.
 */
const LISTA_INICIAL: [number, string, CorCategoria | null, number | null][] = [
  [1, "Saúde", "verde", null],
  [2, "Sono", null, 1],
  [3, "Tratamento da dor", null, 1],
  [4, "Atividade física", null, 1],
  [5, "Alimentação", null, 1],
  [6, "FAR", "rosa", null],
  [7, "Aparência", null, 6],
  [8, "Habilidades sociais", null, 6],
  [9, "Carreira", "azul", null],
  [10, "Faculdade", null, 9],
  [11, "Concursos", null, 9],
  [12, "Trabalho", null, 9],
];

export const SAUDE = 1;
export const SONO = 2;
export const ALIMENTACAO = 5;
export const FAR = 6;
export const APARENCIA = 7;
export const CARREIRA = 9;
export const FACULDADE = 10;
export const CONCURSOS = 11;
export const TRABALHO = 12;

const ARQUIVADA_EM = new Date("2026-10-01T12:00:00.000Z");

export function arvore(
  mudancas: { paiDe?: Record<number, number>; arquivadas?: number[] } = {},
): Categoria[] {
  return LISTA_INICIAL.map(
    ([id, nome, cor, paiId]) =>
      new Categoria({
        id,
        usuarioId: 1,
        nome,
        cor,
        paiId: mudancas.paiDe?.[id] ?? paiId,
        arquivadaEm: mudancas.arquivadas?.includes(id) ? ARQUIVADA_EM : null,
      }),
  );
}

export const d = (texto: string): DataCivil => dataCivil(texto);

/**
 * Uma ocorrencia de dia inteiro, com `horario` "HH:mm-HH:mm", ou de dia
 * inteiro com a duracao em minutos (fase 53), quando `horario` e um numero.
 * `realizado` e o tempo realizado da concluida (fase 55); nulo = o planejado.
 */
export function o(
  data: string,
  categoriaId: number,
  peso: number,
  concluida: boolean,
  horario?: string | number,
  realizado: number | null = null,
): OcorrenciaDaAnalise {
  const duracaoMinutos = typeof horario === "number" ? horario : null;
  const [hora = null, horaFim = null] =
    typeof horario === "string" ? horario.split("-") : [];
  return {
    data: d(data),
    categoriaId,
    peso,
    concluida,
    naoFeita: false,
    hora,
    horaFim,
    duracaoMinutos,
    minutosRealizados: realizado,
  };
}
