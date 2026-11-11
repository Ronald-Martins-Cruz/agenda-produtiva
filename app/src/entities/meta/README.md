# meta (entidade)

As metas no app (fase 59): o modelo do `GET /metas?hoje` como a API o devolve, o cadastro (listar, criar,
editar, encerrar, excluir) e o hook da lista. A regra (as medidas, o veredito, a situação, as vigências do
valor, o histórico) é toda da API (fases 54 e 57, design §4.5): aqui nada se calcula.

## Interface pública (`@/entities/meta`)

- `MetaComProgresso` (classe com `deObjeto`): `{ id, categoriaId: number | null (nulo = todas as tarefas),
  medida, periodo, de, ate: DataCivil | null, valores: VigenciaDaMeta[], situacao, periodoAtual:
  ProgressoDaMeta, historico: ProgressoDaMeta[] }`. O histórico (só da semanal; `[]` na fixa) vem da semana
  mais recente para a mais antiga e nunca traz o período atual: os dois juntos dão todas as semanas.
- `ProgressoDaMeta` (classe): `{ de, ate, valor, numero: number | null, veredito }`. `valor` e `numero` estão
  na unidade gravada: percentual, vezes ou **minutos** (a tela converte); `numero` nulo é a produtividade sem
  nada que conte (a neutra).
- `VigenciaDaMeta` (classe): `{ desde, valor }`.
- `MedidaMeta` (`MEDIDAS_META`: produtividade, vezes, horas), `PeriodoMeta` (`PERIODOS_META`: semanal, fixo),
  `SituacaoMeta` (em_andamento, futura, encerrada), `VereditoMeta` (atingida, nao_atingida, em_andamento,
  neutra, futura), `ehMedidaMeta`, `ehPeriodoMeta`.
- `DadosNovaMeta` (o corpo do `POST /metas`: `{ categoriaId, medida, periodo: "semanal", valor }` ou, na fixa,
  com `de` e `ate`) e `MudancasMeta` (o do `PATCH`: `{ valor?, de?, ate? }`).
- `cadastroDeMetasService`: `listar(hoje, hora, signal?)` → `MetaComProgresso[]` (a `hora`, "HH:mm", diz o
  que já terminou); `criar(hoje, dados)`,
  `editar(id, hoje, mudancas)`, `encerrar(id, hoje)` e `excluir(id)` → `void` (criar, editar e encerrar
  respondem a meta sem o progresso: quem pede relê a lista). Toda resposta não-ok vira `Error`; no 409, a
  mensagem é a da API (pt-BR: `A categoria "FAR" está arquivada.`), para mostrar como veio; no resto, "Não
  foi possível carregar as metas." / "...salvar a meta." / "...encerrar a meta." / "...excluir a meta.".
- `useListaDeMetas()` → `ListaDeMetas` (`{ metas, carregando, falhou, recarregar }`): carrega a lista ao
  montar, de novo a cada `recarregar` e a cada minuto do relógio da tela (`useAgora`: a situação depende do
  `hoje`, e o progresso conta o que já terminou na hora). **`recarregar()` é o ponto
  único** depois de toda ação nas metas: estável, cancela a carga anterior e nunca rejeita (a falha vai para
  `falhou`, e as metas de antes ficam). É da tela que a usa: não há provedor.

Do painel "Metas da semana" da gaveta (fase 60), o `GET /metas/semana`: `MetaDaSemana` (classe com
`deObjeto`: o alvo, a medida, o período e o progresso na semana; na fixa, o do período inteiro),
`ProgressoDaMetaDaSemana` (a mesma forma do `ProgressoDaMeta`, ainda em dobro) e `metasDaSemanaService`
(`daSemana(...)`). O handoff da 60 descreve os três.

## Segmentos

- `model/`: as classes (as da 60 com o nome próprio, fora do `model/index.ts`), as escolhas da meta (`definicaoDaMeta.ts`) e os corpos dos pedidos
  (`pedidosDaMeta.ts`). Sem React.
- `api/`: `cadastroDeMetasService` e, da 60, `metasDaSemanaService`.
- `ui/`: `useListaDeMetas`.
