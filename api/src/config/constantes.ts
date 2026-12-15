/**
 * Constantes de comportamento (design 9). Numero de comportamento mora aqui,
 * com nome, e nao solto na logica. A API e a autoridade: o app repete os
 * valores em `app/src/shared/config/constantes.ts`.
 */

/** Design 2: peso positivo, decimal ate estas casas, sem limite superior. */
export const PESO_CASAS_DECIMAIS = 3;
/** Design 2: peso inicial de uma tarefa nova. */
export const PESO_PADRAO = 5;

/** Design 2: tamanho maximo do titulo. */
export const TITULO_MAXIMO = 200;
/** Design 2: tamanho maximo da descricao. */
export const DESCRICAO_MAXIMA = 8000;

/**
 * Design 2: o termino de uma tarefa com hora que nao o informa (criar, ou
 * mover para a grade a de dia inteiro sem duracao) e a hora mais 1 h. A de
 * dia inteiro com duracao (fase 53) volta a grade com a hora mais ela.
 */
export const DURACAO_PADRAO_MINUTOS = 60;
/**
 * Design 2: a maior duracao da de dia inteiro (fase 53), 23 h 59, um minuto a
 * menos que o dia (o maior termino possivel de uma tarefa com hora). Ela vai
 * de 1 a esta.
 */
export const DURACAO_MAXIMA_MINUTOS = 1439;

/** Design 3, Personalizar: "a cada N" vai de 1 a 99. */
export const INTERVALO_REPETICAO_MAXIMO = 99;
/** Design 3, termino "apos N ocorrencias". */
export const OCORRENCIAS_MAXIMAS = 999;

/** Design 9: ~10 anos; limite de consultas e do periodo personalizado. A fase 01 mede o custo. */
export const PERIODO_MAXIMO_DIAS = 3660;

/** Design 4.2: a semana comeca no domingo (0 = domingo, como em `diaDaSemana`). */
export const PRIMEIRO_DIA_SEMANA = 0;

/**
 * Design 4.4: as barras da Analise fatiam o periodo por dia ate este tamanho,
 * em dias contando as pontas (a Semana cai aqui).
 */
export const FATIA_DIARIA_MAXIMA_DIAS = 14;
/**
 * Design 4.4: acima da fatia diaria e ate este tamanho, por semana de domingo
 * a sabado (o Mes cai aqui); acima, por mes (o Ano).
 */
export const FATIA_SEMANAL_MAXIMA_DIAS = 92;

/** Design 5.8: passo do arraste de horario, em minutos. */
export const PASSO_ARRASTE_MINUTOS = 15;
/** Design 5.9: quanto tempo o aviso de desfazer fica na tela. */
export const DURACAO_AVISO_DESFAZER_MS = 8000;
/** Design 5.9: alteracoes guardadas por usuario no diario (poda). */
export const ALTERACOES_GUARDADAS = 50;

/** Escopo v2 1: o nome da categoria vai de 1 a 40 caracteres, sem os espacos das pontas. */
export const NOME_CATEGORIA_MAXIMO = 40;
/**
 * Escopo v2 1: a paleta fixa das categorias, guardada por nome. O app
 * transforma cada nome em um token por tema. A migracao 005 repete a lista no
 * check da tabela `categoria`.
 */
export const PALETA_CATEGORIAS = [
  "vermelho",
  "laranja",
  "amarelo",
  "verde",
  "turquesa",
  "azul",
  "anil",
  "roxo",
  "rosa",
  "cinza",
] as const;

/** Escopo v3.2 3.1: o maior valor de uma meta de vezes. */
export const META_VEZES_MAXIMA = 999;
/** Escopo v3.2 3.1: o maior valor de uma meta de horas, em horas (gravado em minutos). */
export const META_HORAS_MAXIMAS = 999;

/**
 * Escopo v2.1 3: a visao em que a raiz `/` abre a agenda, enquanto o usuario
 * nao escolhe outra nas Preferencias (sem linha em `preferencia`).
 */
export const VISAO_INICIAL_PADRAO = "semana";
