-- Migracao 003: ocorrencia (design 8.3).
--
-- As ocorrencias de uma serie sao virtuais: a API as expande a partir da
-- `regra` da tarefa. So vira linha aqui o que difere da serie naquela data
-- original: a conclusao, a exclusao ou a edicao ("esta tarefa"). A chave e a
-- tarefa mais a data original, e apagar a serie apaga as linhas dela.
-- Sem begin/commit: o migrador abre a transacao.

create table ocorrencia (
  tarefa_id bigint not null references tarefa (id) on delete cascade,
  data_original date not null,
  excluida boolean not null default false,
  concluida_em timestamp with time zone,
  -- true = os campos abaixo valem no lugar dos da serie, todos juntos (a hora
  -- nula e "dia inteiro"); false = os campos ficam nulos.
  editada boolean not null default false,
  titulo text,
  descricao text,
  data date,
  hora time,
  peso smallint,
  primary key (tarefa_id, data_original),
  constraint ocorrencia_campos_so_editada check (
    editada
    or (
      titulo is null
      and descricao is null
      and data is null
      and hora is null
      and peso is null
    )
  ),
  constraint ocorrencia_editada_completa check (
    not editada
    or (
      titulo is not null
      and descricao is not null
      and data is not null
      and peso is not null
    )
  ),
  constraint ocorrencia_titulo_nao_vazio check (
    titulo is null or length(trim(titulo)) > 0
  ),
  constraint ocorrencia_peso_valido check (peso is null or peso between 1 and 10)
);

-- A consulta por intervalo procura as ocorrencias editadas cuja data nova cai
-- nele, mesmo com a data original e a serie fora dele.
create index ocorrencia_data_editada on ocorrencia (data) where editada;
