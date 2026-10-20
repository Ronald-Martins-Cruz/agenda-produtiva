-- Papel com que a API conecta ao banco de uso real: so DML (design 7).
--
-- `agenda_api` le e escreve linhas das tabelas da agenda e nada mais: nao
-- cria tabela, nao tem direito em outro banco, nao le arquivo do servidor. As
-- migracoes (`pnpm db:migrar`) continuam com o superusuario, pelo par
-- DB_MIGRACAO_USER / DB_MIGRACAO_PASSWORD do .env, e as tabelas que elas
-- criarem ja nascem com os direitos daqui (default privileges).
--
-- Rode uma vez por maquina, como superusuario, conectado AO BANCO DA AGENDA
-- (o DB_NAME do api/.env.development), dentro de api/:
--
--   psql -U postgres -d nome_do_banco -v senha='uma-senha-nova' -f sql/papel-api.sql
--
-- Depois, no api/.env.development: DB_USER=agenda_api, DB_PASSWORD=<a senha>,
-- e o superusuario em DB_MIGRACAO_USER / DB_MIGRACAO_PASSWORD. Rodar de novo
-- so troca a senha e refaz os direitos.

\set ON_ERROR_STOP on

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'agenda_api') then
    create role agenda_api login;
  end if;
end
$$;

alter role agenda_api password :'senha';

grant connect on database :"DBNAME" to agenda_api;
grant usage on schema public to agenda_api;
grant select, insert, update, delete on all tables in schema public to agenda_api;
grant usage, select on all sequences in schema public to agenda_api;

-- O que o usuario desta sessao (quem roda as migracoes) criar daqui em diante
-- no schema public ja vem com os mesmos direitos.
alter default privileges for role :"USER" in schema public
  grant select, insert, update, delete on tables to agenda_api;
alter default privileges for role :"USER" in schema public
  grant usage, select on sequences to agenda_api;
