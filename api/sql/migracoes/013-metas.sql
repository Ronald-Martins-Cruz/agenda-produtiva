-- Migracao 013: metas (escopo v3.2 3; fase 54).
--
-- `meta` guarda a definicao: o alvo (`categoria_id`, nula = todas as tarefas),
-- a medida, o periodo e as datas. Na semanal, `de` e o domingo da semana em
-- que ela foi criada e `ate`, nulo enquanto ela esta em andamento, o sabado da
-- ultima semana depois de encerrada; na fixa, `de` e `ate` sao o periodo.
-- `meta_valor` guarda as vigencias do valor: uma linha por mudanca, valendo
-- desde `desde` (na fixa, uma so). O valor e um inteiro na unidade da medida
-- (percentual, vezes ou minutos); a faixa de cada medida e da API.
-- So acrescenta: nada que existia muda.
-- Sem begin/commit: o migrador abre a transacao.

create table meta (
  id bigserial primary key,
  usuario_id bigint not null references usuario (id) on delete cascade,
  categoria_id bigint constraint meta_categoria_fk references categoria (id) on delete restrict,
  medida text not null,
  periodo text not null,
  de date not null,
  ate date,
  criado_em timestamp with time zone not null default now(),
  atualizado_em timestamp with time zone not null default now(),
  constraint meta_medida_valida check (medida in ('produtividade', 'vezes', 'horas')),
  constraint meta_periodo_valido check (periodo in ('semanal', 'fixo')),
  constraint meta_ate_nao_antes_de_de check (ate is null or ate >= de),
  constraint meta_fixa_com_ate check (periodo = 'semanal' or ate is not null),
  constraint meta_semanal_de_domingo_a_sabado check (
    periodo <> 'semanal' or (
      extract(dow from de) = 0 and (ate is null or extract(dow from ate) = 6)
    )
  )
);

create index meta_usuario on meta (usuario_id);
create index meta_categoria on meta (categoria_id);

create table meta_valor (
  meta_id bigint not null references meta (id) on delete cascade,
  desde date not null,
  valor integer not null,
  constraint meta_valor_pkey primary key (meta_id, desde),
  constraint meta_valor_positivo check (valor > 0)
);
