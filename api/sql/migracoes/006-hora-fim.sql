-- Migracao 006: horario de termino (fase 21; design 2 e 8.3).
--
-- A tarefa com hora ganha o termino, `hora_fim`, que existe se e so se a hora
-- existe e e diferente dela. Um termino menor que a hora e no dia seguinte
-- (23:00 - 07:00). Na `ocorrencia`, ele e um dos campos da editada.
--
-- As linhas que ja existirem ganham a hora mais 1 h (DURACAO_PADRAO_MINUTOS),
-- dando a volta na meia-noite (23:30 -> 00:30). O diario `alteracao` e
-- apagado: uma imagem gravada antes desta migracao nao tem `hora_fim`, e
-- desfaze-la devolveria a hora sem o termino (handoff 07, "Colunas novas").
--
-- Nao depende da 005 (categorias): as duas podem ser aplicadas em qualquer
-- ordem. Sem begin/commit: o migrador abre a transacao.

alter table tarefa add column hora_fim time;
alter table ocorrencia add column hora_fim time;

update tarefa
set hora_fim = hora + interval '1 hour'
where hora is not null;

update ocorrencia
set hora_fim = hora + interval '1 hour'
where editada and hora is not null;

alter table tarefa
  add constraint tarefa_hora_fim_com_hora check ((hora is null) = (hora_fim is null)),
  add constraint tarefa_hora_fim_diferente check (hora_fim is null or hora_fim <> hora);

-- A linha nao editada tambem fica sem termino, sem tocar no check da 003
-- (`ocorrencia_campos_so_editada`, que a 005 pode reescrever): ele obriga a
-- hora nula nessa linha, e `ocorrencia_hora_fim_com_hora` obriga entao o
-- termino nulo.
alter table ocorrencia
  add constraint ocorrencia_hora_fim_com_hora check ((hora is null) = (hora_fim is null)),
  add constraint ocorrencia_hora_fim_diferente check (hora_fim is null or hora_fim <> hora);

delete from alteracao;
