-- Migracao 004: alteracao (design 8.3), o diario do desfazer (design 5.9).
--
-- Cada operacao que altera tarefas grava aqui, na mesma transacao, a imagem
-- anterior das linhas que tocou e os ids das tarefas que criou. Desfazer
-- restaura essa imagem, com os mesmos ids. So a ultima alteracao do usuario,
-- ainda nao desfeita, pode ser desfeita; a API poda as mais antigas
-- (ALTERACOES_GUARDADAS por usuario).
--
-- `antes` (jsonb):
--   tarefas      linhas inteiras de `tarefa` (to_jsonb), como estavam;
--   ocorrencias  linhas de `ocorrencia` dessas tarefas e das chaves abaixo;
--   chaves       [{ tarefaId, dataOriginal }]: linhas de `ocorrencia` tocadas
--                uma a uma (a conclusao e a edicao "esta"), existindo ou nao;
--   criadas      ids das tarefas que a operacao criou.
-- Sem begin/commit: o migrador abre a transacao.

create table alteracao (
  id bigserial primary key,
  -- O diario nao segura o usuario: apagar o usuario apaga o diario dele.
  usuario_id bigint not null references usuario (id) on delete cascade,
  criada_em timestamp with time zone not null,
  desfeita_em timestamp with time zone,
  antes jsonb not null
);

-- A ultima alteracao do usuario e a poda andam por (usuario_id, id).
create index alteracao_usuario_id on alteracao (usuario_id, id);
