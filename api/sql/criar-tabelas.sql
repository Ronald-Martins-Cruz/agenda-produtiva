-- Schema (DDL) do projeto.
--
-- Aplique este arquivo depois de criar o banco, uma vez por ambiente
-- (desenvolvimento, teste e producao usam bancos distintos):
--
--   psql -d <nome_do_banco> -f sql/criar-tabelas.sql
--
-- Tudo roda em uma transacao: ou cria tudo, ou nada. Acrescente aqui as
-- tabelas, tipos e indices dos dominios do projeto. A massa de teste em
-- `sql/teste/` pressupoe que estas tabelas ja existem.

begin;

-- Tabela nativa da autenticacao. `senha_hash` e anulavel de proposito: um
-- usuario provisionado por outro meio (importacao, integracao) existe antes de
-- ter senha, e nesse estado o login e recusado como qualquer credencial
-- invalida. `ativo` desliga o acesso sem apagar o historico do usuario.
create table usuario (
  id bigserial primary key,
  nome varchar(160) not null,
  email varchar(254) not null,
  senha_hash text,
  ativo boolean not null default true,
  criado_em timestamp with time zone not null default now(),
  atualizado_em timestamp with time zone not null default now(),
  constraint usuario_nome_nao_vazio check (length(trim(nome)) > 0),
  constraint usuario_email_nao_vazio check (length(trim(email)) > 0)
);

-- Unicidade sobre lower(email), e nao sobre email: e a mesma comparacao que o
-- repositorio faz no login (`where lower(email) = lower($1)`). Sem o indice
-- funcional, "Ana@x.com" e "ana@x.com" conviveriam na tabela e o login ficaria
-- ambiguo.
create unique index usuario_email_unico
  on usuario (lower(email));

commit;
