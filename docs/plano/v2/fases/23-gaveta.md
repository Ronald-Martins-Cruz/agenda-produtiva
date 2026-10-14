# Fase 23 — Gaveta de navegação

- **Depende de:** — (só o app; roda ao lado da 20 e da 21)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** o ≡ abre e fecha a gaveta de navegação, com as telas Agenda,
  Análise e Categorias no topo. Na Agenda, abaixo delas, fica o painel
  Produtividade. O botão Criar e o minicalendário saem. A Análise e
  Categorias existem como telas vazias, que as fases 26 e 30 preenchem.

## Objetivo

A v2 tem três telas, e o ≡ passa a levar a elas (escopo §4). A barra lateral
de hoje vira a gaveta: mesma posição, mesmo comportamento de recolher, e o
mesmo estado nas três telas (decisão 23). Para o estado durar quando a tela
muda, a casca sai de dentro da rota da agenda e vira a moldura comum das três
(decisões da montagem, "A casca fica acima das rotas").

Saem o Criar (cria-se clicando na grade ou num dia do Mês) e o
minicalendário. A calculadora fica no painel até a fase 30, que a leva para a
Análise.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `shadcn/SKILL.md`
- `docs/plano/v2/escopo.md` §4 e §11 ("O que quebra de propósito");
  `docs/plano/v2/decisoes.md` (decisão 23, a casca, as URLs)
- `docs/plano/v1/handoffs/08-login-casca.md`, `11-produtividade-tela.md` e
  `12-criar-detalhes.md` (o Criar e o seu popover)
- `docs/plano/v1.1/handoffs/17-virada-do-dia.md` (o `useHoje` na rota)
- `docs/design.md` §4.3, §5.2 e §5.5
- O código: `app/src/app/router.tsx`, `app/src/routes/agenda/**`,
  `app/src/features/casca/**`, e o encaixe do Criar em `features/criar-tarefa`

## Você possui

`app/src/app/**`, `app/src/routes/**`, `app/src/features/casca/**`, o encaixe
do Criar em `app/src/features/criar-tarefa/**`, `app/src/shared/config/constantes.ts`,
`app/spec/e2e/**`, e no `docs/design.md` os §4.3, §5.2, §5.5 e §9 no que
falam da barra, do Criar e do minicalendário.

## Tarefas

1. **A casca comum.** Uma rota de layout, sob a sessão, desenha a casca para a
   Agenda, a Análise e Categorias. O estado da gaveta fica nela: trocar de
   tela, de visão ou de data não o perde, e recarregar a página volta ao
   padrão (aberta). Cada tela põe no cabeçalho os controles dela: a Agenda,
   os de hoje (Hoje, ‹ ›, título, indicador e o seletor Dia / Semana / Mês);
   as telas vazias, só o título delas. O ≡, o ícone, o nome "Agenda" e o
   menu do usuário são de todas.
2. **A gaveta** (`navigation`, com nome acessível), no lugar da barra:
   - no topo, os links **Agenda**, **Análise** e **Categorias**, com o da tela
     atual marcado (`aria-current="page"`);
   - na Agenda, abaixo dos links, o painel Produtividade, como está;
   - na Análise e em Categorias, só os links (decisão 23);
   - o ≡ a recolhe e mostra, como faz com a barra hoje (`aria-expanded`,
     `aria-controls`).
3. **As rotas novas**, pelas URLs das decisões da montagem: `/categorias`, e
   `/analise` com os quatro formatos de período, cada uma com uma tela vazia
   e um título ("Categorias", "Análise"). As rotas da Análise já reconhecem
   o período da URL e ignoram o inválido (vão para a semana de hoje), mas
   não mostram nada dele: isso é da fase 30. Elas precisam vir antes da rota
   da agenda (`:visao/...`) no roteador.
4. **Os links da gaveta:**
   - "Análise", da Agenda, abre o período que a agenda mostra: Dia e Semana →
     `/analise/semana/...` daquele dia; Mês → `/analise/mes/...`;
   - "Agenda", das outras telas, volta à última URL da agenda aberta na aba,
     ou à raiz;
   - "Análise", de Categorias, abre o período da última agenda, ou a semana de
     hoje;
   - "Categorias" abre `/categorias`.

   O "última URL da agenda" é estado de navegação da aba, em memória.
5. **Sai o Criar:** o botão, o encaixe e a criação "no próximo horário cheio
   de hoje". A criação continua pela grade, pelo Mês e pelo "Mais opções".
6. **Sai o minicalendário**, com os componentes dele e o
   `SEMANAS_MINICALENDARIO` (app e design §9).
7. **E2E:**
   - novos: a gaveta abre e fecha nas três telas e guarda o estado entre
     elas; os links levam à tela certa, com o período certo (da Dia, da
     Semana e do Mês para a Análise; de volta para a Agenda na mesma data e
     visão); o link da tela atual está marcado; o painel aparece só na
     Agenda; a URL inválida da Análise vai para a semana de hoje;
   - os que quebram de propósito (escopo §11): `barra-lateral`,
     `criar-tarefa`, `desfazer`, `jornada` e `navegacao`, e os page objects
     `BarraLateral.ts` e `MiniCalendario.ts`. **Um cenário que testa o que o
     design tirou** (o Criar, o minicalendário) **sai**, e vai listado no
     handoff com o motivo. **Um cenário que só usava o Criar ou o
     minicalendário como caminho** passa a criar pela grade, ou a navegar pela
     URL ou pelo ‹ ›, e continua afirmando o mesmo. Na jornada, o "Revisar
     orçamento" passa a ser criado pela grade, no mesmo dia e hora.
8. **Design:** o §5.2 com a gaveta, as três telas, a casca comum e as URLs
   novas (as da Análise como as decisões dizem; o conteúdo da Análise é da
   fase 30); o §4.3 com "gaveta" no lugar de "barra lateral" (o indicador do
   cabeçalho continua visível com ela recolhida); o §5.5 sem o Criar; o §9
   sem o `SEMANAS_MINICALENDARIO`.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- Nenhum `MiniCalendario` nem botão "Criar" em `app/src` e `app/spec`.
- Todo cenário que saiu está no handoff, com o motivo.

## Fora de escopo

- A tela Categorias (fase 26) e o conteúdo da Análise (fase 30).
- A calculadora, que só sai na fase 30.
- A pizza do planejado na gaveta (fase 31).

## Handoff — registre

- A rota de layout e como uma tela põe os controles dela no cabeçalho
  (o que as fases 26 e 30 usam).
- A gaveta: o componente, os nomes acessíveis e o page object.
- Os formatos de URL da Análise reconhecidos e o que cada link da gaveta
  monta.
- Os cenários que saíram e os que mudaram de caminho.
