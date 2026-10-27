-- Migracao 010: sem a visao Mes (fase 38; escopo v3 8, design 8.3 e 5.12).
--
-- A agenda ficou com Dia e Semana. Quem tinha o Mes como visao inicial passa
-- a Semana (`VISAO_INICIAL_PADRAO`), e so depois a restricao e refeita sem o
-- `mes`: na ordem inversa, a linha que ainda tem `mes` impediria a restricao
-- nova. Sem guarda: roda no banco de uso real, que pode ter essa linha.
--
-- Nao apaga nem reescreve mais nada: as outras linhas e o `atualizado_em`
-- ficam como estao. O diario `alteracao` nao guarda preferencias. Sem
-- begin/commit: o migrador abre a transacao.

update preferencia
set visao_inicial = 'semana'
where visao_inicial = 'mes';

alter table preferencia
  drop constraint preferencia_visao_inicial_valida;

alter table preferencia
  add constraint preferencia_visao_inicial_valida
    check (visao_inicial in ('dia', 'semana'));
