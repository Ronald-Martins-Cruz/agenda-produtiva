# Fase 30 — Análise: período, alternador e tabela

- **Depende de:** 23 (a casca comum e as rotas), 26 (a entidade de categorias
  e a paleta), 29 (as rotas da Análise)
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** a tela Análise escolhe o período (Semana, Mês, Ano ou
  Personalizado), alterna Pontos e Horas e mostra a tabela das categorias e
  subcategorias com o planejado, o concluído e o cumprimento. A calculadora
  sai do painel da Agenda e vira o Personalizado.

## Objetivo

A tabela é o que a Análise tem de mais preciso: os dois níveis, os três
números, sempre à vista. Os gráficos (fase 31) desenham o mesmo que ela. Todo
número diz o que calcula e de que período (escopo §2, decisão 10).

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `shadcn/SKILL.md`
- `docs/plano/v2/escopo.md` §2, §4 e §5; `docs/plano/v2/decisoes.md` (as URLs,
  o cabeçalho da Análise, as horas)
- `docs/plano/v2/handoffs/23-gaveta.md`, `26-tela-categorias.md` e
  `29-analise-api.md`
- `docs/plano/v1/handoffs/11-produtividade-tela.md` (a calculadora, o
  `dataDigitada`, o seletor de data)
- `docs/plano/v1.1/handoffs/17-virada-do-dia.md` (o `useHoje`)
- `docs/design.md` §4.2, §4.3, §5.2 e §9
- O código: `app/src/features/produtividade/**`, `app/src/entities/visao/**`,
  as rotas da Análise da fase 23

## Você possui

`app/src/features/analise/**` (novo), `app/src/entities/analise/**` (novo, se
a FSD pedir), as rotas da Análise em `app/src/routes/**`,
`app/src/features/produtividade/**` (a calculadora sai do painel e é
reaproveitada), `app/src/entities/visao/**` (o Ano e o título do período),
`app/spec/e2e/**`, e no `docs/design.md` os §4.2, §4.3, §5.2 e uma seção nova
da tela (§5.11).

## Tarefas

1. **O período,** pela URL (decisões da montagem):
   - **Semana** e **Mês** como na agenda (design §4.2); **Ano** de 01/01 a
     31/12; **Personalizado** com `de` e `até`;
   - no cabeçalho: Hoje, ‹ ›, o título do período ("4 – 10 de out. de 2026",
     "outubro de 2026", "2026", "1 – 6 de out. de 2026") e o seletor Semana /
     Mês / Ano / Personalizado no lugar do Dia / Semana / Mês; no
     Personalizado, sem Hoje e sem ‹ ›;
   - o **indicador de produtividade** do período no cabeçalho, como na Agenda
     (decisões da montagem);
   - trocar o período muda a URL, e voltar e avançar do navegador funcionam;
   - a virada do dia muda o hoje, como na Agenda (`useHoje`).
2. **O Personalizado** é a calculadora que sai do painel: as duas datas, que
   se digitam ou se escolhem no seletor, com as mesmas validações e os mesmos
   erros em texto (design §4.3). Período válido → a URL do Personalizado. O
   painel da Agenda fica com o percentual, a barra e os pontos. O que a
   calculadora tem de reaproveitável (`dataDigitada`, o seletor de data) é
   usado de onde está ou descido para onde a FSD permitir; não copie.
3. **O alternador Pontos | Horas** no topo da tela, começando em Pontos, fora
   da URL. Ele troca a tabela (e, na fase 31, os gráficos).
4. **A tabela:**
   - uma linha por categoria, com a cor, e as subcategorias recuadas embaixo,
     com a linha "Saúde (geral)" quando há algo direto na categoria;
   - colunas **Planejado**, **Concluído** e **Cumprimento**; em Horas, as
     durações como "12 h 30" e "45 min";
   - uma linha de **Total**, que em Pontos bate com o painel ("N de M
     pontos");
   - as arquivadas com tarefas no período aparecem normalmente;
   - período sem tarefas: "Nenhuma tarefa neste período.";
   - o cumprimento "—" quando nada conta.
5. **O que cada número diz** (escopo §2): o rótulo curto à vista, com o
   período ("Planejamento · 4–10 out.", "Concluído · 4–10 out.",
   "Cumprimento · 4–10 out."), e o detalhe no hover ("Todas as tarefas da
   semana, inclusive as futuras"; "Só as que já venceram e as futuras já
   concluídas"; em Horas, "Só tarefas com horário (3 de dia inteiro fora)").
   O detalhe é acessível ao teste (por exemplo, o `title` ou um
   `aria-describedby`).
6. **A entrada pela gaveta** (handoff 23): a Análise abre no período da
   agenda; o link "Agenda" volta para onde estava.
7. **E2E** (`analise.spec.ts`, com page object), sobre uma massa com
   categorias, subcategorias, uma tarefa direto numa categoria, uma de dia
   inteiro e uma arquivada com tarefa (um arquivo novo de massa, se a de hoje
   não bastar, em datas que não mudem os outros specs):
   - os números da tabela de uma semana, à mão, com o exemplo do escopo §2
     (100, 50, 62%), e o Total igual ao painel da mesma semana na Agenda;
   - Mês, Ano e Personalizado; Hoje e ‹ ›; a URL de cada um e o voltar do
     navegador;
   - Horas: os valores, a de dia inteiro fora e o detalhe que diz quantas;
   - a entrada pela gaveta a partir do Dia, da Semana e do Mês;
   - os erros do Personalizado (os cenários da calculadora que saem de
     `produtividade.spec.ts` vêm para cá, afirmando o mesmo).
8. **Design:** uma seção §5.11 "Análise" com o período, o alternador e a
   tabela; o §4.2 com o Ano e o Personalizado na Análise; o §4.3 com o painel
   sem a calculadora; o §5.2 com o cabeçalho da Análise.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- Nenhuma soma no app: os números vêm da API. O app só formata.
- A calculadora existe num lugar só.

## Fora de escopo

- Pizzas, barras e o detalhe por categoria nos gráficos (fase 31).
- A pizza do planejado na barra lateral (fase 31).

## Handoff — registre

- A tela: como o período vira `de`, `ate` e `hoje`, a URL de cada um e o
  título.
- O estado do alternador e onde a fase 31 liga os gráficos (inclusive a
  categoria aberta no detalhe).
- O page object e a massa nova.
- O que saiu do `produtividade.spec.ts` e para onde foi.
