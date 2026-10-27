# Fase 43 — Análise e Categorias no compacto

- **Depende de:** 39 (o compacto e o E2E do celular)
- **Orçamento:** ~140k · **Modelo:** opus
- **Entrega:** no compacto, a Análise mostra as pizzas empilhadas, as barras
  na largura toda, a tabela com as colunas curtas e os campos do
  Personalizado numa linha própria; Categorias e as Preferências cabem e
  funcionam no toque.

## Objetivo

As duas telas que não são a grade também precisam caber no celular (escopo
§5). Nenhuma regra muda; é arrumação: o que estava lado a lado empilha, o
que era largo demais encolhe, e o que não cabia num rótulo vai para o
título. No largo, nada muda.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `tailwind-design-system/SKILL.md`
  e `web-design-guidelines/SKILL.md` (a pendência da fase 31; só se houver
  rede)
- `docs/plano/v3/escopo.md` §5 e §12; `docs/plano/v3/decisoes.md`
- `docs/plano/v3/handoffs/39-casca-compacta.md`
- `docs/plano/v2/handoffs/26-tela-categorias.md`, `30-analise-tela.md` e
  `31-analise-graficos.md`; `docs/plano/v2.1/handoffs/37-preferencias.md`
- `docs/design.md` §4.3 (o painel e a pizza na gaveta), §5.10, §5.11 e §5.12
- O código: `app/src/features/analise/**`, `app/src/features/categorias/**`,
  `app/src/features/preferencias/**`, `app/src/shared/ui/GraficoPizza.tsx`,
  `GraficoBarras.tsx` e `LegendaDoGrafico.tsx`; os page objects
  `PaginaAnalise.ts`, `PaginaCategorias.ts`, `Grafico.ts`,
  `DialogoPreferencias.ts` e `Produtividade.ts`

## Você possui

`app/src/features/analise/**` (menos o que a 39 arrumou no cabeçalho, que
você só ajusta), `app/src/features/categorias/**`,
`app/src/features/preferencias/**`, `app/src/shared/ui/Grafico*.tsx` e
`LegendaDoGrafico.tsx` (só o tamanho no compacto), os page objects acima (só
se precisarem valer nos dois layouts), `app/spec/e2e/analise-celular.spec.ts`
e `categorias-celular.spec.ts` (novos). No `docs/design.md`: §5.10, §5.11 e
§5.12.

## A regra

- **Análise compacta:** as duas pizzas uma abaixo da outra, cada uma com a
  legenda; as barras na largura toda (no Ano, as doze colunas mais finas,
  sem rolagem horizontal); a tabela com as colunas "Planejado", "Concluído"
  e "Cumprimento", sem o sufixo do período, que fica no título do cabeçalho
  (o detalhe do hover continua com o texto inteiro); os campos De e Até do
  Personalizado numa linha própria logo abaixo do cabeçalho, se não
  couberem na segunda linha ao lado do seletor. O alternador, o detalhe de
  uma categoria e a volta não mudam.
  *(Emenda depois da fase 39.)* Os campos De e Até moram no conteúdo da
  Análise (`TelaAnalise`), e não no `NoCabecalho`: a 39 não os moveu. Se
  forem para a segunda linha do cabeçalho, só no compacto (montados pelo
  `useLayoutCompacto`), porque no largo eles não cabem no cabeçalho a
  1280 px. Um controle a mais na primeira linha tira espaço do título, que
  corta com reticências (handoff 39).
- **Categorias compacta:** a árvore, o botão de nova categoria, o ⋮ e os
  diálogos cabem e funcionam no toque, com o padding do compacto.
- **Preferências:** o diálogo cabe no compacto (o Radix já o limita à
  largura da tela; confira).
- **A gaveta compacta** mostra o painel e a pizza como no largo: a largura
  da folha é a da gaveta.

## Tarefas

1. **A Análise compacta:** as pizzas, as barras, a tabela e os campos do
   Personalizado. Os rótulos curtos das colunas são uma formatação a mais,
   não um texto novo: o período continua no `title`.
2. **Categorias e Preferências** no compacto.
3. **A pendência da fase 31** (a `web-design-guidelines` não aplicada): se
   houver rede, aplique à Análise e a Categorias e registre o que mudou; se
   não, registre que continuou sem rede.
4. **E2E:**
   - `analise-celular.spec.ts` (`test.use(CELULAR)`, o usuário 5 da massa da
     Análise, a semana do exemplo): a pizza do concluído fica abaixo da do
     planejado (as caixas não se sobrepõem na horizontal); a tabela mostra
     "Planejado", "Concluído" e "Cumprimento" como rótulos, com o período no
     título do cabeçalho; os números são os de `analise.spec.ts`; abrir o
     detalhe de uma categoria e voltar; Horas; o Personalizado com os campos
     na tela, digitando um período válido e um inválido; sem rolagem
     horizontal na Semana, no Mês, no Ano e no Personalizado;
   - `categorias-celular.spec.ts` (restaurando a massa): a árvore cabe; o ⋮
     de uma categoria abre o menu e Renomear funciona; nova subcategoria;
     sem rolagem horizontal;
   - as Preferências no compacto: abrir pelo avatar, escolher a outra opção
     que existir e salvar (não afirme a lista de opções: a fase 38 pode ou
     não ter chegado à `main`);
   - a suíte de hoje continua sem mudar.
5. **Design:** §5.10, §5.11 e §5.12 ganham um parágrafo do compacto cada.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- Nenhum spec de hoje mudou de afirmação.
- Nenhuma conta nova na tela: os números continuam vindo da API.

## Fora de escopo

- Qualquer número ou regra da Análise.
- O hover ao toque.
- A grade (41) e as janelas da tarefa (42).

## Handoff — registre

- O que empilhou, o que encolheu e onde.
- Os rótulos curtos e onde o período aparece.
- O veredito da pendência da fase 31.
- Os cenários novos.
