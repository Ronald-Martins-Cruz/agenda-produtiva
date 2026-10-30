# Handoff: Fase 46 — API do Backlog

Fase construída em duas rodadas. A primeira (construtor que caiu com a
sessão) fez a migração, o módulo e as rotas; a segunda é a correção pedida
pela revisão, e este handoff descreve o estado final das duas.

## O que ficou pronto

A migração `011` cria `item_backlog` e `tarefa.item_backlog_id`. O módulo
`api/src/modulos/backlog/` tem o quadro por categoria raiz ativa, criar,
editar, reordenar, descartar, restaurar e excluir com desfazer, que religa as
tarefas do item. A categoria com item no backlog não se exclui, e mover uma
subcategoria leva os itens dela para o fim da lista nova.

## Contratos para a próxima fase

Todas as rotas exigem sessão (401 sem ela) e filtram pelo dono: item ou
categoria de outro usuário é 404, como o inexistente. Os 422 vêm como
`"campo: mensagem"`. O contrato está em `api/docs/openapi.yaml` (0.13.0).

### Formas

`ItemBacklog` (sempre com todas as chaves):

```
{ id, titulo, descricao, peso, categoriaId,
  subcategoria: { id, nome } | null,   // a de categoriaId, quando é subcategoria
  ordem,                               // posição manual na lista da raiz; pode ter lacunas
  situacao: "quadro" | "concluido" | "descartado",
  descartadoEm: string | null,         // ISO; só no descartado
  concluidoEm: string | null,          // ISO; só no concluído
  criadoEm, atualizadoEm }             // ISO; criadoEm é a entrada, carimbada pela API
```

`ColunaBacklog`: `{ id, nome, cor, totalItens, somaPesos, concluidosCount,
descartadosCount, itens, concluidos?, descartados? }`. `id`, `nome` e `cor`
são da categoria raiz; `itens` são os do quadro (dela e das subcategorias),
em `ordem` crescente (desempate por id); `totalItens` e `somaPesos` contam só
esses. As chaves `concluidos` e `descartados` só existem quando pedidas.
O item de uma subcategoria **arquivada** sob uma raiz ativa continua na lista
da raiz, com a etiqueta da subcategoria (como a tarefa de categoria arquivada
continua na agenda); só a raiz arquivada tira a lista do quadro.

### Rotas

| Rota | Resposta | Recusas |
|---|---|---|
| `GET /backlog?incluirConcluidos&incluirDescartados` | 200, `ColunaBacklog[]`, uma por categoria raiz ativa, na ordem de `ordenarPorNome` sobre as raízes (a mesma da árvore de `montarArvore`, `GET /categorias`). Concluídos e descartados, o mais recente primeiro (por `concluidoEm`/`descartadoEm`, desempate por id maior). A raiz arquivada não tem coluna. | 422 para valor que não é `true`, `false`, `1` ou `0` (`incluirConcluidos: deve ser verdadeiro ou falso`) |
| `POST /backlog/itens` `{ titulo, descricao?, peso?, categoriaId }` | 201, `ItemBacklog`, no quadro, no fim da lista da raiz (`max(ordem)+1` do quadro da raiz e das subcategorias, ou 0). Peso 5 e descrição `""` por padrão. | 404 categoria; 409 categoria arquivada; 422 |
| `PATCH /backlog/itens/:id` `{ titulo?, descricao?, peso?, categoriaId? }` | 200, `ItemBacklog`. A situação não muda. Trocar para outra raiz (ou uma subcategoria dela) põe o item no fim da lista nova; trocar só a subcategoria na mesma raiz mantém a `ordem`. `categoriaId` igual ao atual não confere nada (vale arquivada). | 404 item ou categoria; 409 categoria arquivada que não é a atual; 422 |
| `POST /backlog/reordenar` `{ itens: [{ id, categoriaId, ordem }] }` | 204. Confere tudo antes e grava numa transação. `categoriaId` é a **lista de destino**: se for a categoria atual do item ou a raiz dela, o item **mantém** a categoria atual (com a subcategoria, mesmo arquivada); senão, passa a `categoriaId` (ativa e do usuário). Os não enviados ficam como estão. | 404 item ou categoria; 409 item fora do quadro (`So itens do quadro podem ser reordenados`); 409 categoria arquivada que não é a atual; 422 |
| `POST /backlog/itens/:id/descartar` | 200, `ItemBacklog` descartado, com `descartadoEm`; a `ordem` fica. | 409 fora do quadro (`So um item do quadro pode ser descartado`); 409 com tarefa ligada pendente (`O item possui tarefa agendada pendente`); 404; 422 |
| `POST /backlog/itens/:id/restaurar` | 200, `ItemBacklog` no quadro, no fim da lista da raiz, `descartadoEm` nulo. | 409 se não está descartado (`So um item descartado pode ser restaurado`), inclusive o concluído; 404; 422 |
| `DELETE /backlog/itens/:id` | 200, `{ alteracaoId }`, em qualquer situação. | 404; 422 |
| `POST /alteracoes/:id/desfazer` (o de sempre) | Devolve o item com o mesmo id, `ordem` e `criadoEm`, e religa as tarefas dele. | 409 `A categoria do item do backlog foi excluida` quando a categoria do item saiu depois |
| `DELETE /categorias/:id` | | 409 `Não é possível excluir uma categoria com itens no backlog.` (qualquer situação, na categoria ou numa subcategoria dela) |
| `PATCH /categorias/:id` com `paiId` | Os itens do quadro da subcategoria vão para o fim da lista da raiz nova, na ordem relativa que tinham, na mesma transação. Concluídos e descartados ficam com a `ordem` que tinham. | |

Para a fase 50: o quadro pode mandar `{ id, categoriaId: coluna.id, ordem }`
para todos os cartões das colunas que mudaram; o item que já está numa
subcategoria daquela coluna não perde a subcategoria.

### Assinaturas públicas

- `GestorBacklog`: `listar(usuarioId, consulta)`, `criar(usuarioId, corpo)`,
  `editar(usuarioId, parametros, corpo)`, `reordenar(usuarioId, corpo)`,
  `descartar(usuarioId, parametros)`, `restaurar(usuarioId, parametros)`,
  `excluir(usuarioId, parametros) → { alteracaoId }`,
  `buscarPorId(usuarioId, id) → ItemBacklogDto | null`.
- `RepositorioItemBacklog` (interface, `RepositorioItemBacklogEmBDR`):
  `emTransacao`, `registrador()` (o diário, só dentro da transação),
  `buscarPorId`, `listarPorUsuario`, `obterProximaOrdem(usuarioId, raizId)`
  (quadro da raiz e das subcategorias), `criar`, `atualizar` (aceita `ordem`),
  `reordenar`, `descartar`, `restaurar(usuarioId, id, novaOrdem, agora)`,
  `excluir`, `possuiTarefaPendente(id)`.
- `RepositorioCategoria`: `idsComItemBacklog(ids)` e
  `levarItensDoBacklogAoFim(usuarioId, id, raizId, agora)`.
- Diário: `AlvosAlteracao.itensBacklog?: number[]`. A imagem
  (`ImagemAnterior`) ganha `itensBacklog` (linhas cruas) e `ligacoesBacklog`
  (`{ tarefaId, itemBacklogId }[]`), só quando há alvos de backlog.
  `ResultadoRestauracao` ganha `"categoriaDoItemExcluida"`.

### O que a fase 47 precisa saber

- **A restauração de `itensBacklog` é upsert** (`insert ... on conflict (id)
  do update set` em todas as colunas, só se a linha é do usuário) e roda
  **antes** das tarefas. Logo, a 47 pode guardar no diário um item que
  continua existindo (o "Concluir" direto) junto com uma tarefa que tem
  `item_backlog_id`, e o desfazer devolve os dois sem perder a ligação.
  Testes em `GestorAlteracao.spec.ts`, no fim de `desfazer`.
- **As ligações voltam no desfazer.** Todo `capturar` com `itensBacklog`
  guarda as tarefas ligadas a eles; depois das tarefas, a restauração religa
  as que ainda existem, são do usuário, têm `regra is null` e
  `item_backlog_id is null`, e cujo item existe. As outras ficam como estão,
  sem erro. Não há guarda para o índice `tarefa_item_backlog_pendente` nessa
  religação: entre a exclusão e o desfazer nenhuma operação muda tarefas sem
  gravar alteração, e qualquer alteração nova impede o desfazer.
- **A restauração de tarefas ainda não trata** `tarefa_item_backlog_fk` (uma
  tarefa da imagem que aponta para um item que saiu e não está na imagem dá
  23503 e 500) nem o índice `tarefa_item_backlog_pendente` (devolver uma
  tarefa pendente ligada quando outra pendente já está ligada ao mesmo item
  dá 23505 e 500). Isso é da 47. O mapeamento de erro está em
  `chaveVioladaPor` (`RepositorioAlteracaoEmBDR.ts`).
- **Nenhuma rota põe o item em `concluido`.** A restrição
  `item_backlog_concluido_coerente` exige `concluido_em` junto. Restaurar
  recusa o concluído: a volta ao quadro é do desmarcar e do desfazer (47).
  Nada zera a `ordem` do concluído, então "volta no lugar em que estava" é só
  trocar a situação; mas trocar a raiz pelo `PATCH` põe a `ordem` no fim da
  lista nova em qualquer situação.
- Os testes ligam tarefas ao item por SQL (`ligarTarefa` em
  `GestorBacklog.spec.ts`, `tarefaLigada` em `GestorAlteracao.spec.ts`) e
  marcam o concluído por SQL (`marcarConcluido`): com as rotas da 47, dá para
  trocar por elas.

## TDD

Rodada de correção (vista por mim):

- Descartar fora do quadro: o concluído caía na check e virava
  `RepositorioException` (500), e o já descartado era descartado de novo.
- Restaurar fora de descartado: o do quadro "restaurava" (promessa resolvida),
  e o concluído caía na check (500).
- Restaurar o item que ainda existe: `expected null to be 1` (o `delete`
  anulava a ligação da tarefa).
- Tarefa e item na mesma imagem: `item_backlog_id` voltava `null`.
- Item antes das tarefas: 23503 em `tarefa_item_backlog_fk` (a tarefa voltava
  antes do item).
- Desfazer a exclusão religa as tarefas: todas voltavam `null`.
- `PATCH` trocando a raiz: `ordem` 0 em vez de 2.
- Categoria arquivada atual: 409 `A categoria "Arquivada do editar" está
  arquivada.` no `PATCH`, e o mesmo no reordenar.
- Reordenar pela raiz: `categoriaId` virava a raiz e a subcategoria sumia.
- Reordenar fora do quadro: promessa resolvida em vez de 409.
- Mover a subcategoria: as ordens ficavam 2 e 7 em vez de 5 e 6.
- Mensagem do item no desfazer: veio `A categoria da tarefa foi excluida`.
- Sem etapa vermelha, porque o comportamento já existia. Conferi cada um
  quebrando o código de propósito, e cada teste falhou: reordenar com item de
  outro usuário (404), com categoria de outro usuário (404) e com arquivada
  que não é a atual (409); `PATCH` para arquivada que não é a atual (409);
  `PATCH` só de subcategoria mantém a ordem; restaurar põe o item depois de
  outro já na lista (o teste antigo comparava a ordem com ela mesma);
  `toBeInstanceOf(ItemBacklogDto)` no lugar do `toBeDefined()` do desfazer;
  `GET /backlog?incluirConcluidos=sim` responde 422. Também quebrei as duas
  condições da religação (`regra is null`, `item_backlog_id is null`), e o
  teste falhou.
- Os aliases `concluidos`/`descartados` saíram do validador. Não havia teste
  deles.

Primeira rodada (relatada pelo construtor anterior; não reverifiquei): a
migração ficou vermelha com `relation "item_backlog" does not exist`; a
exclusão de categoria com itens dava violação de chave em vez do 409; o
módulo começou com `Cannot find module`; e as rotas responderam 404 antes de
serem registradas.

## Decisões que tomei

- Mensagens novas sem acento, como as vizinhas: `So um item do quadro pode
  ser descartado`, `So um item descartado pode ser restaurado`, `So itens do
  quadro podem ser reordenados`, `A categoria do item do backlog foi
  excluida`.
- Descartar confere a situação antes da tarefa pendente.
- As ligações são capturadas por `capturar` sempre que há `itensBacklog` nos
  alvos, e não só na exclusão: a imagem do item leva as tarefas dele, como a
  da tarefa leva as ocorrências. Na religação, a condição extra "o item existe
  e é do usuário" evita uma violação de chave.
- O reordenar confere todos os itens (dono, situação, destino) antes da
  transação, que só escreve. Com o mesmo id repetido na lista, vale o último.
- Mover a subcategoria chama `levarItensDoBacklogAoFim` depois do `atualizar`,
  na transação do editar. O "fim" ignora os itens da própria subcategoria e
  os que não estão no quadro.
- Specs: `descartar e restaurar` virou `descartar` e `restaurar`, e
  `excluir e desfazer` virou `excluir` (um `describe` por método, como a
  skill pede). Os testes mudaram de lugar, e nenhum foi apagado. Os testes
  novos do backlog usam o usuário 3, para não mexer nas listas do usuário 1.
- OpenAPI: as rotas apontavam para `#/components/responses/Conflito`, que não
  existe. Criei `EntradaInvalidaBacklog`, `ItemBacklogNaoEncontrado` e
  `ConflitoBacklog`. Também pus `security` nas rotas do backlog (faltava),
  tirei das descrições os detalhes de banco e fiz `ColunaBacklog.cor` apontar
  para `CorCategoria`. Os nulos usam `type: [x, "null"]`, e o `ItemBacklog`
  traz tudo em `required`.

## Arquivos fora do "Você possui"

- `api/src/modulos/alteracao/RegistradorAlteracao.ts`: os tipos do alvo e da
  imagem (`itensBacklog`, `ligacoesBacklog`).
- `api/src/modulos/alteracao/RepositorioAlteracao.ts`: o
  `"categoriaDoItemExcluida"`.
- `api/src/modulos/alteracao/GestorAlteracao.ts`: a mensagem do item (item 12
  da revisão).
- `api/src/modulos/categoria/RepositorioCategoria.ts`: a interface dos dois
  métodos novos.
- `api/sql/teste/001-limpar-tabelas.sql`: `item_backlog` no `truncate`.
- `api/spec/modulos/categoria/GestorCategoria.spec.ts` (+3 testes) e
  `api/spec/modulos/alteracao/GestorAlteracao.spec.ts` (+4 testes).
- `docs/design.md`: §5.10, §8.3 e §8.4.

## O que ficou pendente

Da fase, nada. O que é da 47 está listado acima.

## Números medidos

Testes por arquivo afetado:

| Arquivo | Testes | Novos |
|---|---|---|
| `spec/modulos/backlog/GestorBacklog.spec.ts` | 32 | 13 nesta rodada |
| `spec/modulos/backlog/BacklogControlador.spec.ts` | 9 | 1 nesta rodada |
| `spec/modulos/backlog/MigracaoBacklog.spec.ts` | 10 | |
| `spec/modulos/categoria/GestorCategoria.spec.ts` | 62 | 2 da exclusão, na primeira rodada; 1 do mover, nesta |
| `spec/modulos/alteracao/GestorAlteracao.spec.ts` | 70 | 4 nesta rodada |

Nenhum outro spec de `spec/modulos/alteracao/` mudou. A suíte da API vai de
920 para 939 testes.

## Verificação

Depois da última mudança no código:

- `pnpm -C api check:static`: passou. type-coverage 100,00% (13888/13888),
  dependency-cruiser sem violações (105 módulos, 334 dependências), Semgrep
  com 8 regras em 92 arquivos e 0 achados.
- `pnpm -C api test`: 40 arquivos, 939 testes passaram (70,7 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`: 373 passaram em 23,5 min, nenhum `flaky`, nenhuma
  falha.

## Surpresas

- O handoff da primeira rodada estava errado em vários pontos. Descartar não
  punha `ordem = 0`, e restaurar não zerava `concluido_em`. Nenhum spec de
  alteração testava o snapshot de `itensBacklog`, a "ordenação topológica de
  restauração" não existia, e o `obterArvore()` também não. Os números dele
  (66 testes de alteração, 61 de categoria) estavam certos: o `vitest list`
  não expande o `it.each`, e a primeira revisão contou menos.
- `pnpm test -- <arquivos>` roda a suíte inteira. Para um spec só, use
  `pnpm exec cross-env ENV_FILE=.env.test vitest run --no-file-parallelism
  <arquivos>` dentro de `api/`.
- O validador de YAML do editor reclama de `openapi: 3.1.0` e de
  `type: [x, "null"]`. Ele valida pela 3.0, e o aviso já existia.
