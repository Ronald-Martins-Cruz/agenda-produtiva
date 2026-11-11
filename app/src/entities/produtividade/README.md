# produtividade (entidade)

`Produtividade`, `ProdutividadeDoDia` e `CargaDoDia` (classes com `deObjeto`), `produtividadeService`
(`doPeriodo`, `dosDias` e `cargaDosDias`, este de `GET /analise/dias`), `ProvedorProdutividade` +
`useProdutividade()`, `textoDosPontos` ("17,6 de 23 pontos": o concluído com uma casa, para baixo, pelo
`pontosComUmaCasa` de `@/shared/lib/pontos`, fase 58; o singular pelo total), `<PercentualDoDia />`, o % de um dia que o cabeçalho das colunas do Dia e da Semana desenha, e
`<PlanejadoDoDia />`, a carga planejada de um dia ("12 pts · 5 h", o detalhe no `title`) que o cabeçalho das
colunas do Dia e da Semana desenha de hoje em diante (com `soPontos`, só "12 pts", com o mesmo nome e o mesmo
detalhe: a Semana compacta, fase 41).

O provedor recebe o período exibido, o `hoje` e a `versao` (a do `useOcorrencias`, que muda a cada
`recarregar`) e, opcionais, o intervalo dos % por dia (`dias`) e o da carga (`carga`): sem eles, não os pede.
A Agenda passa os dois, com o período da visão; a Análise não passa nenhum. As consultas
passam por `_useConsulta` (a chave dos parâmetros, o gatilho que pede de novo, a carga nova que cancela a
anterior). O período e os % por dia levam também a hora do relógio da tela (`useAgora`), porque a API só
conta o que já terminou (design §4.1): são pedidos de novo a cada minuto, pela mesma chave, e o número de
antes fica até o novo chegar. A carga não leva o `hoje` nem a hora à API, mas é pedida de novo na virada do
dia, como o resto.
