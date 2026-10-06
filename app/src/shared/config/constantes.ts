/**
 * Constantes de comportamento (design §9). Número de comportamento mora aqui,
 * com nome, e não solto na lógica. A API é a autoridade: os valores que os
 * dois usam repetem `api/src/config/constantes.ts`.
 */

/** Design §2: peso da tarefa vai de 1 a 10. */
export const PESO_MINIMO = 1;
export const PESO_MAXIMO = 10;
/** Design §2: peso inicial de uma tarefa nova. */
export const PESO_PADRAO = 5;

/** Design §2: tamanho máximo do título. */
export const TITULO_MAXIMO = 200;
/** Design §2: tamanho máximo da descrição. */
export const DESCRICAO_MAXIMA = 8000;

/** Design §3, Personalizar: "a cada N" vai de 1 a 99. */
export const INTERVALO_REPETICAO_MAXIMO = 99;
/** Design §3, término "após N ocorrências". */
export const OCORRENCIAS_MAXIMAS = 999;

/** Design §9: ~10 anos; limite de consultas e do período personalizado. */
export const PERIODO_MAXIMO_DIAS = 3660;

/** Design §4.2: a semana começa no domingo (0 = domingo, como em `diaDaSemana`). */
export const PRIMEIRO_DIA_SEMANA = 0;

/** Design §5.8: passo do arraste de horário, em minutos. */
export const PASSO_ARRASTE_MINUTOS = 15;
/** Design §5.8: distância do ponteiro, em px, que separa clique de arraste (só no app). */
export const LIMIAR_ARRASTE_PX = 5;
/** Design §5.9: quanto tempo o aviso de desfazer fica na tela. */
export const DURACAO_AVISO_DESFAZER_MS = 8000;

/** Design §5: largura mínima de tela suportada, em px. */
export const LARGURA_MINIMA_PX = 1280;

/** Contrato 08 (só no app): a grade da visão Mês tem no mínimo 5 semanas (5 ou 6). */
export const SEMANAS_MINIMAS_MES = 5;
/** Contrato 08 (só no app): o minicalendário mostra sempre 6 semanas, sem pular de altura. */
export const SEMANAS_MINICALENDARIO = 6;
