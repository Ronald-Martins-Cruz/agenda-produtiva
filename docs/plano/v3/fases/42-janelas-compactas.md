# Fase 42 — As janelas da tarefa no compacto

- **Depende de:** 39 (o compacto, o `Sheet` e o E2E do celular)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** no compacto, a criação, os detalhes e o popover do bloco
  agrupado abrem como folhas pela base da tela, com o mesmo conteúdo; a
  página de edição e os diálogos cabem no celular; o aviso do canto fica na
  base, de lado a lado.

## Objetivo

Os popovers ancorados no bloco não cabem num celular: a folha que sobe pela
base é o que o Google e todo app de agenda fazem (escopo §4). Esta fase faz
as três janelas da tarefa escolherem, pelo layout, entre o popover de hoje e
a folha, com uma coisa só em `shared/ui`, e deixa a página de edição, os
diálogos e o aviso prontos para o celular.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md` e `shadcn/SKILL.md`
- `docs/plano/v3/escopo.md` §4 e §12; `docs/plano/v3/decisoes.md` (o
  `Sheet`, o componente de `shared/ui`)
- `docs/plano/v3/handoffs/39-casca-compacta.md`
- `docs/plano/v1/handoffs/12-criar-detalhes.md`, `13-edicao-repeticao.md` e
  `15-desfazer-tela.md`; `docs/plano/v2/handoffs/25-termino-tela.md` e
  `27-categoria-obrigatoria.md` (o campo de categoria)
- `docs/design.md` §5.3 (o bloco agrupado), §5.5, §5.6, §5.7 e §5.9
- O código: `app/src/features/criar-tarefa/ui/PopoverCriacao.tsx`,
  `app/src/features/detalhes-tarefa/ui/_DetalhesAbertos.tsx`,
  `app/src/features/grade-horarios/ui/_BlocoDoGrupo.tsx` e
  `_ConteudoDoGrupo.tsx`, `app/src/shared/ui/AncoraFixa.tsx`,
  `app/src/shared/shadcn/sheet.tsx`, `app/src/entities/tarefa/ui/CampoCategoria.tsx`
  e `DialogoEscopo.tsx`, `app/src/features/editar-tarefa/ui/**`,
  `app/src/features/desfazer-tarefa/ui/AvisoDoCanto.tsx`,
  `app/src/routes/tarefa/**`; os page objects `PopoverCriacao.ts`,
  `PopoverDetalhes.ts`, `PaginaEdicao.ts`, `AvisoDesfazer.ts`,
  `CampoCategoria.ts`, `DialogoEscopo.ts` e `GradeHorarios.ts` (o grupo);
  `app/spec/e2e/bloco-agrupado.spec.ts`

## Você possui

`app/src/shared/ui/PopoverOuFolha.tsx` (novo), `app/src/features/criar-tarefa/ui/**`,
`app/src/features/detalhes-tarefa/ui/**`,
`app/src/features/grade-horarios/ui/_BlocoDoGrupo.tsx` e
`_ConteudoDoGrupo.tsx` (só a janela), `app/src/entities/tarefa/ui/CampoCategoria.tsx`
(só o que não couber), `app/src/features/editar-tarefa/ui/**` (só o
compacto), `app/src/features/desfazer-tarefa/ui/AvisoDoCanto.tsx`, os page
objects acima (só se precisarem valer nos dois layouts),
`app/spec/e2e/tarefa-celular.spec.ts` (novo). No `docs/design.md`: §5.5,
§5.6, §5.7 e §5.9.

A fase 41 roda ao mesmo tempo em `grade-horarios/**` (as medidas, o
cabeçalho, o toque). Aqui, toque em `_BlocoDoGrupo.tsx` e
`_ConteudoDoGrupo.tsx` só o que troca o popover pela janela.

## A regra

- **`PopoverOuFolha`**, em `shared/ui`: no largo, o `Popover` ancorado de
  hoje (a `AncoraFixa`, `side`, `align`, `collisionPadding`); no compacto,
  uma folha pela base (`Sheet`), na largura toda, de até 90 % da altura da
  tela, com rolagem própria e o fundo escurecido. Os mesmos `children`, o
  mesmo `aria-label`, o mesmo `onOpenChange`. Fechar, Esc e o toque fora
  fecham nos dois. O foco inicial é o de hoje (o título na criação).
- **A criação, os detalhes e o grupo** usam o `PopoverOuFolha`. O conteúdo e
  os botões não mudam; os page objects acham tudo pelos mesmos nomes
  ("Nova tarefa", "Detalhes da tarefa", o do grupo).
- **A página de edição**, o diálogo de escopo, o Personalizar e o "descartar
  mudanças" cabem em 412 px sem rolagem horizontal; a lista do campo de
  categoria não passa da largura da tela.
- **O aviso do canto** no compacto fica na base, de lado a lado (com as
  margens da tela), por cima das folhas.

## Tarefas

1. **`PopoverOuFolha`** e o uso nas três janelas. Enquanto a folha está
   aberta, o fantasma da criação continua na grade (atrás).
2. **A página de edição e os diálogos** no compacto: o padding, a barra de
   cima, os campos lado a lado que passam a empilhar se não couberem.
3. **O aviso** na base.
4. **E2E, `tarefa-celular.spec.ts`** (`test.use(CELULAR)`, o relógio fixo, o
   usuário 1, restaurando a massa onde gravar):
   - criar pelo toque num horário vazio do Dia: "Nova tarefa" sobe pela base
     (a caixa dela encosta na base e vai de lado a lado), o título, a
     categoria pelo campo (toque e filtro), Salvar, o bloco aparece;
   - tocar num bloco: "Detalhes da tarefa" pela base; "Marcar como
     concluída": riscado e o aviso de desfazer na base, de lado a lado;
     "Desfazer";
   - Editar leva à página, que cabe (sem rolagem horizontal); mudar o título
     e Salvar volta ao Dia com o título novo;
   - "Mais opções" da folha leva à página com o que foi digitado;
   - excluir uma ocorrência de série pela folha: o diálogo de escopo cabe;
   - o bloco agrupado (massa `060-bloco-agrupado.sql`): tocar abre a folha
     com as linhas; o ícone de uma linha alterna a situação; tocar no resto
     da linha abre os detalhes;
   - Esc e o toque fora fecham a folha;
   - no largo, a suíte de hoje continua sem mudar: os popovers são os mesmos.
5. **Design:** §5.5, §5.6 e §5.3 (a folha no compacto, numa frase cada),
   §5.7 (a página cabe no celular) e §5.9 (o aviso na base).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- Nenhum spec de hoje mudou de afirmação.
- Um componente só decide entre popover e folha; as três janelas não
  repetem a escolha.

## Fora de escopo

- O toque longo e o arraste pelas linhas do grupo (44).
- Campos nativos de data e hora do celular: os campos continuam os de hoje.
- O hover ao toque.

## Handoff — registre

- O `PopoverOuFolha`: props e como se usa.
- O que mudou na página de edição e nos diálogos para caber.
- Os cenários novos; o que a 44 precisa saber da folha do grupo.
