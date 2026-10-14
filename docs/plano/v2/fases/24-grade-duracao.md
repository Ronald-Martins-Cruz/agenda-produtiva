# Fase 24 — A grade desenha a duração

- **Depende de:** 21 (o `horaFim` e a véspera), 20 (a massa nova já leva
  `categoria_id`)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** nas visões Dia e Semana, o bloco vai do início ao término, a
  sobreposição usa a duração, e a tarefa que atravessa a meia-noite aparece
  nas duas colunas. O arraste mostra e mantém a duração. O Mês continua com
  a hora de início, no dia do início.

## Objetivo

Até aqui o bloco tinha altura fixa (`MINUTOS_BLOCO_TAREFA`, design §5.3). A
API da fase 21 já devolve o término e a ocorrência da véspera. Esta fase
desenha o que ela devolve, como o Google: o bloco do tamanho da tarefa e a
noite partida em duas colunas. O campo do término na criação e na edição é da
fase 25.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v2/escopo.md` §3; `docs/plano/v2/decisoes.md` (a altura mínima,
  a parte da manhã que não se arrasta)
- `docs/plano/v2/handoffs/21-termino-api.md`
- `docs/plano/v1/handoffs/09-visoes-dia-semana.md` (blocos, lado a lado,
  medidas), `10-visao-mes.md` e `14-arrastar.md` (fantasma e destino)
- `docs/design.md` §5.3, §5.4, §5.5 (o fantasma) e §5.8
- O código: `app/src/features/grade-horarios/**`,
  `app/src/features/mover-tarefa/**`, `app/src/features/grade-mensal/model/**`
  e `app/src/entities/ocorrencia/**`

## Você possui

`app/src/features/grade-horarios/**`, `app/src/features/mover-tarefa/**`,
`app/src/features/grade-mensal/**` (só o filtro da véspera, se faltar),
`app/src/entities/ocorrencia/**`, `app/src/shared/config/constantes.ts`,
`app/spec/e2e/**`, a massa `api/sql/teste/` (um arquivo novo para os casos de
duração), e no `docs/design.md` os §5.3, §5.4, §5.8 e §9 no que falam do
bloco.

## Tarefas

1. **O bloco do início ao término.** A altura é a duração. Abaixo de
   `MINUTOS_MINIMOS_BLOCO` (30, o `MINUTOS_BLOCO_TAREFA` renomeado), o bloco
   tem essa altura, para caber o título. O texto do bloco segue o Google:
   título e intervalo ("14:00 – 16:30") quando cabem em duas linhas; no
   bloco curto, título e início numa linha só.
2. **Lado a lado pela duração.** Dois blocos ficam lado a lado quando os
   blocos **desenhados** se cruzam (decisões da montagem); encostar continua
   não sobrepondo. 14:00–16:00 e 15:00–15:30 ficam lado a lado; 14:00–15:00 e
   15:00–16:00, não; 14:00–14:10 e 14:15–15:00 ficam, porque o primeiro é
   desenhado até 14:30.
3. **A meia-noite.** A tarefa de 23:00 a 07:00 aparece na coluna do dia do
   início, de 23:00 a 24:00, e na do dia seguinte, de 00:00 a 07:00, quando as
   duas estão na tela. A parte da manhã vem da ocorrência da véspera que a API
   devolve (handoff 21): na Semana de 11 a 17/10, a tarefa de sábado 10/10 às
   23:00 aparece na manhã do domingo 11. Clicar em qualquer parte abre os
   detalhes da tarefa. A parte da manhã não se arrasta (decisões da
   montagem); o ponteiro sobre ela é o de clique. As duas partes entram no
   lado a lado de cada coluna.
4. **O arraste.** O bloco que anda tem a altura da duração. Soltar manda só a
   data e a hora, como hoje: a API mantém a duração (handoff 21). Da faixa
   para a grade, o fantasma tem `DURACAO_PADRAO_MINUTOS`, que é o que a API
   grava. Uma tarefa de 22:00 a 01:00 arrastada para 23:00 passa a atravessar
   até 02:00, e aparece nas duas colunas depois da recarga.
5. **O fantasma da criação** vai do trecho clicado até
   `DURACAO_PADRAO_MINUTOS` depois (15:40 → 15:30 – 16:30), que é o que a API
   grava sem término. A fase 25 o faz acompanhar o término digitado.
6. **O Mês** mostra a hora de início, só no dia do início (design §5.4). A
   ocorrência da véspera, fora do intervalo pedido, não aparece em nenhuma
   célula nem na faixa; se aparecer, filtre pelo intervalo.
7. **Constantes:** `MINUTOS_MINIMOS_BLOCO` (renomeada, com o papel novo) e
   `DURACAO_PADRAO_MINUTOS` (= 60, igual à da API) no app e no design §9.
8. **Massa:** um arquivo novo com os casos desta fase (uma tarefa longa, uma
   curta de 10 min, duas sobrepostas, uma que atravessa a meia-noite dentro da
   semana e uma de sábado que atravessa para a semana seguinte), em datas e
   usuário que não mudem os números dos outros specs. Toda tarefa nova leva
   `categoria_id` (handoff 20) e `hora_fim`.
9. **E2E** (`grade-horarios.spec.ts` e `arrastar-tarefa.spec.ts`): a altura
   e a posição de cada caso da massa; o texto do bloco longo e do curto; o
   lado a lado dos três exemplos da tarefa 2; as duas partes da meia-noite na
   Semana e no Dia do dia seguinte, e o clique na parte da manhã abrindo os
   detalhes; arrastar mantém a duração; da faixa para a grade dá 1 h; da
   grade para a faixa tira a hora; o fantasma da criação de 1 h; o Mês só com
   o início. Os E2E que já existem continuam passando (a massa antiga tem
   30 min, a altura de antes; handoff 21).
10. **Design:** o §5.3 com o bloco do início ao término, a altura mínima, o
    lado a lado pelo bloco desenhado e as duas colunas da meia-noite (revoga o
    bloco de altura fixa); o §5.4 com "só a hora de início, no dia do
    início"; o §5.8 com a duração no arraste e a parte da manhã que não se
    arrasta.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- Nenhuma regra na tela: o app desenha o que a API devolve e não calcula
  término nem duração para gravar (só para desenhar).
- Nenhum `MINUTOS_BLOCO_TAREFA` em `app/src` e no design.

## Fora de escopo

- O campo do término no popover e na página, e o intervalo nos detalhes
  (fase 25).
- A cor da categoria nos blocos (fase 28).
- Esticar o bloco pela borda e arrastar no vazio para criar (escopo §3: sem
  gestos novos).

## Handoff — registre

- Como o bloco calcula topo, altura e o lado a lado (o modelo puro e as
  medidas).
- As duas partes da meia-noite: de onde vem cada uma, e o que a parte da
  manhã aceita.
- O fantasma da criação: onde ele lê a duração, para a fase 25 ligar ao
  término digitado.
- A massa nova (usuário, datas, tarefas) e os cenários.
