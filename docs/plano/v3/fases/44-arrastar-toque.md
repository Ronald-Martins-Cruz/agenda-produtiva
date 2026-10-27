# Fase 44 — Arrastar no toque

- **Depende de:** 41 (o toque na grade) e 42 (as folhas; o grupo)
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** no toque, pressionar e segurar uma tarefa por
  `TOQUE_LONGO_MS` começa o arraste; o bloco anda com o dedo sem a página
  rolar, a grade rola sozinha perto das bordas, e soltar move, com o escopo
  na repetida. O mouse não muda.

## Objetivo

Sem esta fase, no celular a tarefa muda de dia e de hora só pela página de
edição. O toque longo é o gesto de todo app de agenda (escopo §6). É a fase
mais arriscada da v3 (o navegador disputa o dedo com o app, e o E2E precisa
de um dedo de verdade), por isso é a última antes da entrega e pode ser
cortada: se o risco do item 0 não fechar, a fase para e o plano segue sem
ela.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3/escopo.md` §6 e §12; `docs/plano/v3/decisoes.md` (o
  temporizador, o `touchmove`, a rolagem automática, o CDP)
- `docs/plano/v3/handoffs/41-grade-compacta.md`, `42-janelas-compactas.md`
  e `39-casca-compacta.md`
- `docs/plano/v1/handoffs/01-riscos.md` (o arraste no Playwright),
  `14-arrastar.md` (o arraste inteiro, o `engolir`, as pendências);
  `docs/plano/v2/handoffs/24-grade-duracao.md` (o fantasma com a duração)
- `docs/design.md` §5.8 e §9
- O código: `app/src/features/mover-tarefa/**`,
  `app/src/features/grade-horarios/ui/_BlocoTarefa.tsx`,
  `_TarefaDiaInteiro.tsx`, `_BlocoDoGrupo.tsx` e `_TarefaDoGrupo.tsx` (o
  `pointerdown`), `app/src/shared/config/constantes.ts`,
  `app/spec/e2e/suporte/arrastar.ts` e `celular.ts`,
  `app/spec/e2e/arrastar-tarefa.spec.ts`

## Você possui

`app/src/features/mover-tarefa/**`, o `pointerdown` dos blocos em
`grade-horarios/ui` (só o toque), `app/src/shared/config/constantes.ts`
(`TOQUE_LONGO_MS`, `BORDA_ROLAGEM_ARRASTE_PX`, `ROLAGEM_ARRASTE_PX_POR_S`),
`app/spec/e2e/suporte/toque.ts` (novo), `app/spec/e2e/arrastar-celular.spec.ts`
(novo). No `docs/design.md`: §5.8 e §9.

## A regra

- **Começar:** o `pointerdown` de ponteiro `touch` numa tarefa que se arrasta
  arma `TOQUE_LONGO_MS` (500 ms). Se o dedo anda `LIMIAR_ARRASTE_PX` antes,
  ou vem `pointercancel` (o navegador começou a rolar) ou `pointerup`, nada
  acontece: o toque simples continua abrindo os detalhes, e pressionar e
  soltar sem andar também não faz nada. Quando o tempo vence com o dedo
  parado, o arraste começa: o fantasma aparece sob o dedo, como no mouse
  (`aoComecar`), e dali em diante a página **não rola** com o dedo (um
  `touchmove` não passivo com `preventDefault`, só enquanto dura o arraste).
- **Andar e soltar:** como no mouse: o destino em passos de 15 min, a faixa
  "dia inteiro", o escopo na repetida, soltar fora cancela, o `click` que
  vem depois é engolido. `pointercancel` durante o arraste cancela e
  devolve a tarefa.
- **A rolagem automática:** com o dedo a menos de `BORDA_ROLAGEM_ARRASTE_PX`
  (48 px) da borda de cima ou de baixo do contêiner que rola, a grade rola
  naquela direção a `ROLAGEM_ARRASTE_PX_POR_S` (480 px/s), por
  `requestAnimationFrame`, enquanto o dedo fica ali, e o destino e o fantasma
  acompanham. O código é do arraste, então vale também para o mouse: isso
  fecha a parte "rolagem automática" da pendência da fase 14, e o handoff
  registra.
- **Não se arrastam no toque:** a manhã da que atravessa a meia-noite, o
  bloco agrupado (os dois já não se arrastam no mouse) e as linhas da folha
  do grupo (no largo, pelo mouse, continuam se arrastando).
- **O temporizador usa o relógio da página** (`setTimeout`), que o
  `page.clock` do E2E controla.

## Tarefas

0. **Primeiro, o risco**, como a fase 01 fez: num cenário mínimo com
   `test.use(CELULAR)`, dispare `Input.dispatchTouchEvent` do CDP
   (`touchStart`, `touchMove`, `touchEnd`) sobre um bloco e confira, por um
   ouvinte posto com `page.evaluate`, que o app recebe `pointerdown` com
   `pointerType === "touch"`; que um `setTimeout` da página dispara com
   `page.clock.runFor`; e que um `touchmove` não passivo com
   `preventDefault` impede a rolagem sob esse mesmo dedo. Registre os três
   resultados no handoff antes de escrever qualquer código de produto. Se
   algum falhar sem saída, pare: handoff com o que foi visto, e a fase volta
   ⛔ ao coordenador.
1. **O toque longo** em `_useArraste.ts` (e o `pointerdown` dos blocos que
   hoje ignoram o `touch`, da fase 41), com `TOQUE_LONGO_MS`.
2. **O `touchmove`** durante o arraste.
3. **A rolagem automática**, com as duas constantes.
4. **As que não se arrastam** no toque.
5. **E2E, `suporte/toque.ts`** (`segurarEArrastar(page, origem, destino)`,
   `tocarESegurar`, por CDP, andando o relógio para o toque longo) e
   `arrastar-celular.spec.ts` (`test.use(CELULAR)`, o relógio fixo, o
   usuário 1, restaurando a massa):
   - segurar e arrastar um bloco do Dia para outra hora: o bloco muda de
     hora, e recarregar a página mostra a mudança;
   - para a faixa "dia inteiro": a tarefa perde a hora;
   - soltar fora da grade (no cabeçalho) cancela;
   - uma ocorrência de série pergunta o escopo; "Esta tarefa" move só ela;
   - segurar sem andar e soltar não faz nada; o toque simples depois abre os
     detalhes;
   - enquanto o fantasma anda, a grade não rola com o dedo (o `scrollTop`
     não muda num `touchMove` longo fora das bordas);
   - com o dedo parado perto da borda de baixo, o `scrollTop` cresce e a
     tarefa é solta numa hora mais tarde que a visível no começo;
   - a manhã, o bloco agrupado e as linhas da folha do grupo não se arrastam
     no toque;
   - `arrastar-tarefa.spec.ts` (o mouse) continua sem mudar.
6. **Design:** §5.8 (o toque longo, a rolagem automática, o que não se
   arrasta no toque) e §9 (as três constantes).

## Critério de aceite

- O item 0 registrado no handoff, com os três resultados.
- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- Nenhum spec de hoje mudou de afirmação; o arraste do mouse é o mesmo.
- Nenhum número solto: as três constantes no design §9.

## Fora de escopo

- Arrastar as linhas da folha do grupo no toque.
- Vibração, animação de "levantar" o bloco, qualquer gesto além do toque
  longo.
- Esticar o bloco pela borda (decisão 18 da v2).

## Handoff — registre

- O item 0: o que o CDP entrega e o que o app vê.
- Como o toque longo e o `touchmove` estão ligados ao arraste do mouse.
- A rolagem automática: onde mora e o que vale para o mouse.
- Os cenários novos e o `toque.ts`.
