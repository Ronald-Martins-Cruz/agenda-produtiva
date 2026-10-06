-- Migracao 001: usuario.
--
-- Aplicada por `pnpm db:migrar` (ou `db:migrar:teste`), que a registra na
-- tabela `migracao`. Uma migracao commitada nunca muda: mudanca de schema e
-- migracao nova (`NNN-nome.sql`). O proprio migrador abre a transacao, entao
-- este arquivo nao tem begin/commit.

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
