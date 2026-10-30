-- Migracao 011: backlog (escopo v3.1 1 e 9; decisao 1).
--
-- Tabela `item_backlog` para itens independentes de tarefas, com ordem manual
-- por categoria, situacao ('quadro', 'concluido', 'descartado') e instantes de
-- criacao e descarte/conclusao. A tabela `tarefa` recebe a coluna opcional
-- `item_backlog_id`, sem repeticao e com no maximo um agendamento pendente
-- por item.
-- Sem begin/commit: o migrador abre a transacao.

create table item_backlog (
  id bigserial primary key,
  usuario_id bigint not null references usuario (id) on delete cascade,
  titulo text not null,
  descricao text not null default '',
  peso smallint not null default 5,
  categoria_id bigint not null constraint item_backlog_categoria_fk references categoria (id) on delete restrict,
  ordem integer not null,
  situacao text not null default 'quadro',
  descartado_em timestamp with time zone,
  concluido_em timestamp with time zone,
  criado_em timestamp with time zone not null default now(),
  atualizado_em timestamp with time zone not null default now(),
  constraint item_backlog_titulo_nao_vazio check (length(trim(titulo)) > 0),
  constraint item_backlog_peso_valido check (peso between 1 and 10),
  constraint item_backlog_situacao_valida check (situacao in ('quadro', 'concluido', 'descartado')),
  constraint item_backlog_descartado_coerente check (
    (situacao = 'descartado' and descartado_em is not null) or
    (situacao <> 'descartado' and descartado_em is null)
  ),
  constraint item_backlog_concluido_coerente check (
    (situacao = 'concluido' and concluido_em is not null) or
    (situacao <> 'concluido' and concluido_em is null)
  )
);

create index item_backlog_usuario_categoria on item_backlog (usuario_id, categoria_id);
create index item_backlog_categoria on item_backlog (categoria_id);

alter table tarefa
  add column item_backlog_id bigint
    constraint tarefa_item_backlog_fk references item_backlog (id) on delete set null,
  add constraint tarefa_do_backlog_sem_repeticao check (
    item_backlog_id is null or regra is null
  );

create unique index tarefa_item_backlog_pendente on tarefa (item_backlog_id)
  where item_backlog_id is not null and concluida_em is null and nao_feita_em is null;

create index tarefa_item_backlog on tarefa (item_backlog_id);
