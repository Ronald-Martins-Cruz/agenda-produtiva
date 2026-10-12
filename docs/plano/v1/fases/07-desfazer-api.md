# Fase 07 — Desfazer na API

- **Depende de:** 05
- **Orçamento:** ~130k · **Modelo:** opus
- **Entrega:** toda alteração de tarefa pode ser desfeita, voltando o banco
  exatamente ao estado anterior, inclusive nos escopos de repetida

## Objetivo

O "Desfazer" do aviso (design §5.9). Um só mecanismo serve para todas as
operações. Cada alteração grava, na mesma transação, a **imagem anterior** de
cada linha que toca e os ids que criou. Desfazer restaura isso. A operação
mais difícil de desfazer, a divisão de série do "esta e as seguintes", deixa
de ser um caso especial.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `api/.agents/skills/atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v1/handoffs/04-repetidas-basico.md`
- `docs/plano/v1/handoffs/05-repetidas-escopos.md`
- `docs/design.md` seções **5.9** e **8.3**

## Você possui

`api/sql/migracoes/004-alteracao.sql`, `api/src/modulos/alteracao/**`,
`api/spec/modulos/alteracao/**`, `api/src/modulos/tarefa/**` (só para gravar o
diário em cada operação), rotas, instanciador, `api/docs/openapi.yaml`

## Tarefas

1. **Migração 004:** tabela `alteracao` do design §8.3.
2. **Diário:** um registrador que cada operação de `tarefa` chama dentro da
   própria transação. Ele recebe as linhas de `tarefa` e `ocorrencia` antes
   da mudança e os ids criados. Toda rota que altera passa a responder o
   `alteracaoId` real: criar, editar, mover, concluir, desmarcar e excluir,
   em todos os escopos. *(Emenda depois da fase 02.)* O `DELETE
   /tarefas/:id`, que até aqui responde 204 sem corpo, passa a **200 com
   `{ alteracaoId }`**. As outras rotas que alteram já respondem
   `{ tarefa, alteracaoId: null }` (handoff 02); basta preencher o id.
3. **`POST /alteracoes/:id/desfazer`:** numa transação, apaga as linhas
   criadas e restaura as imagens anteriores, com os mesmos ids. Regras:
   - só a **última** alteração do usuário, ainda não desfeita → 200;
   - outra alteração, já desfeita ou de outro usuário → 409 ou 404, sem
     mexer em nada;
   - desfazer não gera alteração nova (não existe "refazer").
4. **Poda:** ao gravar, apague as alterações do usuário além das
   `ALTERACOES_GUARDADAS` mais recentes.
5. **Testes:** para cada tipo de operação e escopo, o estado (`GET
   /ocorrencias` num intervalo largo, `GET /tarefas/:id` e as linhas cruas)
   depois de alterar e desfazer é **igual** ao de antes. Inclua uma
   sequência aleatória com semente fixa: em cada passo, aplicar uma operação
   e desfazê-la devolve o mesmo retrato.
   *(Emenda depois da fase 04.)* Inclua a exclusão "esta" ou "seguintes"
   que apaga a série inteira por deixá-la sem ocorrência visível (design
   §3.1): desfazer devolve a série e todas as linhas de `ocorrencia`, com
   os mesmos ids.
6. **OpenAPI.**

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam.
- Desfazer "esta e as seguintes" restaura a série original inteira e apaga a
  série nova.
- Desfazer uma exclusão "todas" devolve a série com as conclusões e as
  exceções, com os mesmos ids.
- O coordenador aplica a 004 no banco de desenvolvimento, ao integrar a
  fase. *(Corrigido durante a fase 07: a vaga não alcança esse banco.)*

## Fora de escopo

O aviso na tela (fase 15).

## Handoff — registre

O formato do `alteracaoId` em cada resposta, os códigos de erro do desfazer,
como uma operação nova registra o diário (para quem acrescentar operação
depois), e o retrato usado nos testes.
