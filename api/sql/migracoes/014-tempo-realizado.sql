-- Migracao 014: o tempo realizado (fase 55; design 2 e 8.3).
--
-- A tarefa concluida com duracao guarda quanto tempo levou de fato,
-- `minutos_realizados`, de 1 a 1439 minutos. Nula = o planejado: concluir
-- registra o planejado, e o tempo diferente se corrige depois. Como a
-- conclusao, mora na `tarefa` so na avulsa e na `ocorrencia` por ocorrencia
-- da serie, e so existe com `concluida_em`. Ser so da tarefa com duracao
-- (com hora, ou de dia inteiro com `duracao_minutos`) fica com a API: na
-- linha da `ocorrencia`, a duracao pode ser a da serie.
--
-- So acrescenta, sem guarda: as linhas que ja existem ficam sem tempo
-- informado, que e o estado de hoje. O diario `alteracao` fica: a
-- restauracao nao lista colunas, e uma imagem gravada antes desta migracao
-- volta com o tempo nulo. Nao depende da 013 (metas). Sem begin/commit: o
-- migrador abre a transacao.

alter table tarefa add column minutos_realizados smallint;
alter table ocorrencia add column minutos_realizados smallint;

alter table tarefa
  add constraint tarefa_minutos_realizados_concluida check (
    minutos_realizados is null
    or (concluida_em is not null and minutos_realizados between 1 and 1439)
  ),
  add constraint tarefa_minutos_realizados_so_avulsa check (
    minutos_realizados is null or regra is null
  );

alter table ocorrencia
  add constraint ocorrencia_minutos_realizados_concluida check (
    minutos_realizados is null
    or (concluida_em is not null and minutos_realizados between 1 and 1439)
  );
