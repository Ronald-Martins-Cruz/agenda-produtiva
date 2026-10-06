# Fase 15 — Desfazer na tela 🖼️

- **Depende de:** 07, 14 · **Prints:** `escuro-desfazer`
- **Orçamento:** ~100k · **Modelo:** sonnet
- **Entrega:** depois de excluir, mover, concluir ou desmarcar, o aviso
  "… · Desfazer" aparece por 8 s, e "Desfazer" volta tudo como estava

## Objetivo

O aviso do canto inferior esquerdo do Google. A API já sabe desfazer (fase
07). O app só mostra o aviso certo, guarda o `alteracaoId` da última
alteração e chama `POST /alteracoes/:id/desfazer`.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `shadcn/SKILL.md` (toast ou sonner)
- `docs/plano/handoffs/01-riscos.md` seção **B** (temporizador com
  `clock.runFor`)
- `docs/plano/handoffs/07-desfazer-api.md`
- `docs/plano/handoffs/12-criar-detalhes.md` e `14-arrastar.md` (onde o
  `alteracaoId` é guardado)
- `docs/design.md` seção **5.9**
- os prints listados no topo

## Você possui

A feature de desfazer, os encaixes em excluir, concluir, desmarcar e mover,
`app/spec/e2e/**`, `app/spec/prints/**`

## Tarefas

1. **Aviso** fiel ao `escuro-desfazer`: "Tarefa excluída", "Tarefa movida",
   "Tarefa concluída" ou "Tarefa marcada como não concluída", sempre com
   "Desfazer" e "×". Dura `DURACAO_AVISO_DESFAZER_MS`. Uma ação nova
   substitui o aviso.
2. **Desfazer:** chama a API, recarrega a grade e a produtividade e fecha o
   aviso. Se a API recusar (409), mostra "Não foi possível desfazer" no
   lugar.
3. **Criar e editar não mostram desfazer** (design §5.9).
4. **E2E** com relógio fixo:
   - para cada uma das quatro ações, o aviso aparece e "Desfazer" devolve a
     grade e a produtividade ao estado anterior;
   - excluir uma série "todas" e desfazer traz a série com as conclusões;
   - o aviso some depois de 8 s (`clock.runFor`), e não antes;
   - duas ações seguidas: o aviso é o da segunda, e desfazer desfaz só ela.
5. **Prints** do aviso, nos dois temas.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.

## Fora de escopo

"Refazer" e desfazer edição.

## Handoff — registre

Os textos de cada aviso, como o `alteracaoId` circula e as diferenças
aceitas.
