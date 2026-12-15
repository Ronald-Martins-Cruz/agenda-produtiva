-- Migracao 015: peso decimal e sem limite superior (ajuste v3.2).
--
-- O peso deixa de ser inteiro de 1 a 10 (`smallint`) e passa a aceitar
-- decimais positivos sem limite superior (`double precision`) em `tarefa`,
-- `ocorrencia` e `item_backlog`. A restricao `peso > 0 and peso < 'Infinity'`
-- recusa zero, negativos, infinito e NaN no PostgreSQL.
--
-- Converte as linhas existentes sem perda: todo `smallint` cabe exato em
-- `double precision`. Sem begin/commit: o migrador abre a transacao.

alter table tarefa
  drop constraint tarefa_peso_valido,
  alter column peso type double precision,
  add constraint tarefa_peso_valido check (
    peso > 0 and peso < 'Infinity'::double precision
  );

alter table ocorrencia
  drop constraint ocorrencia_peso_valido,
  alter column peso type double precision,
  add constraint ocorrencia_peso_valido check (
    peso is null or (peso > 0 and peso < 'Infinity'::double precision)
  );

alter table item_backlog
  drop constraint item_backlog_peso_valido,
  alter column peso type double precision,
  add constraint item_backlog_peso_valido check (
    peso > 0 and peso < 'Infinity'::double precision
  );
