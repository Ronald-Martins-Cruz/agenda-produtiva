# Fase 47 — API do Agendamento e Ligação Tarefa-Item

- **Depende de:** 46
- **Orçamento:** ~170k · **Modelo:** opus
- **Migração:** —
- **Entrega:** agendamento de itens do backlog criando tarefas avulsas ligadas na agenda (`tarefa.item_backlog_id`). Apenas um agendamento pendente por vez. Sincronização automática do ciclo de vida: concluir a tarefa ligada conclui o item; desmarcar ou desfazer a conclusão o devolve ao quadro; "Não fiz" desvincula a pendência e registra a tentativa. Ações "Concluir" direto no item (criando tarefa concluída hoje) e "Não fiz e agendar de novo" para atrasadas. Histórico completo de agendamentos em `GET /backlog/itens/:id`.

## Objetivo

Implementar a ligação bidirecional entre itens do backlog e tarefas da agenda na API. Uma tarefa ligada comporta-se como qualquer tarefa na grade (conta na produtividade, possui hora, término, peso, etc.), mas não pode ter repetição e carrega a referência ao item do backlog. Concluir a tarefa conclui o item no quadro; desfazê-la o devolve. Esta fase entrega toda a inteligência e consistência desse vínculo na API.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.1/escopo.md` §1, §3, §4, §5 e §10 (decisões 3, 4, 6, 7, 18, 19, 20);
  `docs/plano/v3.1/decisoes.md` (integridade da ligação, histórico derivado, desfazer)
- `docs/plano/v3.1/handoffs/46-api-backlog.md` (o modelo e migração da fase 46)
- `docs/plano/v1/handoffs/02-tarefas-api.md` (o ciclo da tarefa);
  `07-desfazer-api.md` (o diário `alteracao`);
  `docs/plano/v2.1/handoffs/33-nao-fiz-api.md` (o estado "Não fiz")
- `docs/design.md` §2, §4.1, §5.6, §8.3 e §8.4
- O código: `api/src/modulos/backlog/**`, `api/src/modulos/tarefa/**`,
  `api/src/modulos/alteracao/**`, `api/docs/openapi.yaml`

## Você possui

- `api/src/modulos/backlog/**` (endpoints de agendamento, conclusão e detalhes)
- `api/src/modulos/tarefa/GestorTarefa.ts`, `RepositorioTarefaEmBDR.ts`, `Tarefa.ts`
- `api/src/modulos/alteracao/**` (suporte ao desfazer de conclusão direta e sincronização)
- `api/spec/modulos/backlog/**` e `api/spec/modulos/tarefa/**` (testes Vitest)
- `api/docs/openapi.yaml` (atualização dos novos endpoints e schemas)

## A regra

1. **Agendar Item do Backlog:**
   - `POST /backlog/itens/:id/agendar`: recebe `{ data: string, hora?: string, horaFim?: string, peso?: number, categoriaId?: number }`.
   - Valida que o item está no quadro (`situacao = 'quadro'`).
   - Valida que não existe agendamento pendente (`concluida_em is null and nao_feita_em is null`). Se existir, recusa com 409: "O item já possui uma tarefa agendada pendente."
   - Cria uma tarefa avulsa na agenda (`regra = null`, `item_backlog_id = id`). Os campos `titulo` e `descricao` vêm do item. `peso` e `categoriaId` usam os do item caso não sejam especificados na requisição.
   - Retorna a tarefa criada.

2. **Detalhes do Item e Histórico de Agendamentos:**
   - `GET /backlog/itens/:id`: retorna os dados do item mais:
     - `situacaoAgendamento`: 'sem_agenda' | 'agendado' | 'atrasado'.
     - `tarefaAgendada`: dados da tarefa pendente atual, se houver.
     - `historico`: lista de todas as tarefas associadas a esse `item_backlog_id` (ordenadas por `data desc, hora desc nulls last`), indicando para cada uma: `id`, `data`, `hora`, `horaFim`, `peso`, `situacao` ('agendada' | 'atrasada' | 'concluida' | 'nao_feita') e instantes (`concluidaEm`, `nao_feitaEm`).

3. **Ciclo de Vida Integrado:**
   - **Conclusão da tarefa ligada:** quando uma tarefa com `item_backlog_id` é concluída via `PUT /tarefas/:id/conclusao`:
     - O item de backlog correspondente passa para `situacao = 'concluido'` e `concluido_em = now()`.
   - **Desmarcar conclusão da tarefa ligada:** se a tarefa for reaberta (`concluida: false`):
     - O item de backlog volta para `situacao = 'quadro'` e `concluido_em = null`.
   - **"Não fiz" na tarefa ligada:** se a tarefa for marcada como "Não fiz" via `PUT /tarefas/:id/nao-feita`:
     - O item de backlog volta a `situacaoAgendamento = 'sem_agenda'` (o item permanece no quadro, permitindo novo agendamento, e a tentativa fica no histórico).
   - **Excluir tarefa ligada:** se a tarefa for excluída via `DELETE /tarefas/:id`:
     - A tarefa é apagada, e o item de backlog volta a não ter tarefa pendente. A tentativa é removida do histórico (excluir apaga).
   - **Desfazer no diário `alteracao`:** desfazer uma conclusão ou exclusão de tarefa ligada restaura simultaneamente a situação correspondente no item de backlog.

4. **Concluir Direto no Item:**
   - `POST /backlog/itens/:id/concluir`:
     - Se o item já tiver uma tarefa pendente agendada: conclui essa tarefa na data dela (`concluida_em = now()`), concluindo o item.
     - Se não tiver tarefa pendente: cria uma tarefa concluída hoje (data civil de hoje informada no header ou query), sem horário, com `concluida_em = now()`, ligada ao item, e marca o item como 'concluido'.
     - Registra a ação no diário `alteracao` e devolve `{ alteracaoId }`.

5. **"Não fiz e agendar de novo" (Reagendar Atrasada):**
   - `POST /backlog/itens/:id/reagendar-atrasada`:
     - Válido se o item possui uma tarefa ligada pendente atrasada (`data < hoje`).
     - Em uma única transação: marca a tarefa atrasada como "Não fiz" (`nao_feita_em = now()`) e cria uma nova tarefa avulsa ligada para a nova data/horário informados no corpo.

6. **Informações do Backlog na Tarefa:**
   - `GET /tarefas/:id` e as ocorrências em `GET /ocorrencias`: incluem `itemBacklogId` e, caso vinculado, `origemBacklog: { id: number, criadoEm: string }` para exibição na tela de detalhes da tarefa.
   - A edição da tarefa (`PUT /tarefas/:id`) recusa atribuição de regra de repetição se `item_backlog_id` estiver preenchido (422).

7. **O que a fase 46 deixou** *(Emenda depois da fase 46.)* O handoff da 46
   tem os detalhes. O que muda nesta fase:
   - O desfazer é a rota de sempre, `POST /alteracoes/:id/desfazer`.
   - O diário já guarda o item: a restauração de `itensBacklog` é um upsert
     (`on conflict (id) do update`) e roda antes das tarefas. Toda captura
     com `itensBacklog` guarda também as `ligacoesBacklog`
     (`{ tarefaId, itemBacklogId }`), e o desfazer religa as tarefas depois
     de restaurá-las. Na conclusão direta e na sincronização, guarde o item e
     a tarefa na mesma imagem, e o desfazer devolve os dois sem perder a
     ligação.
   - O upsert devolve o item **inteiro**, como estava na imagem. O `PATCH` do
     item não grava no diário, então uma edição feita entre o "Concluir"
     direto e o desfazer volta ao valor antigo. Na tarefa isso não acontece,
     porque toda edição dela grava uma alteração nova e impede o desfazer da
     anterior. Escolha se o item fica assim ou se o desfazer só devolve a
     situação e o `concluido_em`, e registre a escolha no handoff.
   - A restauração de **tarefas** ainda não trata `tarefa_item_backlog_fk`
     nem o índice `tarefa_item_backlog_pendente`, e hoje esses casos dão 500:
     a tarefa da imagem que aponta para um item que saiu dá 23503, e devolver
     uma tarefa pendente ligada a um item que já tem outra pendente dá 23505.
     Esta fase mapeia os dois para 409 (em `chaveVioladaPor`, no
     `RepositorioAlteracaoEmBDR.ts`), com teste.
   - `restaurar` recusa o item concluído com 409. Ele só tira itens de
     Descartados, e o concluído volta ao quadro pelo desmarcar e pelo desfazer
     desta fase. A restrição `item_backlog_concluido_coerente` exige
     `concluido_em` junto com a situação. Concluir não mexe na `ordem`, então
     voltar "no lugar em que estava" é só trocar a situação e o
     `concluido_em`.
   - Descartar já recusa o item com tarefa ligada pendente (409), pela
     `possuiTarefaPendente` do repositório do backlog.

## Cenários mínimos de teste (Vitest)

1. Agendar item cria tarefa avulsa ligada com dados corretos.
2. Tentativa de agendar item que já possui tarefa ligada pendente responde 409.
3. Concluir a tarefa ligada altera a situação do item para 'concluido'.
4. Desmarcar a conclusão da tarefa devolve o item para 'quadro'.
5. Marcar a tarefa ligada como "Não fiz" libera o item para novo agendamento e mantém a tentativa no histórico.
6. Ação "Concluir" direto no item cria tarefa concluída para hoje e gera `alteracaoId` funcional.
7. Desfazer da conclusão direta via `POST /alteracoes/:id/desfazer` apaga a tarefa criada e devolve o item ao quadro.
8. Reagendar atrasada marca a anterior como "Não fiz" e cria a nova tarefa ligada na mesma transação.
9. `GET /backlog/itens/:id` traz histórico completo ordenado com estados corretos.
10. Tarefa ligada a item recusa tentativa de adicionar repetição (RRULE).

## Não faça

- Não altere as telas do frontend nesta fase (fica para as fases 48 e 49).
- Não crie rotas de agendamento em lote.
- Não permita que um item concluído ou descartado seja agendado.

