# Fase 49 — Detalhes do item, agendamento e ciclo de vida na tela

- **Depende de:** 47, 48
- **Orçamento:** ~180k · **Modelo:** opus
- **Entrega:** clique no cartão do backlog abre o diálogo de detalhes com edição de título, descrição, peso e categoria/subcategoria, exibição do instante de entrada ("Entrou em 12/10/2026 (há 17 dias)"), histórico cronológico de agendamentos e ações completas: Agendar, "Não fiz e agendar de novo" (para atrasadas), Concluir (com aviso de desfazer), Descartar, Restaurar e Excluir (com aviso de desfazer). Na tela da Agenda, a tarefa ligada exibe a indicação "Do backlog · entrou em..." em seus detalhes, e a tela de edição omite opções de repetição para ela.

## Objetivo

Integrar a tela do Backlog com as regras de agendamento e ciclo de vida implementadas na API pela fase 47. O usuário pode agora gerenciar o ciclo completo do item: agendá-lo para uma data na grade, visualizá-lo agendado, acompanhá-lo caso fique atrasado, reagendá-lo ou concluí-lo diretamente pelo quadro com suporte total a desfazer.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.1/escopo.md` §3, §4, §5 e §10 (decisões 3, 4, 5, 6, 7, 8, 18, 19, 20);
  `docs/plano/v3.1/decisoes.md` (diálogo de detalhes, ciclo de vida e aviso de desfazer)
- `docs/plano/v3.1/handoffs/47-api-agendamento.md` (contratos de agendar, concluir e histórico)
- `docs/plano/v3.1/handoffs/48-casca-e-quadro.md` (o quadro e componentes de cartão)
- `docs/plano/v1/handoffs/09-detalhes-tarefa.md` e `15-desfazer-tela.md` (diálogo de detalhes e aviso de desfazer);
  `docs/plano/v2.1/handoffs/34-nao-fiz-tela.md` (o estado visual "Não fiz")
- `docs/design.md` §5.5, §5.6, §5.9 e §5.10
- O código: `app/src/features/quadro-backlog/**`, `app/src/features/detalhes-tarefa/**`,
  `app/src/features/editar-tarefa/**`, `app/src/entities/backlog/**`,
  `app/src/entities/tarefa/**`, `app/src/features/aviso-desfazer/**`

## Você possui

- `app/src/features/detalhes-item-backlog/**` (novo diálogo de detalhes e formulário de agendamento)
- `app/src/features/quadro-backlog/**` (gatilhos de clique no cartão e atualização reativa)
- `app/src/features/detalhes-tarefa/ui/**` (inserção do texto "Do backlog · entrou em...")
- `app/src/features/editar-tarefa/ui/**` (bloqueio de repetição em tarefa originada do backlog)
- `app/spec/e2e/suporte/Backlog.ts` e `DetalhesTarefa.ts`
- `app/spec/e2e/backlog-ciclo-vida.spec.ts` (novo spec E2E)

## A regra

1. **Diálogo de Detalhes do Item de Backlog:**
   - Clicar no cartão de um item abre o diálogo de detalhes (`Dialog` do shadcn/radix no desktop).
   - **Campos editáveis:** título, descrição, seletor de peso (1 a 10) e seletor de categoria / subcategoria da árvore ativa. Salvar envia `PATCH /backlog/itens/:id`.
   - **Informação de entrada:** texto legível "Entrou em DD/MM/AAAA (há N dias)" com base no `criadoEm`.
   - **Histórico de agendamentos:** lista visual das tarefas já vinculadas, ordenadas das mais recentes para as mais antigas:
     - Exemplo: "qui, 31/10 · 14:00 às 15:30 · agendado"
     - Exemplo: "seg, 26/10 · Não fiz"
     - Exemplo: "sex, 23/10 · concluído"
   - Se houver tarefa ligada pendente, o item traz botão direto para "Ver na agenda" (navega até a data da tarefa).

2. **Ação "Agendar":**
   - Disponível quando o item não tem tarefa pendente.
   - Abre formulário com: Data (obrigatória), Início e Término (opcionais, com os mesmos seletores e validações do popover rápido de tarefa).
   - Ao confirmar, envia `POST /backlog/itens/:id/agendar`. O item atualiza sua marca para "agendado" e fecha o modal. A tarefa criada passa a ser visível na grade da Agenda.

3. **Ação "Não fiz e agendar de novo":**
   - Disponível quando o item possui tarefa ligada atrasada (`data < hoje` pendente).
   - Marca a tarefa anterior como "Não fiz" e abre o formulário de Agendar para a nova data em um fluxo unificado (`POST /backlog/itens/:id/reagendar-atrasada`).

4. **Ação "Concluir" direto:**
   - Botão "Concluir" no diálogo de detalhes do item.
   - Envia `POST /backlog/itens/:id/concluir`.
   - O item é movido para a seção "Concluídos" da categoria.
   - Dispara o aviso flutuante de desfazer ("Item concluído · Desfazer"). Clicar em "Desfazer" restaura o item e apaga a tarefa criada.

5. **Ações "Descartar", "Restaurar" e "Excluir":**
   - "Descartar": desativa o item e move para "Descartados". Fica desabilitado ou exibe aviso se houver tarefa ligada pendente.
   - "Restaurar": no item descartado, devolve-o para o final da lista ativa no quadro.
   - "Excluir": pede confirmação; remove o item (`DELETE /backlog/itens/:id`) e exibe o aviso de desfazer ("Item excluído · Desfazer").

6. **Integração com a Tarefa na Agenda:**
   - Nos detalhes da tarefa (`features/detalhes-tarefa`): se a tarefa tiver `origemBacklog`, exibe linha informativa com ícone discreto: "Do backlog · entrou em DD/MM/AAAA".
   - Na página de edição completa (`RotaEditarTarefa`): se a tarefa tiver origem no backlog, a seção de repetição é escondida ou bloqueada com aviso ("Tarefas do backlog não se repetem").
   - Ao concluir uma tarefa na grade da Agenda ou no alternador de situação, o item vinculado no Backlog passa automaticamente para concluído.

## Cenários mínimos de teste (Playwright E2E)

1. Abrir os detalhes de um item, editar o título e peso, salvar e conferir a atualização no cartão.
2. Agendar um item para uma data futura e verificar que o cartão exibe a marca "qui, 31/10" e o botão "Agendar" fica desabilitado.
3. Navegar até a Agenda na data agendada, verificar a presença da tarefa com o texto "Do backlog · entrou em..." nos seus detalhes.
4. Concluir a tarefa ligada na Agenda e conferir que o item foi transferido para a seção "Concluídos" no Backlog.
5. Desfazer a conclusão da tarefa na Agenda e conferir que o item retorna para a lista ativa do Backlog.
6. Em um item com tarefa atrasada, executar "Não fiz e agendar de novo", conferindo que a anterior vira "Não fiz" no histórico e a nova fica agendada.
7. Concluir um item direto pelos detalhes do backlog, acionar "Desfazer" na barra de avisos e confirmar que o item volta para o quadro.
8. Excluir um item, acionar "Desfazer" e confirmar a recomposição do item no quadro.

## Não faça

- Não adicione gestos de arrastar para a grade da Agenda (fora de escopo: agendamento é feito exclusivamente pelo diálogo).
- Não permita selecionar repetição para tarefas ligadas ao backlog.
- Não altere as rotinas de cálculo de produtividade da Agenda.

