-- Primeiro arquivo do seed: zera a massa antes de qualquer insercao, para que
-- rodar o seed duas vezes produza exatamente o mesmo estado.
--
-- `restart identity` devolve as sequences ao inicio, o que mantem os ids da
-- massa estaveis entre execucoes — os specs dependem disso. `cascade` alcanca
-- as tabelas que referenciam as listadas aqui; conforme o projeto crescer,
-- acrescente as novas tabelas a este mesmo truncate.
truncate table meta_valor, meta, item_backlog, alteracao, ocorrencia, tarefa, categoria, preferencia, usuario
restart identity cascade;
