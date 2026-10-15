-- Migracao 009: preferencia (fase 37; escopo v2.1 3, design 8.3 e 5.12).
--
-- As preferencias do usuario, uma linha por usuario. A linha nasce no
-- primeiro salvar (`PATCH /preferencias`); sem ela, valem os padroes da API
-- (`VISAO_INICIAL_PADRAO`). Por isso esta migracao nao cria linha para
-- ninguem: o usuario que ja existe e a massa de teste continuam sem
-- preferencia gravada, e nem o `POST /usuarios` nem o `pnpm usuario:criar`
-- mudam.
--
-- `visao_inicial` e a visao em que a raiz `/` abre a agenda. Sem default: o
-- padrao mora na API, que grava sempre as preferencias inteiras.
--
-- Fica fora de `usuario` (a tabela da autenticacao do template). Apagar o
-- usuario apaga as preferencias dele. Nao depende da 008: as duas podem ser
-- aplicadas em qualquer ordem. Sem begin/commit: o migrador abre a transacao.

create table preferencia (
  usuario_id bigint primary key references usuario (id) on delete cascade,
  visao_inicial text not null,
  atualizado_em timestamp with time zone not null,
  constraint preferencia_visao_inicial_valida
    check (visao_inicial in ('dia', 'semana', 'mes'))
);
