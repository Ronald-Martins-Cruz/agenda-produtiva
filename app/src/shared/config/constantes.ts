/**
 * Constantes de comportamento (design §9). Número de comportamento mora aqui,
 * com nome, e não solto na lógica. A API é a autoridade: os valores que os
 * dois usam repetem `api/src/config/constantes.ts`.
 */

/** Design §2: peso positivo, decimal até estas casas, sem limite superior. */
export const PESO_CASAS_DECIMAIS = 3;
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
/**
 * Design §5.8 (só no app; fase 44): quanto tempo, em ms, o dedo fica parado
 * numa tarefa para o arraste começar (o toque longo).
 */
export const TOQUE_LONGO_MS = 500;
/**
 * Design §5.8 (só no app; fase 44): a que distância, em px, da borda de cima
 * ou de baixo da grade o ponteiro do arraste a faz rolar sozinha.
 */
export const BORDA_ROLAGEM_ARRASTE_PX = 48;
/** Design §5.8 (só no app; fase 44): a velocidade da rolagem automática do arraste, em px por segundo. */
export const ROLAGEM_ARRASTE_PX_POR_S = 480;
/** Design §5.9: quanto tempo o aviso de desfazer fica na tela. */
export const DURACAO_AVISO_DESFAZER_MS = 8000;

/**
 * Design §5 (só no app): de onde, em px, a janela usa o layout largo; abaixo,
 * o compacto. O `--breakpoint-largo` do `index.css` repete o valor (o
 * variante `largo:`), e o `useLayoutCompacto` o lê.
 */
export const LARGURA_LAYOUT_LARGO_PX = 1024;

/**
 * Contrato 08, renomeada na fase 23 (só no app): o seletor de data do
 * Personalizado da Análise mostra sempre 6 semanas do mês, sem pular de
 * altura, como o do Google.
 */
export const SEMANAS_SELETOR_DATA = 6;

/**
 * Design §2 e §5.8: o término de uma tarefa com hora que não o informa
 * (criar, ou mover da faixa "dia inteiro" para a grade a que não tem
 * duração), em minutos depois do início. A API o grava; o app só o desenha
 * (o fantasma da criação e o do arraste vindo da faixa sem duração).
 */
export const DURACAO_PADRAO_MINUTOS = 60;
/**
 * Design §2 e §9: a maior duração, em minutos (23 h 59), da tarefa de dia
 * inteiro (fase 56) e do tempo realizado (fase 58); de 1 até ela. Repete a
 * API (fase 53).
 */
export const DURACAO_MAXIMA_MINUTOS = 1439;
/**
 * Contrato 09, renomeada na fase 24 (só no app): o bloco da tarefa com hora
 * vai do início ao término, mas nunca é mais baixo que estes minutos, para
 * caber o título (a tarefa de 10 min ocupa 30 na grade). O lado a lado conta
 * o bloco desenhado: os que se cruzam nessa altura dividem a largura, e os da
 * mesma categoria que só se cruzam por ela viram o bloco agrupado (ajuste da
 * v2.1).
 */
export const MINUTOS_MINIMOS_BLOCO = 30;
/**
 * Contrato 09 (só no app): a faixa "dia inteiro" recolhida mostra até este
 * número de linhas por dia. Com mais tarefas, mostra uma a menos e "+N mais".
 */
export const LINHAS_FAIXA_RECOLHIDA = 3;
/** Contrato 09 (só no app): a rolagem inicial deixa a hora atual este tanto abaixo do topo. */
export const MINUTOS_ACIMA_NA_ROLAGEM = 60;
/**
 * Contrato 12 (só no app): o clique num horário vazio do Dia e da Semana abre
 * a criação no começo do trecho clicado, em trechos destes minutos, como no
 * Google (clicar às 15:40 cria às 15:30).
 */
export const MINUTOS_TRECHO_CLIQUE = 30;
/**
 * Contrato 17 (só no app): de quanto em quanto tempo a tela relê o relógio do
 * navegador. A linha da hora anda e o "hoje" muda (à meia-noite, ou quando a
 * máquina volta da suspensão num dia novo) em até este tempo. Ao voltar a
 * ficar visível, a página relê na hora, sem esperar.
 */
export const CADENCIA_RELOGIO_MS = 60_000;

/*
 * Fase 26: as categorias (escopo v2 §1). Repetem a API
 * (`api/src/config/constantes.ts`), que é a autoridade.
 */
/** Escopo v2 §1: o nome da categoria tem no máximo estes caracteres, sem os espaços das pontas. */
export const NOME_CATEGORIA_MAXIMO = 40;
/**
 * Escopo v2 §1: as cores da categoria, guardadas por nome, nesta ordem (a do
 * seletor de cor). Cada uma tem um par de tokens por tema em `index.css`.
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

/*
 * Fase 37: as preferências (escopo v2.1 §3). Repete a API
 * (`api/src/config/constantes.ts`), que é a autoridade.
 */
/**
 * Escopo v2.1 §3: a visão em que a raiz `/` abre a agenda enquanto o usuário
 * não escolhe outra nas Preferências, e também se elas não carregam.
 */
export const VISAO_INICIAL_PADRAO = "semana";

/*
 * Fase 48: o tempo de espera do cartão do backlog (design §5.13), contado
 * pelo dia civil da entrada contra o "hoje" do navegador (só no app).
 */
/**
 * Design §5.13: com estes dias de espera ou mais, o cartão conta em meses
 * ("há 1 mês"), um mês a cada tantos dias, arredondado para baixo.
 */
export const DIAS_POR_MES_DA_ESPERA = 30;
/**
 * Design §5.13: com estes dias de espera ou mais, o cartão conta em anos
 * ("há 1 ano"), um ano a cada tantos dias, arredondado para baixo.
 */
export const DIAS_POR_ANO_DA_ESPERA = 365;

/*
 * Fase 59: os valores das metas (escopo v3.2 §3.1). Repetem a API
 * (`api/src/config/constantes.ts`, fase 54), que é a autoridade; a
 * produtividade vai de 1 a 100%.
 */
/** Escopo v3.2 §3.1: a meta de vezes pede no máximo estas tarefas concluídas. */
export const META_VEZES_MAXIMA = 999;
/** Escopo v3.2 §3.1: a meta de horas pede no máximo estas horas (a API as grava em minutos). */
export const META_HORAS_MAXIMAS = 999;
