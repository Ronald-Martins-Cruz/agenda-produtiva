# Coluna "Até agora" na tabela da Análise

> **Feita (ajuste pós-v3.2, 15/12/2026)**, fora do plano de fases, conforme
> descrito em [design.md](../../design.md#511-análise) (§5.11).

Antes, a tabela da Análise mostrava sempre três colunas de números
(**Planejado**, **Concluído** e **Cumprimento**). Em períodos ainda em aberto
(semana atual, mês atual, ano atual, períodos futuros ou personalizados que
incluem hoje), o denominador do cumprimento (`contam` — só o que já terminou)
ficava escondido no tooltip da porcentagem, o que fazia parecer que
`Concluído ÷ Planejado` não batia com `Cumprimento`.

## O que mudou

- **Regra de período em aberto (`features/analise/model/periodoEmAberto.ts`):**
  considera o período em aberto quando a data final é hoje ou futura
  (`fim >= hoje`) ou quando há tarefa do último dia atravessando a meia-noite
  ainda em andamento (`planejado !== contam`).
- **Coluna "Até agora" na tabela:** enquanto o período está em aberto, a tabela
  passa a exibir quatro colunas de números — **Planejado**, **Até agora** (os
  pontos ou a duração das tarefas do período que já terminaram, em qualquer
  estado), **Concluído** e **Cumprimento** — com tooltip explicativo no
  cabeçalho. Em períodos já encerrados, a tabela continua com três colunas
  (**Planejado**, **Concluído** e **Cumprimento**), pois planejado e ocorrido
  são iguais.
- **Layout compacto:** espaçamento e tipografia da tabela ajustados em
  `max-largo` para acomodar as quatro colunas sem rolagem horizontal em telas de
  celular (360 px e 412 px).
- **Sem mudança na API:** `GET /analise` já devolvia `contam` em pontos e em
  minutos para todas as linhas e para o Total.
