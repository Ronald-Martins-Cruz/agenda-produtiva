# Fase 15 — Desfazer na tela

- **Depende de:** 07, 14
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
- `docs/plano/v1/handoffs/01-riscos.md` seção **B** (temporizador com
  `clock.runFor`)
- `docs/plano/v1/handoffs/07-desfazer-api.md`
- `docs/plano/v1/handoffs/12-criar-detalhes.md` e `14-arrastar.md` (onde o
  `alteracaoId` é guardado)
- `docs/design.md` seção **5.9**

## Você possui

A feature de desfazer, os encaixes em excluir, concluir, desmarcar e mover,
`app/spec/e2e/**`

## Tarefas

1. **Aviso** no molde do Google: "Tarefa excluída", "Tarefa movida",
   "Tarefa concluída" ou "Tarefa marcada como não concluída", sempre com
   "Desfazer" e "×". Dura `DURACAO_AVISO_DESFAZER_MS`. Uma ação nova
   substitui o aviso.
   *(Emenda depois da fase 14.)* O mover já tem um aviso de falha no mesmo
   canto inferior esquerdo (`features/mover-tarefa/ui/_AvisoFalha.tsx`:
   `role="alert"`, "Não foi possível mover a tarefa." e "Fechar"). Não
   empilhe os dois: o aviso de desfazer e o de falha do mover ocupam o
   mesmo lugar, e um novo substitui o outro. Com dois `role="alert"` na
   tela, o `getByRole("alert")` dos specs quebra no modo estrito. O soltar
   do arraste acha o alvo por `document.elementsFromPoint`, então soltar
   sobre o aviso cai na zona de baixo; o aviso não precisa ser alvo nem
   bloquear o arraste. O mover registra o `alteracaoId` com a ação
   `"mover"`, antes do `recarregar` (handoff 14).
2. **Desfazer:** chama a API, recarrega a grade e a produtividade e fecha o
   aviso. Se a API recusar (409), mostra "Não foi possível desfazer" no
   lugar.
3. **Criar e editar não mostram desfazer** (design §5.9). *(Emenda depois
   da fase 07.)* Mas eles gravam alteração na API (handoff 07): depois de
   criar ou editar, o `alteracaoId` do aviso aberto deixa de ser o último, e
   o desfazer dele responderia 409. Por isso criar e editar **fecham o aviso
   aberto**, e a fase possui também esse encaixe nos dois. Teste: excluir,
   criar outra tarefa com o aviso na tela → o aviso some.
4. **E2E** com relógio fixo:
   - para cada uma das quatro ações, o aviso aparece e "Desfazer" devolve a
     grade e a produtividade ao estado anterior;
   - excluir uma série "todas" e desfazer traz a série com as conclusões;
   - o aviso some depois de 8 s (`clock.runFor`), e não antes;
   - duas ações seguidas: o aviso é o da segunda, e desfazer desfaz só ela;
   - **desfazer depois de navegar** *(emenda depois da fase 09)*: excluir
     uma tarefa, avançar com › para a semana seguinte e, com o aviso ainda
     na tela, clicar em "Desfazer" → a semana exibida continua com as suas
     tarefas (o `recarregar` busca o período visível na hora da chamada, não
     o da exclusão), e voltar com ‹ mostra a tarefa de volta. Afirme pelo
     pedido, não só pela tela: o `GET /ocorrencias` que vem depois do
     desfazer pede a semana exibida (`de=2026-10-11`, por `waitForRequest`),
     e as tarefas dela continuam visíveis depois da resposta. Um
     `toBeVisible()` logo depois do clique passaria mesmo com o defeito,
     porque a grade só esvaziava quando a resposta antiga chegava. Nenhum
     spec cobria isso antes: a fase 09 corrigiu o `recarregar` sem ter quem
     o chamasse.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.

## Fora de escopo

"Refazer" e desfazer edição.

## Handoff — registre

Os textos de cada aviso e como o `alteracaoId` circula.
