-- Migracao 008: o "Nao fiz" (fase 33; design 2 e 8.3).
--
-- A tarefa que voce decidiu nao fazer fica fechada sem ser concluida: conta
-- como nao concluida e, futura, ja conta na produtividade (design 4.1). O
-- instante da marca vai em `nao_feita_em`, como o da conclusao em
-- `concluida_em`: na `tarefa`, so na avulsa; na `ocorrencia`, por ocorrencia
-- da serie. As duas marcas nunca convivem.
--
-- So acrescenta: as linhas que ja existem ficam como estao, sem a marca. O
-- diario `alteracao` fica: a restauracao nao lista colunas, e uma imagem
-- gravada antes desta migracao volta com `nao_feita_em` nulo, o estado da
-- tarefa naquela epoca. Nao depende da 009 (preferencias). Sem begin/commit:
-- o migrador abre a transacao.

alter table tarefa add column nao_feita_em timestamp with time zone;
alter table ocorrencia add column nao_feita_em timestamp with time zone;

alter table tarefa
  add constraint tarefa_nao_feita_sem_conclusao check (
    nao_feita_em is null or concluida_em is null
  ),
  add constraint tarefa_nao_feita_so_avulsa check (nao_feita_em is null or regra is null);

alter table ocorrencia
  add constraint ocorrencia_nao_feita_sem_conclusao check (
    nao_feita_em is null or concluida_em is null
  );
