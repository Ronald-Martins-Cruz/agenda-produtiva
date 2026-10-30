# Handoff: Fase 47 — API do Agendamento e Ligação Tarefa-Item

Estado: **completa**. Só API, sem migração. O app não mudou.

## O que ficou pronto

O item do backlog se agenda numa tarefa avulsa ligada (uma pendente por
vez), se conclui direto ("Concluir") e se reagenda quando atrasado ("Não fiz
e agendar de novo"), todos com `alteracaoId`. A situação do item segue as
tarefas ligadas por uma regra só, na transação de cada operação de tarefa, e
o desfazer devolve o par (a tarefa e a situação do item). Os detalhes trazem
o histórico, e todo `ItemBacklog` traz a marca da agenda.

## Contratos para a próxima fase

Contrato em `api/docs/openapi.yaml` (0.14.0). Todas com sessão (401 sem
ela); item ou categoria de outro usuário é 404, como o inexistente. 422 vem
como `"campo: mensagem"`.

### Formas

`ItemBacklog` (em **todas** as respostas que o devolvem: `GET /backlog`,
`POST /backlog/itens`, `PATCH`, descartar, restaurar) ganhou, sempre:

```
tarefaAgendada: { id, data, hora, horaFim } | null   // a ligada pendente, inclusive atrasada
ultimaNaoFeita: { data } | null                      // a "Não fiz" mais recente pela data
situacaoAgendamento?: "sem_agenda" | "agendado" | "atrasado"   // só quando a consulta traz `hoje`
```

`GET /backlog?hoje=AAAA-MM-DD` (opcional) põe `situacaoAgendamento` em cada
item; sem `hoje`, a chave não vem. Atrasado = pendente com `data < hoje`.

`DetalhesItemBacklog` (`GET /backlog/itens/:id?hoje`) = `ItemBacklog` +
`situacaoAgendamento` (sempre) + `historico`:

```
historico: [{ id, data, hora, horaFim, peso,
              situacao: "agendada" | "atrasada" | "concluida" | "nao_feita",
              concluidaEm: ISO | null, naoFeitaEm: ISO | null }]
// ordem: data desc, hora desc nulls last, id desc; a tarefa excluída sai
```

`Tarefa` (`TarefaDto`, em `GET /tarefas/:id` e em toda resposta com
`tarefa`) e `Ocorrencia` (`GET /ocorrencias`) ganharam
`itemBacklogId: number | null` e `origemBacklog: { id, criadoEm } | null`
(`criadoEm` é a entrada do item). Na série e na sem ligação, os dois `null`.

### Rotas novas

| Rota | Resposta | Recusas |
|---|---|---|
| `GET /backlog/itens/:id?hoje` | 200 `DetalhesItemBacklog` (item em qualquer situação) | 404; 422 sem `hoje` (`hoje: hoje deve ser uma data no formato AAAA-MM-DD`) ou fora do formato |
| `POST /backlog/itens/:id/agendar` `{ data, hora?, horaFim?, peso?, categoriaId? }` | **201** `{ tarefa, alteracaoId }` (`ResultadoTarefa`). Título e descrição do item; peso e categoria do item quando não vêm; horário pelas regras do `POST /tarefas` (sem `horaFim`, hora + 1 h). O item fica no quadro. Desfazer apaga a tarefa. | 409 `So um item do quadro pode ser agendado` (concluído, descartado); 409 `O item já possui uma tarefa agendada pendente.`; 409 categoria arquivada (a do corpo ou a do item); 404 item ou categoria (`Categoria nao encontrada`); 422 com as mensagens do `POST /tarefas` |
| `POST /backlog/itens/:id/concluir?hoje` | 200 `{ alteracaoId }`. Com pendente: conclui essa tarefa, no dia dela. Sem: cria a ligada concluída em `hoje`, sem hora, com título, descrição, peso e categoria do item. O item fica concluído (`concluidoEm` = o instante). Desfazer apaga a criada (ou devolve a pendente) e devolve o item ao quadro, no lugar dele. | 409 `So um item do quadro pode ser concluido`; 409 categoria arquivada do item **só quando o "Concluir" cria a tarefa** (com a pendente, a categoria não é conferida e a resposta é 200); 404; 422 sem `hoje` |
| `POST /backlog/itens/:id/reagendar-atrasada?hoje` (corpo do agendar) | **201** `{ tarefa, alteracaoId }` com a nova. Marca "Não fiz" na atrasada (que fica no dia dela) e cria a nova ligada, numa alteração só. Desfazer apaga a nova e devolve a atrasada à pendente. | 409 `O item nao possui tarefa atrasada` (sem pendente, ou pendente de hoje em diante); 409 `So um item do quadro pode ser agendado`; as do agendar; 422 sem `hoje` |

### O que mudou numa rota da 46

- `POST /backlog/itens/:id/restaurar` (decisão da revisão, abaixo): depois
  de devolver o item ao fim da lista, aplica a regra da situação na mesma
  transação. Com alguma ligada concluída (concluída enquanto o item estava
  descartado), o item vai para `concluido`, com `concluidoEm` = o instante do
  restaurar; sem nenhuma, fica no quadro, como antes. A resposta já vem com a
  situação final.

### O que mudou nas rotas de tarefa

- `PUT /tarefas/:id/conclusao`, `PUT /tarefas/:id/nao-feita` e
  `DELETE /tarefas/:id` numa tarefa ligada sincronizam o item na mesma
  alteração: com alguma ligada concluída, o item fica `concluido` (o que já
  estava fica com o mesmo `concluidoEm`; o do quadro ganha o instante da
  operação); sem nenhuma, volta a `quadro` com `concluidoEm` nulo; o
  descartado não muda. Só escreve quando a situação muda.
- Desmarcar a conclusão ou o "Não fiz" de uma ligada quando o item já tem
  outra pendente: **409** `O item já possui uma tarefa agendada pendente.`,
  com `codigo: "RepositorioException"` (vem do índice; ver Decisões).
- `PATCH /tarefas/:id` numa ligada com `repeticao`: **422**
  `repeticao: a tarefa do backlog nao se repete`. Editar e mover a ligada não
  mudam o item.
- `POST /alteracoes/:id/desfazer`: dois 409 novos,
  `O item do backlog da tarefa foi excluido` (a tarefa da imagem aponta para
  um item que saiu, 23503 em `tarefa_item_backlog_fk`) e
  `O item já possui uma tarefa agendada pendente.` (23505 em
  `tarefa_item_backlog_pendente`). Antes eram 500.

### Para a fase 49 (tela)

- Depois de agendar, concluir, reagendar, ou de qualquer ação numa tarefa
  ligada e do desfazer, recarregue o que se recarrega depois da conclusão
  (`/ocorrencias`, `/produtividade`, a Análise aberta) **e** o quadro
  (`GET /backlog`), porque a situação e a marca do item mudam.
- O "Concluir" direto responde só `{ alteracaoId }`, como o `DELETE`.
- A linha "Do backlog · entrou em …" dos detalhes da tarefa sai de
  `origemBacklog.criadoEm`.

### Assinaturas públicas (API)

- `GestorBacklog(repositorioItemBacklog, repositorioCategoria,
  repositorioTarefa, validadorBacklog, validadorTarefa, relogio)` (o
  construtor ganhou o 3º e o 5º). Métodos novos: `detalhar(usuarioId,
  parametros, consulta)`, `agendar(usuarioId, parametros, corpo)`,
  `concluir(usuarioId, parametros, consulta) → ResultadoConclusaoItemBacklog`,
  `reagendarAtrasada(usuarioId, parametros, consulta, corpo)`. As três de
  escrita rodam em `repositorioTarefa.emTransacao`, travam o item
  (`buscarParaAlterar`) e gravam pelo `comDiario`.
- `RepositorioItemBacklog`: `buscarParaAlterar`, `listarAgendamentos(usuarioId,
  itensIds?) → AgendamentoItemBacklog[]` (ordem do histórico; sem ids, todos
  os do usuário, para o `GET /backlog` sem N+1) e
  `sincronizarSituacao(usuarioId, id, agora)` (a regra única).
- `RepositorioTarefa`: `itensBacklog()` (o repositório do backlog na mesma
  transação, como o `registrador()`; só dentro de `emTransacao`) e
  `criar(usuarioId, dados, agora, itemBacklogId?)`.
- `backlog/AgendamentoItemBacklog.ts`: a entidade (`pendente()`,
  `atrasada(hoje)`, `situacao(hoje)`), `pendenteDe`, `ultimaNaoFeitaDe`,
  `situacaoAgendamentoDe`, os tipos `SituacaoAgendamento` e
  `SituacaoTentativa` e `MENSAGEM_JA_AGENDADO`.
- `alteracao/DiarioDaOperacao.ts`: `comDiario(registrador, usuarioId, alvos,
  agora, aplicar, criadas?)`, o que o `GestorTarefa.comDiario` fazia; os dois
  gestores passam por ele.
- `RepositorioAlteracaoEmBDR` exporta `chaveVioladaPor` (agora 23503 e 23505)
  e `INDICE_DO_AGENDAMENTO_PENDENTE`. `ResultadoRestauracao` ganhou
  `"itemDaTarefaExcluido"` e `"itemJaAgendado"`.
- `ValidadorTarefa.agendamento(brutos)`, `ValidadorBacklog.comHoje(brutos)`;
  `ValidadorBacklog.listar` aceita `hoje`.
- `Tarefa.origemBacklog: { id, criadoEm: Date } | null`;
  `TarefaDto.itemBacklogId`/`origemBacklog`; `Ocorrencia.itemBacklogId`/
  `origemBacklog`; `origemBacklogDto()` em `TarefaDto.ts`.
- Rotas em `registrarRotas.ts`, logo depois do `DELETE /backlog/itens/:id`.

## Decisões do subcoordenador seguidas

As 12 da mensagem, todas:

1. `agendar` e `reagendar-atrasada` respondem 201 `ResultadoTarefa`;
   `concluir`, `{ alteracaoId }`. Cada uma grava uma alteração.
2. O upsert de `item_backlog` no desfazer põe, no `do update`, só
   `situacao`, `descartado_em`, `concluido_em` e `atualizado_em`; o `insert`
   (item excluído) continua inteiro. Ajustei o teste da 46 que esperava o
   update inteiro (abaixo).
3. Editar, mover, concluir, desmarcar, "Não fiz", desmarcar o "Não fiz" e
   excluir uma ligada guardam o item na imagem (`alvosDaAvulsa`); o
   "Concluir" e o reagendar também.
4. A regra única da situação é `sincronizarSituacao`, chamada depois de
   marcar e de excluir uma ligada, e no "Concluir".
5. Agendar: só no quadro, uma pendente, categoria do usuário e ativa (também
   a do item), validações do `POST /tarefas` reaproveitadas
   (`ValidadorTarefa.agendamento`, `resolverHorario`); a corrida no índice
   vira 409.
6. `hoje` obrigatório nos detalhes, no "Concluir" e no reagendar
   (`#/components/parameters/Hoje`).
7. A marca no `GET /backlog`, com `hoje` opcional.
8. Histórico em `data desc, hora desc nulls last, id desc`, com
   `concluidaEm` e `naoFeitaEm`.
9. `origemBacklog.criadoEm` é a entrada do item; sem ligação, os dois
   `null`. A recusa da repetição está no `PATCH /tarefas/:id`.
10. "Concluir" direto só no quadro; sem pendente, a tarefa nova leva título,
    descrição, peso e categoria do item, `data = hoje`, sem hora.
11. Desmarcar o "Não fiz" (e a conclusão) com outra pendente: 409, com teste.
12. `openapi.yaml` em 0.14.0.

Da revisão (segunda rodada):

13. **O `restaurar` aplica a regra única** (`sincronizarSituacao`) na mesma
    transação, depois de devolver o item ao fim da lista. Sem isso, o item
    descartado cuja ligada foi concluída no meio voltava ao quadro com uma
    ligada concluída, e um "Não fiz" posterior em outra o mandava a
    Concluídos. Agora o restaurar o põe direto em Concluídos, com o instante
    do restaurar. O `restaurar` virou transação
    (`repositorioItemBacklog.emTransacao`), e a busca do item dentro dela
    passou a um privado `buscarItemNo(repositorio, …)`.

## Decisões que tomei

- **O 409 do índice vem como `RepositorioException` com status 409.** A
  skill manda o repositório sempre lançar `RepositorioException`, e o
  construtor dela já aceita o status. Por isso o `codigo` desse 409
  (desmarcar com outra pendente, ou a corrida do agendar) é
  `RepositorioException`, e não `RegraNegocioException`. O agendar confere a
  pendente antes, então o caso normal dele sai como `RegraNegocioException`;
  só a corrida cai no índice. A mensagem é a mesma nos dois.
- **O desfazer devolve também o `atualizado_em` do item**, como faz com a
  tarefa: sem edição no meio, a linha volta idêntica (o teste do "Concluir"
  confere isso). Com uma edição no meio, o conteúdo dela fica e o
  `atualizado_em` volta ao da imagem.
- **As operações do backlog rodam na transação de tarefas**
  (`RepositorioTarefa.itensBacklog()`), e não o contrário: assim a regra da
  situação mora num SQL só (`sincronizarSituacao`), que o `GestorTarefa` e o
  `GestorBacklog` chamam, e não há ciclo entre os módulos.
- **A categoria não encontrada no agendar é 404 `Categoria nao encontrada`**,
  como no resto do backlog (`buscarCategoriaAtiva`). O `POST /tarefas` dá
  422 nesse caso, mas a rota é do backlog.
- **O reagendar exige o item no quadro**, como o agendar (409 `So um item do
  quadro pode ser agendado`).
- **Mensagens novas sem acento**, como as vizinhas, menos a do contrato
  (`O item já possui uma tarefa agendada pendente.`), que vale também para o
  índice e para o desfazer.
- **Specs em arquivos novos**, como os `*.sequencia`/`*.invariantes`:
  `GestorTarefa.backlog.spec.ts` e `GestorBacklog.agendamento.spec.ts`, com
  um `describe` por método, o seed próprio e o usuário 4, que não tem tarefa
  nem item na massa. A massa (`api/sql/teste/`) não mudou.
- **Ordem das travas:** as rotas novas travam o item e depois a tarefa; o
  desfazer trava as tarefas e depois os itens. Um desfazer e um "Concluir" no
  mesmo item ao mesmo tempo poderiam esbarrar num deadlock (o Postgres
  aborta um, 500). É usuário único, então deixei assim.

## TDD

A etapa vermelha de cada comportamento (antes do código, ou com o método em
esboço que lançava `nao implementado`):

- `buscarPorId`/`listarOcorrencias` com a ligação: `expected TarefaDto{…} to
  deeply equal ObjectContaining{…}` (campos ausentes).
- Repetição na ligada: `RepositorioException: Erro ao atualizar tarefa`
  (500, a restrição do banco) em vez de 422.
- O item na imagem do mover e da conclusão: `expected undefined to deeply
  equal [ 4 ]` / `expected null to deeply equal [ ObjectContaining ]`.
- Concluir, desmarcar, "Não fiz" na concluída e excluir sincronizando o item:
  `expected { situacao: 'quadro', … } to deeply equal { situacao:
  'concluido', … }` e o `atualizado_em` que não mudava.
- Desmarcar com outra pendente (conclusão e "Não fiz"): `RepositorioException
  … to match object { status: 409 }` (era 500).
- Decisão 2: o teste ajustado da 46 recebia o título de antes da imagem.
- Desfazer com 23503 e 23505: `RepositorioException: Erro ao marcar a
  alteracao … to be an instance of RegraNegocioException` (o gestor não
  traduzia, e a transação abortada estourava no `marcarDesfeita`).
- Agendar, "Concluir", reagendar e detalhar: 21 testes com `Error: nao
  implementado`; o `listar` e o `editar` sem a marca: `ObjectContaining`; o
  `listar` com `hoje` inválido: `promise resolved … instead of rejecting`.
- Rotas: `expected 404 to be 201` / `422` (não registradas).
- Restaurar com uma ligada concluída (revisão): `expected ItemBacklogDto{…}
  to deeply equal ObjectContaining{…}` (o item voltava `quadro`). O teste
  irmão, "só com tentativas 'Não fiz', fica no quadro", passou de primeira:
  é a guarda do comportamento que já existia.
- Os dois testes do desfazer da conclusão e da exclusão ligadas passaram de
  primeira, porque a decisão 3 já estava no `GestorTarefa` quando os
  escrevi. Provei com a mutação M2 abaixo.

**Mutações** (uma por vez, sobre os três specs novos/afetados, 118 testes;
o arquivo voltou byte a byte depois de cada uma):

| Mutação | Falharam |
|---|---|
| M1 a sincronização nunca conclui | 9 |
| M2 a imagem da avulsa sem o item | 4 (os dois desfazer, o mover e a imagem da conclusão) |
| M3 o repositório de tarefas sem o 409 do índice | 2 |
| M4 o desfazer sem mapear o 23505 | 1 |
| M5 o desfazer sem mapear o 23503 | 1 |
| M6 o agendar sem conferir a pendente | 1 |
| M7 o histórico com `nulls first` | 1 |
| M8 sem recusar a repetição na ligada | 1 |
| M9 excluir sem sincronizar | 2 |
| M10 reagendar sem conferir o atraso | 1 |
| M11 `situacaoAgendamento` sempre | 2 |
| M12 a categoria do item ignorada | 9 |

## Arquivos fora do "Você possui"

- `api/src/modulos/tarefa/RepositorioTarefa.ts`, `TarefaDto.ts`,
  `Ocorrencia.ts`, `MontagemOcorrencias.ts` e `ValidadorTarefa.ts`: a
  ligação nas respostas, `itensBacklog()`, o `criar` ligado e o
  `agendamento`.
- `api/src/instanciador/Instanciador.ts` e `api/src/rotas/registrarRotas.ts`.
- `api/spec/modulos/alteracao/GestorAlteracao.spec.ts`: +4 testes, o
  construtor do `GestorBacklog` e o teste ajustado da decisão 2.
- `docs/design.md`: §2 (a tarefa ligada, e o restaurar com a mesma regra),
  §8.3 (o desfazer do item e as recusas novas; o título ganhou a fase 47) e
  §8.4 (rotas e respostas, e a linha do restaurar).
- No `openapi.yaml` (do contrato da fase), a segunda rodada completou o
  `DELETE /tarefas/{id}` (o parágrafo da tarefa ligada), o
  `POST /alteracoes/{id}/desfazer` (do item que ainda existe volta só a
  situação; as três rotas novas na lista do `alteracaoId`; os dois 409
  novos), o `concluir` (o 409 da categoria só quando cria a tarefa) e o
  `restaurar` (a regra da situação).

Testes de outras fases que mudaram de forma, não de regra:

- `GestorTarefa.spec.ts` (9 objetos) e `TarefaControlador.spec.ts` (2): as
  asserções de objeto inteiro ganharam `itemBacklogId: null` e
  `origemBacklog: null`.
- `GestorBacklog.spec.ts`: o construtor; e, no "desfazer a exclusão religa
  as tarefas", o item restaurado é comparado com `{ ...item, ultimaNaoFeita:
  { data: "2028-07-02" } }`, porque a tentativa religada agora aparece na
  marca.
- `GestorAlteracao.spec.ts`, "o item da imagem que ainda existe…": esperava
  o título de antes da imagem; com a decisão 2, espera o título editado
  depois dela, e a situação de antes. O nome do teste mudou junto.

Nenhum teste foi apagado.

## O que ficou pendente

Da fase, nada. O `api/docs/openapi.html` não foi regenerado, como nas fases
anteriores. Ficam como pendência, anotadas pela revisão, sem mexer agora:

- **O desfazer de uma operação numa ligada desfaz junto um descartar ou um
  restaurar feito no meio.** Descartar e restaurar não gravam no diário, e
  o upsert do item devolve a situação da imagem (decisão 2). Exemplo: "Não
  fiz" na pendente, depois descartar o item, depois desfazer o "Não fiz": a
  tarefa volta a pendente e o item volta ao quadro, desfazendo o descarte.
- **A ordem das travas entre o `GestorTarefa` e as rotas do backlog.** As
  rotas novas do backlog travam o item e depois a tarefa; o `GestorTarefa`
  trava a tarefa e só toca o item na sincronização; o desfazer trava as
  tarefas e depois os itens. Duas operações simultâneas no mesmo par podem
  esbarrar num deadlock (o Postgres aborta uma, com 500). É usuário único.

## Números medidos

O contrato não pediu medição. A suíte da API foi de 939 para 995 testes
(+56): `GestorTarefa.backlog.spec.ts` 17, `GestorBacklog.agendamento.spec.ts`
27, `BacklogControlador.spec.ts` +6 (15), `GestorAlteracao.spec.ts` +4 (74)
e `GestorBacklog.spec.ts` +2 (34, os do restaurar da revisão).

## Verificação

Depois da última mudança no código (a correção da revisão), na raiz da vaga
1, um comando por vez:

- `pnpm -C api check:static`: passou. type-coverage 100,00% (15160/15160),
  dependency-cruiser sem violações (107 módulos, 358 dependências), Semgrep
  com 8 regras em 94 arquivos e 0 achados.
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (79,7 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`: 373 passaram em 24,1 min, nenhum `flaky`, nenhuma
  falha (o app não mudou; a forma nova da Tarefa e da Ocorrência não o
  afetou).
- OpenAPI conferido com PyYAML: 273 `$ref`, nenhum quebrado, 33
  `operationId` únicos.

Na primeira rodada (antes da revisão), os quatro baratos também passaram
(993 testes).

**Depois do rebase sobre a `main` (`a299350`, com a fase 48 e o ajuste do
protocolo)**, pelo subcoordenador, na vaga 1, depois de `pnpm install
--frozen-lockfile` em `api/` e `app/` e de `pnpm -C api db:recriar:teste`. O
rebase não teve conflito de código, só no `decisoes.md` e no contrato da 49.

- `pnpm -C api check:static`: passou (type-coverage 100,00%, 15160/15160;
  Semgrep, 0 achados).
- `pnpm -C api test`: 42 arquivos, 995 testes passaram.
- `pnpm -C app typecheck` e `pnpm -C app lint`: passaram.
- Specs de E2E da mudança, os nove abaixo, em dois lotes: 53 e 72 testes,
  125 no total, todos passaram, nenhum `flaky`.

**Specs de E2E da mudança** (para rodar de novo se o hash mudar na
integração): `backlog-quadro` (a forma do `ItemBacklog` ganhou campos),
`categorias` (exclusão de categoria com backlog), `detalhes-tarefa`,
`editar-tarefa`, `criar-tarefa`, `desfazer`, `nao-fiz`, `alternador` e
`arrastar-tarefa` (a forma da `Tarefa` e da `Ocorrencia` e as rotas de
conclusão, "Não fiz", exclusão, edição e desfazer, que agora sincronizam o
item). A fase não mudou a massa nem o setup do E2E, então a suíte completa
não é pedida.

## Surpresas

- O contrato manda ler `docs/plano/v1/handoffs/02-tarefas-api.md`, que não
  existe: é o `02-tarefas-avulsas.md`.
- Criar várias promessas que rejeitam e esperá-las uma depois da outra deixa
  rejeições "não tratadas" no Vitest, que contam como erro da rodada. Os
  testes esperam cada uma logo depois de criá-la.
- O item não se cria numa categoria arquivada; para testar a categoria
  arquivada do item, o spec cria e só depois arquiva.
- O hook barra comandos acima de 7500 bytes; as edições grandes foram por
  script gravado no scratchpad, preservando o CRLF dos arquivos que o têm.
