# Fase 22 — A tarefa ganha categoria, na API

- **Depende de:** 20 (o módulo de categorias e a coluna), 21 (os mesmos
  arquivos da tarefa)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** nenhuma (a coluna nula veio na `005`)
- **Entrega:** a API aceita, grava e devolve a categoria da tarefa, nas
  avulsas e nas séries, com os três escopos e o desfazer. Ela ainda é
  opcional: quem a torna obrigatória é a fase 27, junto com o campo na tela.

## Objetivo

Nas repetidas, a categoria funciona como o peso (escopo §1): faz parte da
série, pode mudar só numa ocorrência e segue os três escopos. Esta fase a leva
por todo o caminho da tarefa na API. Fica opcional porque o app ainda não a
manda, e nenhuma fase pode commitar com os E2E quebrados (decisões da
montagem). Mas a massa e os specs passam a pôr categoria em toda tarefa, para
a fase 27 só virar a chave.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md` e
  `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2/escopo.md` §1; `docs/plano/v2/decisoes.md` (a categoria
  arquivada, o desfazer com categoria excluída)
- `docs/plano/v2/handoffs/20-categorias-api.md` e `21-termino-api.md`
- `docs/plano/v1/handoffs/05-repetidas-escopos.md`, seção "Contratos para a
  próxima fase", e `07-desfazer-api.md`
- `docs/design.md` §2, §3.1, §5.9 e §8.3
- O código: `api/src/modulos/tarefa/**` e
  `api/src/modulos/alteracao/RepositorioAlteracaoEmBDR.ts`

## Você possui

`api/src/modulos/tarefa/**`, `api/spec/modulos/tarefa/**`,
`api/src/modulos/alteracao/**` e `api/spec/modulos/alteracao/**` (o desfazer
com categoria excluída), `api/spec/modulos/categoria/**` (excluir com tarefa
criada pela API), os specs que inserem tarefas, a massa `api/sql/teste/010-tarefas.sql`,
`020-series.sql`, `030-grade-horarios.sql` (e qualquer outra com tarefa),
`api/src/instanciador/Instanciador.ts`, `api/docs/openapi.yaml`, e no
`docs/design.md` os §2, §3.1 e §8.3 no que falam da categoria.

## A regra

- **`categoriaId`** no `POST` e no `PATCH`, opcional nesta fase. Ela tem de
  existir e ser do usuário; senão, 422.
- **Arquivada:** criar numa categoria arquivada, ou trocar para uma, é 409. A
  categoria que já é a da ocorrência editada (ou da série) continua valendo:
  mandar o `categoriaId` igual ao atual, ou não mandar, nunca é recusado por
  ela estar arquivada. "Esta e as seguintes" leva a categoria da série para a
  série nova, arquivada ou não.
- **Nas séries, como o peso:** a categoria é um campo da série e da ocorrência
  editada ("Esta tarefa"). Os três escopos a levam como levam o peso; com
  "Todas", as edições individuais são descartadas, como hoje.
- **Na resposta:** `categoriaId` em cada ocorrência do `GET /ocorrencias`, no
  `GET /tarefas/:id` e nas respostas das rotas que alteram. Nula só na tarefa
  que ainda não tem.
- **Desfazer:** a imagem do diário já leva a linha inteira, e a categoria
  volta junto. Desfazer uma alteração cuja imagem aponta para uma categoria que
  foi excluída depois responde 409, sem mudar nada, como o desfazer recusado de
  hoje (decisões da montagem).

## Tarefas

1. **A categoria na tarefa e na ocorrência**, da validação à resposta, pelos
   mesmos lugares do peso: `Tarefa`, `Ocorrencia`, `TarefaDto`, o validador,
   o repositório em BDR, a montagem das ocorrências e o `GestorTarefa`. A
   validação da existência e do arquivamento usa o repositório de categorias
   da fase 20 (handoff 20), e não uma consulta nova.
2. **Testes de exemplo:** criar com e sem categoria; a de outro usuário e a
   inexistente (422); a arquivada (409) e a arquivada que já é a da tarefa
   (aceita); mudar só numa ocorrência; "Esta e as seguintes" e "Todas" com
   categoria nova; a série nova de "Esta e as seguintes" com a categoria
   arquivada da série; a avulsa que vira série e a série que vira avulsa
   mantêm a categoria; mover não muda a categoria.
3. **Invariante** (`GestorTarefa.invariantes.spec.ts`): toda ocorrência
   devolvida de uma tarefa criada com categoria tem categoria, e ela é do
   usuário.
4. **Desfazer:** a categoria volta em criar, editar e excluir; o 409 da
   categoria excluída.
5. **Excluir categoria** (fase 20) com uma tarefa criada pela API, e com uma
   ocorrência editada para ela: recusado.
6. **Massa e specs com categoria em toda tarefa.** Toda tarefa da massa SQL
   ganha `categoria_id`, achado pelo usuário e pelo nome (handoff 20). Os
   specs que criam tarefas pela API ou pelo gestor passam uma categoria, de
   preferência por um auxiliar comum; os que inserem por SQL também. Na fase
   27, com a categoria obrigatória, nada disso pode quebrar. Liste no handoff
   os arquivos tocados.
7. **OpenAPI:** `categoriaId` nos corpos e nas respostas, com os erros.
8. **Design:** no §2, a linha da categoria na tabela da tarefa (ainda sem
   "obrigatória", que é da fase 27); no §3.1, a categoria entre os campos dos
   escopos e da edição "Esta tarefa"; no §8.3, o uso de `categoria_id`.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, com as invariantes.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app.
- Um `grep` por `insert into tarefa` e `insert into ocorrencia` editada em
  `api/sql/teste` e `api/spec` não acha nenhuma tarefa sem categoria.

## Fora de escopo

- A categoria obrigatória e a migração `007` (fase 27).
- Qualquer tela (fases 26 a 28).
- A soma por categoria (fase 29).

## Handoff — registre

- O `categoriaId` em cada rota, os erros e a regra da arquivada.
- O auxiliar dos specs que cria tarefa com categoria, e os arquivos que
  ganharam categoria.
- O que a fase 27 precisa mudar para torná-la obrigatória (o validador, os
  tipos que deixam de ser nulos).
