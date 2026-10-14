-- Migracao 005: categoria (escopo v2 1 e 7; design 8.3).
--
-- Dois niveis: a categoria tem `pai_id` nulo e uma cor da paleta; a
-- subcategoria tem o `pai_id` de uma categoria e nao tem cor (a tela usa a do
-- pai). Que a subcategoria nao tenha filhas, a API garante: um check nao
-- enxerga a outra linha.
--
-- A tarefa e a ocorrencia ganham `categoria_id`, nula e ainda sem uso na API
-- (a fase 22 a usa; a 27 a torna obrigatoria). Coluna nula nao quebra nada que
-- ja esteja no banco, nem as imagens antigas do diario `alteracao`; por isso
-- esta migracao nao tem a guarda do escopo 7, que fica na 007.
--
-- A lista inicial e a funcao `criar_categorias_iniciais`, chamada aqui para
-- cada usuario que ja existe e, para o usuario novo, pelo `POST /usuarios`,
-- pelo `pnpm usuario:criar` e pela massa de teste.
-- Sem begin/commit: o migrador abre a transacao.

create table categoria (
  id bigserial primary key,
  -- Todo usuario tem a lista inicial: apagar o usuario apaga as categorias
  -- dele (as tarefas, nao: a `tarefa` continua segurando o usuario).
  usuario_id bigint not null references usuario (id) on delete cascade,
  nome text not null,
  -- Os nomes da paleta (PALETA_CATEGORIAS, design 9); nula na subcategoria.
  cor text,
  pai_id bigint,
  -- O instante do arquivamento; nula = ativa. Arquivar a categoria arquiva, no
  -- mesmo instante, as subcategorias ativas dela, e desarquivar devolve as que
  -- tem esse instante.
  arquivada_em timestamp with time zone,
  criado_em timestamp with time zone not null default now(),
  atualizado_em timestamp with time zone not null default now(),
  -- Alvo da chave do pai: o pai e sempre do mesmo usuario. Serve tambem de
  -- indice para "as categorias do usuario".
  constraint categoria_usuario_id_unico unique (usuario_id, id),
  -- Apagar a categoria apaga as subcategorias; a chave de `tarefa` e de
  -- `ocorrencia` impede, se alguma delas estiver em uso.
  constraint categoria_pai_do_mesmo_usuario foreign key (usuario_id, pai_id)
    references categoria (usuario_id, id) on delete cascade,
  -- A cor so e sempre na categoria.
  constraint categoria_cor_so_na_categoria check (
    (pai_id is null and cor is not null) or (pai_id is not null and cor is null)
  ),
  constraint categoria_cor_da_paleta check (
    cor in (
      'vermelho', 'laranja', 'amarelo', 'verde', 'turquesa',
      'azul', 'anil', 'roxo', 'rosa', 'cinza'
    )
  ),
  -- O limite de NOME_CATEGORIA_MAXIMO e o trim sao do validador da API.
  constraint categoria_nome_nao_vazio check (length(trim(nome)) > 0)
);

-- O nome e unico entre irmas, sem diferenca de maiusculas, contando as
-- arquivadas: entre as categorias do usuario e entre as subcategorias do pai.
create unique index categoria_nome_unico_entre_categorias
  on categoria (usuario_id, lower(nome)) where pai_id is null;
create unique index categoria_nome_unico_entre_subcategorias
  on categoria (pai_id, lower(nome)) where pai_id is not null;

-- Nula ate a fase 27. A chave nao deixa apagar uma categoria em uso.
alter table tarefa
  add column categoria_id bigint
    constraint tarefa_categoria_fk references categoria (id) on delete restrict;

-- Como os outros campos da ocorrencia, a categoria so existe na editada (o
-- check `ocorrencia_campos_so_editada` da 003 fica como esta).
alter table ocorrencia
  add column categoria_id bigint
    constraint ocorrencia_categoria_fk references categoria (id) on delete restrict,
  add constraint ocorrencia_categoria_so_editada check (
    editada or categoria_id is null
  );

-- "Esta categoria tem tarefa?" (excluir) e a verificacao da chave ao apagar.
create index tarefa_categoria on tarefa (categoria_id);
create index ocorrencia_categoria on ocorrencia (categoria_id)
  where categoria_id is not null;

-- A lista inicial (escopo v2 1, com "FAR" pela decisao 24), uma insercao por
-- linha, nesta ordem, para os ids sairem deterministicos.
create function criar_categorias_iniciais(usuario_alvo bigint)
returns void
language plpgsql
as $$
declare
  saude bigint;
  far bigint;
  carreira bigint;
begin
  insert into categoria (usuario_id, nome, cor)
  values (usuario_alvo, 'Saúde', 'verde')
  returning id into saude;
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Sono', saude);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Tratamento da dor', saude);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Atividade física', saude);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Alimentação', saude);

  insert into categoria (usuario_id, nome, cor)
  values (usuario_alvo, 'FAR', 'rosa')
  returning id into far;
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Aparência', far);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Habilidades sociais', far);

  insert into categoria (usuario_id, nome, cor)
  values (usuario_alvo, 'Carreira', 'azul')
  returning id into carreira;
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Faculdade', carreira);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Concursos', carreira);
  insert into categoria (usuario_id, nome, pai_id)
  values (usuario_alvo, 'Trabalho', carreira);
end;
$$;

-- Os usuarios que ja existem, em ordem de id.
do $$
declare
  existente record;
begin
  for existente in select id from usuario order by id loop
    perform criar_categorias_iniciais(existente.id);
  end loop;
end;
$$;
