# Fase 50 — Arrastar cartões no desktop

- **Depende de:** 48 (pode rodar ao lado da 49 em vaga paralela)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** arraste com mouse no desktop (>= 1024 px) para reordenar cartões dentro da mesma coluna e mover cartões entre colunas de categorias diferentes. Ao soltar em outra coluna, o item adota a nova categoria e tem sua subcategoria limpa. Indicador visual do ponto de inserção e cartão fantasma durante o movimento. Chamada automática a `POST /backlog/reordenar` ao soltar. Sem mecanismo de desfazer: voltar é arrastar de volta.

## Objetivo

Dar ao quadro do Backlog o comportamento dinâmico estilo Trello no desktop. O usuário organiza livremente a prioridade dos seus itens arrastando-os para cima ou para baixo em uma lista, ou troca de categoria levando o cartão para outra lista. O gesto é direto, natural e com feedback visual instantâneo.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md`, `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.1/escopo.md` §2, §3 e §10 (decisões 9, 15);
  `docs/plano/v3.1/decisoes.md` (arraste desktop vs celular, sem desfazer)
- `docs/plano/v3.1/handoffs/48-casca-e-quadro.md` (o quadro e os cartões)
- `docs/plano/v1/handoffs/14-arrastar.md` (a mecânica de arraste e fantasma na grade)
- `docs/design.md` §5.8 e §5.10
- O código: `app/src/features/quadro-backlog/**`, `app/src/features/mover-tarefa/**`
  (como referência de tratamento de ponteiro de mouse e ghost)

## Você possui

- `app/src/features/quadro-backlog/ui/_useArrasteCartao.ts` (ou hook similar de manipulação de drag do mouse)
- `app/src/features/quadro-backlog/ui/_CartaoFantasma.tsx` e indicadores de queda
- `app/spec/e2e/suporte/Backlog.ts`
- `app/spec/e2e/backlog-arraste-desktop.spec.ts` (novo spec E2E)

## A regra

1. **Início do Arraste:**
   - Inicia com `pointerdown` seguido de deslocamento que ultrapasse o limiar (`LIMIAR_ARRASTE_PX` = 5 px) usando o botão principal do mouse (`pointerType === "mouse"`).
   - O cartão original ganha opacidade reduzida enquanto um fantasma (`_CartaoFantasma`) acompanha as coordenadas do cursor.
   - O ponteiro ganha classe visual de `cursor-grabbing`.

2. **Reordenação dentro da mesma lista:**
   - Ao mover o cursor sobre outros cartões da mesma coluna, uma linha ou espaço indicador de queda sinaliza a nova posição pretendida.
   - Ao soltar (`pointerup`): o cartão assume a nova ordem na lista e dispara `POST /backlog/reordenar` com o array dos itens afetados e suas ordens atualizadas.

3. **Movimentação entre colunas (troca de categoria):**
   - Ao arrastar o cartão para a área de outra coluna de categoria:
     - A coluna receptora destaca visualmente o ponto de inserção.
     - Ao soltar: o item passa a pertencer à nova categoria principal da coluna receptora; caso possuísse uma subcategoria na categoria antiga, ela é removida (`subcategoria = null`), em conformidade com o escopo §3.
     - Os contadores de total de itens e soma de pesos de ambas as colunas são recalculados imediatamente na tela.
     - Dispara `POST /backlog/reordenar` gravando a nova categoria e ordens.

4. **Tratamento de Cancelamento:**
   - Tecla Esc ou `pointercancel` cancela o arraste e restaura o cartão para sua posição original sem disparar chamadas de rede.

## Cenários mínimos de teste (Playwright E2E)

1. Arrastar o primeiro cartão de uma coluna para a terceira posição da mesma coluna e verificar que a ordem persiste após recarregar a página.
2. Arrastar um cartão de uma categoria (ex.: Carreira › Concursos) para outra coluna (ex.: Saúde) e verificar:
   - Que a etiqueta de subcategoria foi removida.
   - Que o item agora reside na coluna Saúde.
   - Que os cabeçalhos de Carreira e Saúde atualizaram as contagens e pesos.
3. Iniciar o arraste de um cartão, pressionar Esc e confirmar que o cartão permanece na posição inicial.
4. Garantir que o clique simples sem arraste continua abrindo os detalhes do item (testado em conjunto com a 49).

## Não faça

- Não utilize bibliotecas pesadas externas de drag-and-drop se a infraestrutura nativa ou os hooks existentes de `mover-tarefa` puderem ser aproveitados.
- Não crie banner de desfazer para reordenação ou troca de categoria (arrasta-se de volta).
- Não afete a exibição em dispositivos móveis ou toque (tratados especificamente na fase 51).

