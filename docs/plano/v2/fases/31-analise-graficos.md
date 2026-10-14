# Fase 31 — Gráficos da Análise e pizza da barra lateral

- **Depende de:** 30
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** a Análise mostra as pizzas do planejado e do concluído lado a
  lado e as barras empilhadas do concluído pelo período. Clicar numa
  categoria abre as subcategorias dela nos gráficos. Na Agenda, a gaveta
  mostra a pizza do planejado do período exibido.

## Objetivo

A diferença entre a pizza do planejado e a do concluído mostra para onde o
esforço foi (escopo §5). As barras mostram quando. O detalhe por categoria
desce um nível. Os gráficos usam o `Chart` do shadcn, que é Recharts
(decisões da montagem), com nome acessível em cada fatia e em cada segmento,
para o teste os ler.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `web-design-guidelines/SKILL.md`,
  `shadcn/SKILL.md`
- `docs/plano/v2/escopo.md` §4 e §5; `docs/plano/v2/decisoes.md` (os
  gráficos, os tons das subcategorias)
- `docs/plano/v2/handoffs/26-tela-categorias.md`, `29-analise-api.md` e
  `30-analise-tela.md`
- `docs/design.md` §4.3, §5.2 e §5.11
- O código: `app/src/features/analise/**`, `app/src/features/produtividade/**`
  (o painel), a gaveta da fase 23

## Você possui

`app/src/features/analise/**`, `app/src/shared/ui/**` (os componentes de
gráfico), `app/src/shared/shadcn/chart.tsx` (novo), a entrada do `recharts`
no `app/package.json` e no `pnpm-lock.yaml`,
`app/src/entities/analise/**` (o serviço e as classes das fatias, ao lado
do `GET /analise`), `app/src/features/produtividade/**` e
`app/src/features/casca/**` (a pizza na gaveta), `app/src/routes/agenda/RotaAgenda.tsx` (o encaixe da
pizza no `NaGaveta`, abaixo do painel), `app/src/entities/categoria/**` (os
tons, se morarem lá), `app/spec/e2e/**`, e no `docs/design.md` os §4.3, §5.2
e §5.11.

*(Emenda depois da fase 23: a gaveta recebe o conteúdo de cada tela pelo
portal `NaGaveta`, que a `RotaAgenda` declara; ver o handoff 23.)*

*(Emenda depois da fase 30: os dados da Análise moram em `entities/analise`
(o `analiseService` e o `ProvedorAnalise`), e as fatias entram lá. A pizza da
gaveta usa o `ProvedorAnalise` montado na `RotaAgenda`; ver o handoff 30.)*

## Tarefas

1. **Os componentes** em `shared/ui`, puros e sem dados da Agenda, sobre o
   `Chart` do shadcn: uma pizza (fatias com cor, nome e valor) e barras
   empilhadas (colunas com rótulo e segmentos com cor, nome e valor).
   - O `Chart` entra por `pnpm -C app exec shadcn add chart`, com o CLI que
     já está no `package.json` (`shadcn/cli.md`). Ele põe o `chart.tsx` em
     `shared/shadcn` e o `recharts` no `package.json`. Se o pnpm pedir o
     `react-is`, ele entra na versão do React.
   - Cada fatia e cada segmento tem nome acessível ("Saúde: 40 pontos, 35%"),
     posto pelo `<Cell>` (`aria-label` e `role`), que o E2E usa para achá-lo.
     É clicável quando a tela pede, pelo `onClick` do `Pie` e do `Bar`, sem
     navegação por teclado (`CLAUDE.md`).
   - Passar o mouse numa fatia ou num segmento mostra o tooltip do `Chart`
     com o mesmo texto do nome acessível.
   - As barras têm eixo vertical e linhas de grade; em Horas, as marcas
     caem em horas cheias ("2 h", "4 h").
   - As cores vêm dos tokens da paleta das categorias (fase 26) e dos tons,
     não dos `--chart-1` a `--chart-5`.
   - A animação fica desligada (`isAnimationActive={false}`).
   - A legenda fica fora do gráfico, em texto.
2. **As pizzas** na Análise, lado a lado: **Planejado** e **Concluído**, por
   categoria, em Pontos ou Horas pelo alternador. Uma pizza vazia (nada
   concluído) diz isso em texto, sem fatia.
3. **As barras** do concluído, pela rota das fatias (handoff 29): uma coluna
   por fatia, empilhada por categoria, com o rótulo da fatia ("dom 4" no dia,
   "4–10 out." na semana, "out." no mês), em Pontos ou Horas.
4. **O detalhe:** clicar numa fatia, num segmento ou na linha de uma
   categoria na tabela troca as pizzas e as barras para as subcategorias dela
   (com a "geral"), em tons da cor da categoria (decisões da montagem), e
   mostra "‹ Todas as categorias" para voltar. A tabela continua com os dois
   níveis e marca a categoria aberta. Trocar o período mantém o detalhe aberto
   se a categoria tiver algo no período novo; senão, volta para todas.
5. **Os rótulos** seguem a fase 30: "Planejado · 4–10 out." com o detalhe
   no hover, pelos textos de `features/analise/ui/_textosDaAnalise.ts`.
   *(Emenda depois da fase 30: a tabela chama o número de "Planejado", e um
   número tem um nome só na tela.)*
6. **A pizza do planejado na gaveta** (escopo §4): na Agenda, abaixo do
   painel Produtividade, a pizza do planejado do período exibido, por
   categoria, só em pontos, com a legenda e o rótulo "Planejado · 4–10
   out." (e o detalhe no hover). Ela acompanha a troca de visão e de data e
   atualiza depois de criar, concluir, editar, mover, excluir e desfazer, como
   o painel. Sem tarefas no período, ela diz isso em texto.
7. **E2E** (`analise.spec.ts` e o da gaveta), sobre a massa da fase 30: as
   fatias de cada pizza pelos nomes acessíveis, com os valores à mão; as
   barras de uma Semana (7), de um Mês (as semanas) e de um Ano (12); o
   detalhe por fatia, por segmento e pela tabela, e a volta; os tons das
   subcategorias diferentes entre si; Horas nos gráficos; o tooltip de uma
   fatia ao passar o mouse; a pizza da gaveta na
   Semana e no Mês, e a sua atualização depois de criar uma tarefa.
8. **Design:** o §5.11 com as pizzas, as barras e o detalhe; o §4.3 e o §5.2
   com a pizza do planejado na gaveta.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- O `recharts` é a única dependência nova no `app/package.json` (mais o
  `react-is`, se o pnpm pedir).
- Nenhuma soma no app: os valores vêm da API; o app só reorganiza os dados
  para o `Chart` (nas barras, uma chave por categoria em cada coluna) e
  calcula os tons. Ângulos e alturas ficam com o Recharts.

## Fora de escopo

- Animação, zoom e exportar os gráficos.

## Handoff — registre

- A API dos dois componentes e onde moram, e como o `Chart` entrou (versão
  do `recharts`, o que o `shadcn add` mudou além do `chart.tsx`).
- O estado do detalhe e como ele conversa com o período e o alternador.
- A pizza da gaveta: de onde vem o período e o que a recarrega.
- O page object e os cenários.
