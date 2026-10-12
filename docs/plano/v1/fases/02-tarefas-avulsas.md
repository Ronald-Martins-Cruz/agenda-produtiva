# Fase 02 — Tarefas avulsas na API

- **Depende de:** 00
- **Orçamento:** ~130k · **Modelo:** sonnet
- **Entrega:** criar, ler, editar, concluir e excluir tarefa sem repetição
  pela API, com cada usuário enxergando só as suas

## Objetivo

O primeiro domínio de verdade, ainda sem repetição. A forma da **ocorrência**
que `GET /ocorrencias` devolve nasce aqui já definitiva: as fases 04 a 06 e
todo o app dependem dela. Uma avulsa é uma ocorrência com `dataOriginal`
nula.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md` (inteira)
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `api/.agents/skills/atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v1/handoffs/00-fundacao.md`
- `docs/design.md` seções **2**, **7**, **8.2** a **8.4** e **9**

## Você possui

`api/sql/migracoes/002-tarefa.sql`, `api/src/modulos/tarefa/**`,
`api/spec/modulos/tarefa/**`, `api/sql/teste/` (arquivos de tarefas e o
`truncate` do 001), `api/src/rotas/registrarRotas.ts` (rotas de tarefa),
`api/src/instanciador/Instanciador.ts` (fiação), `api/docs/openapi.yaml`

## Tarefas

1. **Migração 002:** tabela `tarefa` do design §8.3, já com `regra` (nula
   nesta fase), checks de peso (1 a 10) e de título não vazio, índice por
   `(usuario_id, data)`.
2. **Rotas**, todas com o autenticador:
   - `POST /tarefas` → 201 com a tarefa e o `alteracaoId: null` (o desfazer
     vem na fase 07; o campo já existe).
   - `GET /tarefas/:id`.
   - `PATCH /tarefas/:id` (parcial: qualquer subconjunto dos campos).
   - `DELETE /tarefas/:id` → 204.
   - `PUT /tarefas/:id/conclusao` com `{ concluida: boolean }`. É
     idempotente. Concluir grava `concluida_em` pelo relógio (módulo
     `relogio`, como a skill manda). Desmarcar zera.
   - `GET /ocorrencias?de&ate` → lista de
     `{ tarefaId, dataOriginal: null, data, hora, titulo, descricao, peso,
     concluida, repetida: false }`, ordenada por data, hora (nula primeiro),
     título e id.
3. **Validação (zod):** título (trim, 1 a `TITULO_MAXIMO`); descrição (até
   `DESCRICAO_MAXIMA`, padrão `""`); data válida pelo `DataCivil`; hora
   `HH:mm` ou `null`; peso inteiro de `PESO_MINIMO` a `PESO_MAXIMO`, padrão
   `PESO_PADRAO`; `de ≤ ate` e no máximo `PERIODO_MAXIMO_DIAS` de distância.
   Um campo `repeticao` presente → 422 "repetição ainda não suportada" (a
   fase 04 troca isso).
4. **Dono:** toda consulta filtra por `usuario_id`. Tarefa de outro usuário
   responde 404, igual a uma que não existe.
5. **Massa de teste** (`api/sql/teste/`), ancorada em outubro de 2026, para o
   usuário 1. Monte já o exemplo do design §4.1 (A a F, semana de 04 a
   10/10/2026, com as concluídas), mais algumas tarefas espalhadas pelo mês e
   uma tarefa do usuário 2, para o teste de isolamento. Ids explícitos e
   `setval`, como a skill manda.
6. **OpenAPI** atualizado, pela skill.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha de cada comportamento registrada no
  handoff.
- `pnpm -C api check:static` e `pnpm -C api test` passam.
- `2026-02-30`, `24:00`, peso 0, peso 11, título só com espaços e `de > ate`
  respondem 422.
- O usuário 1 não lê, não edita, não conclui e não exclui a tarefa do usuário
  2 (404 em todos).
- `GET /ocorrencias` de 01/10 a 31/10 devolve as tarefas da massa na ordem
  definida.
- O subcoordenador aplica a 002 no banco de desenvolvimento.

## Fora de escopo

Repetição, produtividade e o diário do desfazer.

## Handoff — registre

A forma exata de cada resposta e de cada erro, os códigos HTTP, os ids e as
datas da massa (com o exemplo do §4.1 identificado), e onde ficou o
validador, para a fase 04 estender.
