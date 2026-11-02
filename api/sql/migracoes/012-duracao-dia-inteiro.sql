-- Migracao 012: a duracao da tarefa de dia inteiro (fase 53; design 2 e 8.3).
--
-- A tarefa sem hora ganha uma duracao opcional, `duracao_minutos`, que a poe
-- nas horas da Analise e na carga do dia ("2 h de estudo na terca, na hora
-- que der"). Ela so existe sem hora, de 1 a 1439 minutos: a tarefa com hora
-- continua tirando a duracao de `hora` e `hora_fim`, e a coluna fica nula
-- nela. Na `ocorrencia`, e um dos campos da editada.
--
-- So acrescenta, sem guarda: as linhas que ja existem ficam sem duracao, que
-- e o estado de hoje. O diario `alteracao` fica: a restauracao nao lista
-- colunas, e uma imagem gravada antes desta migracao volta com a duracao
-- nula. Nao depende da 013 (metas). Sem begin/commit: o migrador abre a
-- transacao.

alter table tarefa add column duracao_minutos smallint;
alter table ocorrencia add column duracao_minutos smallint;

alter table tarefa
  add constraint tarefa_duracao_minutos_dia_inteiro check (
    duracao_minutos is null or (hora is null and duracao_minutos between 1 and 1439)
  );

alter table ocorrencia
  add constraint ocorrencia_duracao_minutos_dia_inteiro check (
    duracao_minutos is null or (hora is null and duracao_minutos between 1 and 1439)
  );
