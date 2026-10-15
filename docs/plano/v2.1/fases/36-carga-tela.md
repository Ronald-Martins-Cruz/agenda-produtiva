# Fase 36 — A carga no cabeçalho dos dias

- **Depende de:** 35 (a rota da carga)
- **Orçamento:** ~120k · **Modelo:** opus
- **Entrega:** no Dia e na Semana, o cabeçalho de hoje e dos dias futuros
  mostra "12 pts · 5 h" no lugar do %. O % fica nos dias até ontem, e o Mês
  não muda.

## Objetivo

Na hora de montar a semana, cada dia que ainda não passou diz quanto já está
planejado nele (escopo §2). A API já soma a carga (fase 35). Esta fase a põe
no cabeçalho das colunas, onde o % dos dias passados já fica.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v2.1/escopo.md` §2; `docs/plano/v2.1/decisoes.md` (o formato,
  o hover, o Mês, a Análise não pede)
- `docs/plano/v2.1/handoffs/35-carga-api.md`
- `docs/plano/v1/handoffs/11-produtividade-tela.md` (o % por dia e a recarga)
- `docs/plano/v1.1/handoffs/17-virada-do-dia.md` (o `useHoje`)
- `docs/plano/v2/handoffs/30-analise-tela.md` (o provedor na Análise e as
  pendências da fase) e `31-analise-graficos.md` (o formato das durações)
- `docs/design.md` §4.3 e §5.3
- O código: `app/src/entities/produtividade/**`,
  `app/src/features/casca/ui/_CabecalhoColunas.tsx` e quem monta o
  `ProvedorProdutividade` na Agenda e na Análise

## Você possui

`app/src/entities/produtividade/**`, `app/src/features/casca/**`,
`app/src/features/produtividade/**`, `app/src/routes/agenda/**` e
`app/src/routes/analise/**` (só a montagem do provedor), o formato das
durações onde ele estiver, `app/spec/e2e/**`. No `docs/design.md`, o §4.3.

## Tarefas

1. **Carregar a carga** do período da visão, só na Agenda, no Dia e na
   Semana, nos mesmos momentos do %: na carga, depois de cada alteração e do
   desfazer, e na virada do dia. A Análise não pede a carga nem os dias. Deixe
   os dois opcionais no provedor, o que resolve a pendência "A Análise pede
   `GET /produtividade/dias` sem usar" (fase 30).
2. **Mostrar:** no lugar do `PercentualDoDia`, o dia de hoje em diante mostra
   a carga, e o dia antes de hoje mostra o %.
   - Texto: "12 pts · 5 h", "1 pt", "5 h 30", "45 min", no formato de
     duração da Análise, num lugar só. O dia só com tarefas de dia inteiro
     mostra "3 pts". O dia sem tarefa não mostra nada.
   - Hover: "Planejado: 12 pontos e 5 h. Horas: só tarefas com horário (2 de
     dia inteiro fora).", sem o parêntese quando nenhuma é de dia inteiro, e
     sem a segunda frase quando nenhuma tem horário.
   - Nome acessível, para o E2E, como o do %: "Planejado do dia: 12 pts · 5 h".
3. **Cabe no cabeçalho:** na Semana, a 1280 px e com a gaveta aberta, a carga
   não cobre o nome nem o número do dia. Se não couber numa linha, quebra em
   duas, com os pontos em cima e as horas embaixo. Um E2E confere as caixas.
4. **O Mês não muda:** as células continuam com o %, inclusive a de hoje.
5. **A virada do dia:** o dia que acabou passa a mostrar o %, e o novo hoje
   passa a mostrar a carga. É um cenário na `virada-do-dia.spec.ts`.
6. **A limpeza que vem junto** (pendência "Resto da calculadora", fase 30):
   se o `ValorProdutividade` mudar, saem os campos `hoje` e `versao`, que
   ninguém lê, e o comentário que ainda fala da calculadora.
7. **E2E**, na semana do exemplo do design §4.1 (hoje é terça, 06/10/2026):
   - os dias passados mostram o %, e hoje e os futuros mostram a carga da
     massa, com o hover;
   - criar uma tarefa num dia futuro atualiza a carga dele, e o desfazer a
     devolve;
   - um dia só com tarefas de dia inteiro mostra só os pontos;
   - a tarefa que atravessa a meia-noite conta no dia do início;
   - o Mês continua com o % em hoje;
   - a Análise não pede `GET /analise/dias` nem `GET /produtividade/dias`.
8. **Design:** no §4.3, o por dia nas grades: o % até ontem, a carga de hoje
   em diante no Dia e na Semana, e o Mês como está.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- O app não soma a carga: os números vêm da API, e a tela só os formata e
  escolhe que dia mostra o quê.

## Fora de escopo

- A carga no Mês (decisão 8).
- O "Não fiz" (fases 33 e 34).

## Handoff — registre

- Onde a carga é pedida e guardada, e quem a recarrega.
- O que mudou no provedor da produtividade para a Análise.
- Os cenários novos.
