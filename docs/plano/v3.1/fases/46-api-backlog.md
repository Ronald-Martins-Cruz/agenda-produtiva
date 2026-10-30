# Fase 46 — API do Backlog: modelo, migração e CRUD

- **Depende de:** — (a v3.0 e seus ajustes estão na `main`; primeira fase da v3.1)
- **Orçamento:** ~170k · **Modelo:** opus
- **Migração:** `011`
- **Entrega:** a migração `011` cria a tabela `item_backlog` e adiciona `tarefa.item_backlog_id`. O módulo `api/src/modulos/backlog/` implementa entidade, repositório, validação e gestor com listagem agrupada por categoria, criação, edição, reordenação, descarte, restauração e exclusão com suporte a desfazer (`alteracao`). Categorias não podem ser excluídas se possuírem itens de backlog.

## Objetivo

Dar suporte de persistência e regras de domínio para os itens do backlog na API. Um item de backlog existe de forma independente de qualquer tarefa, possui título, descrição, peso (1 a 10, padrão 5), categoria ou subcategoria, ordem manual, instante carimbado de entrada (`criado_em`) e situação ('quadro', 'concluido', 'descartado'). Esta fase fornece todas as rotas e regras do item em si (CRUD, ordenação e descarte). O agendamento e ligação com tarefas virão na fase 47.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.1/escopo.md` §1, §2, §3, §5, §9 e §10 (decisões 1, 2, 8, 9, 10, 14, 15, 16, 21);
  `docs/plano/v3.1/decisoes.md` (a migração `011`, histórico, regras de categoria, desfazer)
- `docs/plano/v2/handoffs/20-categoria-api.md` (o modelo de categoria e árvore);
  `docs/plano/v1/handoffs/07-desfazer-api.md` (o diário `alteracao` e restauração)
- `docs/design.md` §2, §5.10, §8.3, §8.4 e §9
- O código: `api/src/modulos/categoria/**`, `api/src/modulos/alteracao/**`,
  `api/src/modulos/tarefa/**`, `api/sql/migracoes/**`, `api/docs/openapi.yaml`

## Você possui

- `api/sql/migracoes/011-backlog.sql` (novo)
- `api/src/modulos/backlog/**` (novo módulo: `ItemBacklog.ts`, `RepositorioItemBacklog.ts`, `RepositorioItemBacklogEmBDR.ts`, `GestorBacklog.ts`, `BacklogControlador.ts`, `ValidadorBacklog.ts`, `ItemBacklogDto.ts`)
- `api/spec/modulos/backlog/**` (novos testes unitários e de integração Vitest)
- `api/src/modulos/categoria/GestorCategoria.ts` e `RepositorioCategoriaEmBDR.ts` (checagem de itens na exclusão)
- `api/src/modulos/alteracao/RepositorioAlteracaoEmBDR.ts` (captura e restauração de `itensBacklog`)
- `api/src/instanciador/Instanciador.ts`, `api/src/rotas/registrarRotas.ts`
- `api/docs/openapi.yaml` (sobe versão para `0.13.0` e documenta as rotas de backlog)

## A regra

1. **Migração `011-backlog.sql`:**
   - Cria tabela `item_backlog`:
     - `id bigserial primary key`
     - `usuario_id bigint not null references usuario(id) on delete cascade`
     - `titulo text not null` (check não vazio com trim)
     - `descricao text not null default ''`
     - `peso smallint not null default 5` (check 1 a 10)
     - `categoria_id bigint not null references categoria(id) on delete restrict`
     - `ordem integer not null`
     - `situacao text not null default 'quadro'` (check em 'quadro', 'concluido', 'descartado')
     - `descartado_em timestamp with time zone` (coerente com a situação 'descartado')
     - `concluido_em timestamp with time zone` (coerente com a situação 'concluido')
     - `criado_em timestamp with time zone not null default now()`
     - `atualizado_em timestamp with time zone not null default now()`
   - Altera tabela `tarefa`:
     - Adiciona `item_backlog_id bigint references item_backlog(id) on delete set null`
     - Check: `constraint tarefa_do_backlog_sem_repeticao check (item_backlog_id is null or regra is null)`
     - Índice único parcial: `create unique index tarefa_item_backlog_pendente on tarefa (item_backlog_id) where item_backlog_id is not null and concluida_em is null and nao_feita_em is null;`
     - Índice `tarefa_item_backlog` em `(item_backlog_id)`.

2. **Endpoints do Backlog:**
   - `GET /backlog`: devolve para cada categoria ativa (na ordem da árvore) o cabeçalho (`id`, `nome`, `cor`, `totalItens`, `somaPesos`), a lista de itens ativos (`situacao = 'quadro'`) ordenados por `ordem asc`, a contagem `concluidosCount` e `descartadosCount`, e separadamente os itens arquivados/concluídos e descartados quando solicitados por query param.
   - `POST /backlog/itens`: cria item. Recebe `{ titulo, descricao?, peso?, categoriaId }`. O peso padrão é 5. A ordem calculada é a última da categoria (`max(ordem) + 1` ou 0). A situação inicial é sempre `'quadro'`.
   - `PATCH /backlog/itens/:id`: atualiza campos editáveis (`titulo`, `descricao`, `peso`, `categoriaId`).
   - `POST /backlog/reordenar`: recebe `{ itens: [{ id: number, categoriaId: number, ordem: number }] }`. Atualiza em transação a ordem e categoria dos itens movimentados.
   - `POST /backlog/itens/:id/descartar`: marca `situacao = 'descartado'` e `descartado_em = now()`. Se o item tiver tarefa ligada pendente, recusa com 409 (conflito: "O item possui tarefa agendada pendente"). Não tem desfazer (restaurar é o caminho inverso).
   - `POST /backlog/itens/:id/restaurar`: devolve o item a `situacao = 'quadro'`, `descartado_em = null`, posicionando-o no final da lista da categoria.
   - `DELETE /backlog/itens/:id`: remove o item e grava no diário `alteracao` (`itensBacklog`). Retorna `{ alteracaoId }`. Se houver tarefas vinculadas no passado, a chave estrangeira vira `null` automaticamente.

3. **Desfazer no diário `alteracao`:**
   - A exclusão de um item de backlog registra sua linha anterior em `alteracao.antes.itensBacklog`.
   - Desfazer restaura a linha de `item_backlog` com o id original, data de criação e ordem.

4. **Integridade de Categorias:**
   - `GestorCategoria.excluir`: além de verificar se a categoria tem tarefas, verifica se tem linhas em `item_backlog` (ativas, concluídas ou descartadas). Se tiver, lança exceção correspondente a 409: "Não é possível excluir uma categoria com itens no backlog."

## Cenários mínimos de teste (Vitest)

1. Criação de item com campos padrão (peso 5, situação quadro, carimbo `criado_em`).
2. Listagem `/backlog` retornando as categorias ativas com itens ordenados, `totalItens` e `somaPesos` corretos.
3. Atualização de campos do item e movimentação de categoria.
4. Reordenação de múltiplos itens na mesma lista e entre listas.
5. Descarte de item e restauração para o fim da lista.
6. Exclusão de item de backlog, retorno do `alteracaoId` e sucesso no endpoint de desfazer (`POST /alteracoes/desfazer`).
7. Tentativa de exclusão de categoria com itens de backlog resulta em erro 409.
8. Tentativa de descarte de item com tarefa ligada pendente é recusada.

## Não faça

- Não implemente o fluxo de criação de tarefas ligadas nesta fase (fica para a fase 47).
- Não modifique a interface web do app (fica para as fases 48 em diante).
- Não altere o cálculo de produtividade nem de análise: itens de backlog nunca contam nesses cálculos.

