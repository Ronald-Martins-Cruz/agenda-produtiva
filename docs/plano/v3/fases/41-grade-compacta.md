# Fase 41 — A grade compacta: Dia e Semana

- **Depende de:** 38 (o cabeçalho das colunas sem o ramo do Mês) e 39 (o
  compacto e o E2E do celular)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** no compacto, o Dia e a Semana cabem no celular e se usam pelo
  toque: o Dia inteiro, a Semana com os sete dias estreitos, o toque simples
  abrindo os detalhes e a criação, e o dedo rolando a grade mesmo sobre um
  bloco.

## Objetivo

A grade é onde a agenda se usa, e no celular ela é o Dia (escopo §3). Esta
fase faz o Dia e a Semana caberem em 412 px e responderem ao toque sem
arrastar nada (o toque longo é da fase 44). No largo, nada muda.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md` e `tailwind-design-system/SKILL.md`
- `docs/plano/v3/escopo.md` §3 e §12; `docs/plano/v3/decisoes.md` (toque
  pelo tipo do ponteiro, o Pixel 7, `semRolagemHorizontal`)
- `docs/plano/v3/handoffs/39-casca-compacta.md` e `38-sai-visao-mes.md`
- `docs/plano/v1/handoffs/09-visoes-dia-semana.md` (a grade),
  `14-arrastar.md` (o `pointerdown` e a vigia); `docs/plano/v2/handoffs/24-grade-duracao.md`
  (o bloco e o texto); `docs/plano/v2.1/handoffs/36-carga-tela.md` (o canto
  do cabeçalho)
- `docs/design.md` §4.3, §5.3, §5.8 e §9
- O código: `app/src/features/grade-horarios/**`,
  `app/src/features/casca/ui/_CabecalhoColunas.tsx` e `AreaDaAgenda.tsx`,
  `app/src/entities/produtividade/ui/PercentualDoDia.tsx` e
  `PlanejadoDoDia.tsx`, `app/src/entities/ocorrencia/ui/AlternadorDaSituacao.tsx`,
  `app/src/features/mover-tarefa/ui/_useArraste.ts` e
  `_usePressionarSemArrastar.ts` (só o `pointerdown`), `app/src/index.css`
  (as medidas), `app/spec/e2e/suporte/GradeHorarios.ts`, `celular.ts`,
  `app/spec/e2e/carga-do-dia.spec.ts` (os números da massa)

## Você possui

`app/src/features/grade-horarios/**`,
`app/src/features/casca/ui/_CabecalhoColunas.tsx` e `AreaDaAgenda.tsx`,
`app/src/entities/produtividade/ui/**` (o canto no compacto),
`app/src/entities/ocorrencia/ui/AlternadorDaSituacao.tsx` (a área de toque),
`app/src/features/mover-tarefa/ui/_useArraste.ts` e
`_usePressionarSemArrastar.ts` (só ignorar o ponteiro `touch`),
`app/src/index.css` (as medidas do compacto), `app/spec/e2e/suporte/GradeHorarios.ts`,
`app/spec/e2e/grade-celular.spec.ts` (novo). No `docs/design.md`: §4.3 (o
canto no compacto) e §5.3.

## A regra

- **O Dia compacto** é completo: a calha das horas mais estreita, o
  cabeçalho com o dia da semana e o número, o canto com o % ou a carga
  inteira ("12 pts · 5 h", quebrando em duas linhas se não couber), os
  blocos com o texto de sempre e o ícone da situação, a faixa "dia inteiro"
  com o "+N mais".
- **A Semana compacta** mantém os sete dias. O número do dia é menor; o
  canto mostra só o % (até ontem) ou os pontos da carga ("12 pts", sem as
  horas), com o mesmo nome acessível e o mesmo hover do largo; os blocos e
  as tarefas da faixa ficam **sem o ícone** da situação, e o texto é o que
  couber (a largura corta; sem regra nova). Tocar no número do dia abre o
  Dia.
- **O toque:** o `pointerdown` de ponteiro `touch` não começa arraste nem a
  vigia; o `click` que vem depois do toque simples abre os detalhes, a
  criação ou o Dia, como o clique. O dedo rola a grade mesmo começando sobre
  um bloco, sem abrir nada nem mover nada. No Dia, o ícone da situação tem
  área de toque de pelo menos 40 px, sem mudar o desenho.
- **O mouse e o largo não mudam.**

## Tarefas

1. **As medidas do compacto**, no `index.css`, sem repetir o número do
   ponto de corte: a calha das horas (`--largura-calha`) mais estreita e o
   que mais precisar.
2. **O cabeçalho das colunas** no compacto: o Dia como no largo; a Semana
   com o número menor e o canto só com o % ou os pontos. Os nomes acessíveis
   não mudam ("Planejado do dia: …", "Abrir o dia …").
3. **Os blocos e a faixa** na Semana compacta sem o ícone; no Dia, a área de
   toque do ícone.
4. **O toque na grade:** `pressionar` e `pressionarSemArrastar` ignoram o
   ponteiro `touch` (a fase 44 põe o toque longo no lugar).
5. **E2E, `grade-celular.spec.ts`** (`test.use(CELULAR)`, o relógio fixo, o
   usuário 1 e a semana de 04 a 10/10/2026):
   - o Dia: a calha, os blocos na posição e na altura certas, o canto com o
     % num dia passado e com a carga inteira em hoje (os números de
     `carga-do-dia.spec.ts`);
   - a Semana: sete colunas, os blocos sem o ícone, o canto com o % ou com
     "N pts", e o número do dia abre o Dia;
   - o toque simples (`tap`) num bloco abre "Detalhes da tarefa"; num horário
     vazio, "Nova tarefa" (o popover; a folha é da 42, e o nome é o mesmo);
   - rolar com o dedo começando num bloco (o `Input.synthesizeScrollGesture`
     do CDP, `gestureSourceType: "touch"`) rola a grade, não abre nada e não
     move a tarefa;
   - no Dia, o toque no ícone alterna a situação;
   - o "+N mais" da faixa abre e recolhe no compacto;
   - sem rolagem horizontal no Dia e na Semana.
6. **Design:** §4.3 (o canto na Semana compacta) e §5.3 (a grade compacta e
   o toque simples).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- Nenhum spec de hoje mudou de afirmação: o largo não mudou.
- Nenhum número de medida solto no JSX: o que é comportamento vai para as
  constantes, e o que é medida, para os tokens do `index.css`.

## Fora de escopo

- O toque longo e a rolagem automática (44).
- As folhas da criação e dos detalhes (42).
- O hover ao toque.

## Handoff — registre

- As medidas do compacto e onde moram.
- O que a Semana compacta mostra e esconde.
- Como o `pointerdown` trata o toque hoje, e o que a 44 precisa trocar.
- Os cenários novos e os números que eles afirmam.
