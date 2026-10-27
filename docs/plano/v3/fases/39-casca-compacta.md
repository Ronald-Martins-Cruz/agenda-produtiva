# Fase 39 — A casca compacta

- **Depende de:** — (roda ao lado da 38 e da 40)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** abaixo de `LARGURA_LAYOUT_LARGO_PX` (1024 px) a casca fica
  compacta: o cabeçalho em duas linhas, a gaveta como uma folha pela
  esquerda, o painel na largura toda e nenhuma rolagem horizontal; de 1024 px
  em diante, tudo como hoje. O app ganha o ponto de corte (a constante, o
  variante `largo:` e o `useLayoutCompacto`), e o E2E ganha o Pixel 7.

## Objetivo

A moldura é o que todo o resto do compacto usa: as fases 41, 42 e 43 montam
a grade, as janelas e as outras telas em cima do que esta fase define. Por
isso ela faz três coisas: decide **como** o app sabe que está compacto (um
lugar só, decisões da montagem), reorganiza a casca (escopo §2), e cria o
jeito de testar no celular (o Pixel 7 emulado e `semRolagemHorizontal`).

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `shadcn/SKILL.md` e
  `tailwind-design-system/SKILL.md`
- `docs/plano/v3/escopo.md` §1, §2 e §12; `docs/plano/v3/decisoes.md` (a
  media query num lugar só, o `Sheet`, o cabeçalho por CSS, o E2E do celular,
  `semRolagemHorizontal`, o título curto)
- `docs/plano/v2/handoffs/23-gaveta.md` (a casca, os portais `NoCabecalho` e
  `NaGaveta`, os page objects); `docs/plano/v1/handoffs/08-login-casca.md`
  (o login); `docs/plano/v2.1/handoffs/37-preferencias.md` (o menu do avatar)
- `docs/design.md` §5 (abertura), §5.2, §6, §9 e §10
- O código: `app/src/features/casca/**`, `app/src/routes/casca/**`,
  `app/src/routes/login/**`, `app/src/features/sessao/ui/MenuUsuario.tsx`,
  `app/src/features/analise/ui/ControlesDaAnalise.tsx` e
  `_NavegacaoDaAnalise.tsx`, `app/src/entities/visao/ui/tituloDoPeriodo.ts`,
  `app/src/index.css`, `app/src/shared/hooks/**`, `app/playwright.config.ts`,
  `app/spec/e2e/suporte/Casca.ts`, `Cabecalho.ts`, `Gaveta.ts`,
  `sessao.ts` e `relogio.ts`, `app/spec/e2e/gaveta.spec.ts`

## Você possui

`app/src/features/casca/**`, `app/src/routes/casca/**`,
`app/src/routes/login/**`, `app/src/features/analise/ui/ControlesDaAnalise.tsx`
e `_NavegacaoDaAnalise.tsx` (só a arrumação em duas linhas),
`app/src/entities/visao/ui/tituloDoPeriodo.ts` (o título curto),
`app/src/index.css` (o breakpoint e as medidas do compacto),
`app/src/shared/hooks/**` (o `useLayoutCompacto`),
`app/src/shared/shadcn/sheet.tsx` (novo, pelo shadcn),
`app/src/shared/config/constantes.ts` (`LARGURA_LAYOUT_LARGO_PX` no lugar de
`LARGURA_MINIMA_PX`), `api/src/config/constantes.ts` (só tirar
`LARGURA_MINIMA_PX`), `app/spec/e2e/suporte/celular.ts` (novo), os page
objects da casca, `app/spec/e2e/casca-celular.spec.ts` (novo). No
`docs/design.md`: §5 (abertura), §5.2, §9 e §10.

A fase 38 roda ao mesmo tempo e tira o Mês: ela mexe em `AreaDaAgenda.tsx`,
em `_CabecalhoColunas.tsx`, em `_textosDaVisao.ts` e no §5.2 (as frases do
Mês). Não toque no seletor de visão nem no cabeçalho das colunas além do que
o compacto pede, e não afirme nada sobre o Mês nos cenários novos.

## Tarefas

1. **O ponto de corte, num lugar só:** `LARGURA_LAYOUT_LARGO_PX = 1024` em
   `shared/config/constantes.ts`, no lugar de `LARGURA_MINIMA_PX`, que sai do
   app e da API; o breakpoint `largo` no `@theme` do `index.css`, com um
   comentário dizendo que repete a constante; o `useLayoutCompacto()` em
   `shared/hooks`, por `matchMedia`, que reage ao redimensionar. O
   `minWidth` da casca sai.
2. **O cabeçalho compacto**, em duas linhas (escopo §2): na primeira, ≡, o
   título da tela (`h1`, o curto), o indicador de produtividade e o avatar,
   sem o ícone e sem o nome "Agenda"; na segunda, o que a tela põe de
   controles (Hoje, ‹ ›, o seletor; na Análise, também os campos do
   Personalizado, que a 43 arruma se não couberem). O mecanismo é o das
   decisões da montagem: o `NoCabecalho` continua um só, o espaço quebra em
   duas linhas no compacto, e cada controle diz em que linha fica. Em
   Categorias, só a primeira linha. No largo, nada muda.
3. **O título curto** (`tituloCurtoDoPeriodo`, ao lado do longo): "6 de out.
   de 2026" no Dia; "out. de 2026", "set. – out. de 2026" e "dez. de 2026 –
   jan. de 2027" na Semana. O cabeçalho escolhe pelo layout. O `h1` continua
   sendo o título que os page objects leem.
4. **A gaveta compacta:** uma folha pela esquerda (`Sheet`), com o fundo
   escurecido, **fechada por padrão**; o ≡ abre (e fecha), e tocar num link,
   no fundo ou Esc fecha. Dentro dela, o mesmo `nav` de hoje, com o mesmo
   `id`, o mesmo nome acessível, os links e o espaço do `NaGaveta` (o painel
   e a pizza da Agenda aparecem quando ela abre). `aria-expanded` e
   `aria-controls` do ≡ continuam valendo. O estado do largo (aberta por
   padrão) e o do compacto são separados: cruzar a largura não carrega um
   para o outro.
5. **O painel principal** na largura toda, sem as margens e os cantos
   arredondados; o `h-svh` e o fundo continuam. O login cabe em 412 px (o
   cartão é `max-w-sm`; confira o padding do contêiner).
6. **E2E:** `spec/e2e/suporte/celular.ts` com `CELULAR` (`devices["Pixel
   7"]`) e `semRolagemHorizontal(page)`; `casca-celular.spec.ts`, com
   `test.use(CELULAR)` no topo, o relógio fixo e o usuário ativo:
   - entrar pelo login no celular leva à semana de hoje, com o título curto
     e o indicador na primeira linha e Hoje, ‹ › e o seletor na segunda (a
     caixa de "Hoje" fica abaixo da do título);
   - a gaveta começa fechada; ≡ a abre sobre o conteúdo (a grade continua na
     tela, atrás); o painel Produtividade e a pizza estão nela; "Análise"
     navega e a fecha; abrir e tocar no fundo fecha; abrir e Esc fecha;
   - sem rolagem horizontal no Dia, na Semana, na Análise (Semana e
     Personalizado), em Categorias e no login;
   - a fronteira: a 1023 px a gaveta é a folha (fechada); a 1024 px, a de
     hoje (aberta), com `page.setViewportSize`;
   - `gaveta.spec.ts` e o resto da suíte continuam passando sem mudar: o
     largo não mudou. Se um page object precisar mudar para valer nos dois
     layouts, registre no handoff.
7. **Design:** o §5 abre com os dois layouts no lugar de "Desktop apenas
   (largura mínima de 1280 px)"; o §5.2 ganha a casca compacta; o §9 troca
   `LARGURA_MINIMA_PX` por `LARGURA_LAYOUT_LARGO_PX` (só no app); o §10 diz
   que o E2E do celular roda no Pixel 7 emulado, em specs próprios.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- Nenhum `LARGURA_MINIMA_PX` nem `minWidth` de casca em `app/` e `api/`.
- Nenhum spec de hoje mudou de afirmação.

## Fora de escopo

- A grade (41), as janelas da tarefa (42), a Análise e Categorias por dentro
  (43), o toque (41 e 44), o Mês (38).
- Os textos do hover.

## Handoff — registre

- O `useLayoutCompacto`, o variante `largo:` e o `Sheet`: como se usam.
- Como uma tela põe cada controle na primeira ou na segunda linha.
- Os nomes e ids da gaveta compacta e do ≡.
- O `celular.ts`: o que exporta e como um spec do celular começa.
- O que as fases 41, 42 e 43 precisam saber.
