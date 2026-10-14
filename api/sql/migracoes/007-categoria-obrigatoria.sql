-- Migracao 007: a categoria obrigatoria (fase 27; escopo v2 1 e 7; design 2
-- e 8.3).
--
-- Toda tarefa tem categoria: `tarefa.categoria_id` deixa de aceitar nulo, e a
-- ocorrencia editada tambem passa a exigi-la (na editada, nula queria dizer
-- "sem categoria", decisao da fase 20). A linha so excluida ou so concluida
-- continua sem categoria (`ocorrencia_categoria_so_editada`, da 005).
--
-- A guarda do escopo 7: com qualquer tarefa no banco, a migracao falha antes
-- de mudar qualquer coisa, dizendo quantas ha e o que fazer. A v2 comeca com a
-- agenda vazia e as categorias prontas, e nenhuma tarefa ganha categoria por
-- adivinhacao.
--
-- O diario `alteracao` e apagado: uma imagem gravada antes desta migracao
-- pode ter uma tarefa sem categoria, e desfaze-la esbarraria na coluna.
-- Sem begin/commit: o migrador abre a transacao (a falha da guarda a desfaz
-- inteira).

do $$
declare
  total bigint;
begin
  select count(*) into total from tarefa;
  if total > 0 then
    raise exception 'A migração 007 exige a agenda sem tarefas (v2): o banco tem % %. '
      'Na v2 toda tarefa tem categoria, e a agenda começa vazia, com as categorias prontas. '
      'Apague as tarefas (delete from tarefa; as ocorrências vão junto) e rode '
      'pnpm db:migrar de novo. Nada foi alterado.',
      total,
      case when total = 1 then 'tarefa' else 'tarefas' end;
  end if;
end;
$$;

alter table tarefa alter column categoria_id set not null;

alter table ocorrencia
  add constraint ocorrencia_categoria_na_editada check (
    not editada or categoria_id is not null
  );

delete from alteracao;
