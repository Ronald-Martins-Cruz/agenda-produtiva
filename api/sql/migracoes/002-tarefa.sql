-- Migracao 002: tarefa (design 8.3).
--
-- Uma linha e uma tarefa avulsa ou, a partir da fase 04, uma serie. `regra`
-- (RRULE) nasce aqui, nula: nula = avulsa. `concluida_em` so vale para avulsa;
-- a conclusao de cada ocorrencia de uma serie ficara na tabela `ocorrencia`.
-- Sem begin/commit: o migrador abre a transacao.

create table tarefa (
  id bigserial primary key,
  usuario_id bigint not null references usuario (id),
  titulo text not null,
  descricao text not null default '',
  data date not null,
  hora time,
  peso smallint not null default 5,
  regra text,
  concluida_em timestamp with time zone,
  criado_em timestamp with time zone not null default now(),
  atualizado_em timestamp with time zone not null default now(),
  constraint tarefa_titulo_nao_vazio check (length(trim(titulo)) > 0),
  constraint tarefa_peso_valido check (peso between 1 and 10)
);

-- Toda consulta filtra por dono e, na agenda, por intervalo de datas.
create index tarefa_usuario_data on tarefa (usuario_id, data);
