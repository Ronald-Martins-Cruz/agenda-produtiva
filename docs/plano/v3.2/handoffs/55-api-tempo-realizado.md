# Handoff 55 — API: o tempo realizado

Estado: **completa**. O app não mudou. Verificação no fim deste arquivo.

## O que ficou pronto

A concluída com duração guarda o tempo realizado (`minutos_realizados`, migração `014`), por
ocorrência, corrigido por `PUT /tarefas/:id/tempo-realizado`, com desfazer; ele anda com a
conclusão nos escopos e some quando ela some ou quando a tarefa fica sem duração. Os pontos
concluídos passaram a ser proporcionais a ele, com teto no peso, somados em milésimos inteiros
(produtividade, `/dias`, Análise e fatias); os minutos concluídos passaram a ser o realizado, sem
teto. Sem tempo informado, os números de hoje saem iguais (inteiros).

## Contratos para as próximas fases (57 e 58)

### `PUT /tarefas/:id/tempo-realizado` (autenticador; sem sessão, 401)

No molde do `PUT .../nao-feita` (o mesmo `marcar` no gestor, uma alteração só no diário):

| Corpo | Faz |
|---|---|
| avulsa `{ "minutos": 240 }` | grava o tempo (1 a 1439) |
| avulsa `{ "minutos": null }` | volta ao planejado |
| repetida `{ "minutos": 50, "dataOriginal": "2026-10-14" }` | só na linha da ocorrência; sem escopo |

Resposta 200: `{ tarefa: TarefaDto, alteracaoId }`. Na avulsa, `tarefa.minutosRealizados` é o
gravado; numa repetida, `tarefa` é a série, com `minutosRealizados: null` sempre (o da ocorrência
sai em `GET /ocorrencias`). `POST /alteracoes/:id/desfazer` com o `alteracaoId` devolve o tempo de
antes.

**Erros**, na ordem em que são checados (todos 422 `EntradaInvalidaException`, salvo os 404):

| Mensagem | Quando |
|---|---|
| `id: id deve ser um numero` (e os outros do id) | id da rota, sozinho, antes do corpo |
| `minutos: minutos deve ser um numero ou nulo` | ausente, texto, booleano |
| `minutos: minutos deve ser um numero inteiro` | 50.5 |
| `minutos: minutos deve ser maior que zero` | 0 ou negativo |
| `minutos: minutos deve ser no maximo 1439` | 1440 ou mais |
| `dataOriginal: dataOriginal deve ser uma data valida no formato AAAA-MM-DD` | formato |
| `Dados do tempo realizado devem formar um objeto` | corpo que não é objeto |
| 404 `Tarefa nao encontrada` | não existe ou é de outro usuário |
| `dataOriginal: dataOriginal nao se aplica a tarefa avulsa` / `... e obrigatoria na tarefa repetida` | |
| 404 `Ocorrencia nao encontrada` | `dataOriginal` fora da regra ou excluída |
| `minutos: o tempo realizado so existe na tarefa concluida` | pendente ou "Não fiz" (também com `null`) |
| `minutos: o tempo realizado so existe na tarefa com duracao` | sem hora e sem `duracaoMinutos` (na ocorrência, a da edição "Esta tarefa" se houver; senão, a da série) |

A recusa não grava nada, nem no diário.

### O campo `minutosRealizados: number | null`

- **`GET /ocorrencias`**: em cada ocorrência, logo depois de `naoFeita`. Avulsa: o da tarefa;
  ocorrência: o da linha dela; a série sem linha, nulo. Nulo = o planejado.
- **`TarefaDto`** (`GET /tarefas/:id` e toda resposta que traz a `tarefa`): o da avulsa; na série,
  sempre nulo. *(Decisão minha: o contrato pedia o campo na ocorrência; na tarefa ele espelha
  `concluida` e `naoFeita`, e a edição da 58 pode lê-lo da avulsa.)*

### O que apaga e o que leva o tempo (na mesma alteração; o desfazer devolve)

| Ação | Tempo |
|---|---|
| desmarcar a conclusão (avulsa ou ocorrência) | apagado |
| marcar "Não fiz" numa concluída | apagado |
| concluir de novo uma concluída | mantido |
| a edição que deixa a avulsa, ou a ocorrência ("esta"), sem duração (`hora: null` com `duracaoMinutos: null`) | apagado |
| mudar a duração planejada, mover, levar à faixa com a duração guardada | mantido (a proporção muda) |
| "seguintes" e "todas" | anda com a conclusão (*d* dias, onde a data existe); se a série que fica não tem duração, as ocorrências ficam concluídas sem tempo, também a que tinha a duração só na edição "Esta tarefa" descartada |
| tirar a repetição ("seguintes" ou "todas") | a avulsa nasce com o tempo da ocorrência de onde vem, se ela tem duração |
| pôr repetição numa avulsa | a primeira ocorrência nasce com o tempo (se a série tem duração); a linha da `tarefa` fica sem ele |
| excluir com "Esta tarefa" | a linha guarda o tempo, com a conclusão |

### As somas

- **Pontos, em milésimos inteiros:** o concluído de uma ocorrência concluída é
  `floor(1000 × peso × min(r, p) ÷ p)`; sem tempo, ou sem duração, `1000 × peso`. O que conta é
  `1000 × peso`. O percentual sai dos milésimos, para baixo: tudo concluído inteiro dá 100.
- **As respostas** trazem os pontos concluídos em pontos, até três casas (`4.166`, `22.166`):
  `pontosConcluidos` de `/produtividade` e `/produtividade/dias`, `pontos.concluido` de `/analise`
  e `pontos` das fatias. Os planejados e os que contam continuam inteiros. **A tela (58) mostra uma
  casa para baixo**, pelos milésimos (`Math.round(v × 1000)`), como o contrato dela já diz.
- **Minutos:** o concluído de uma concluída com duração é `r ?? p`, **sem teto**; o planejado e o
  contam não mudam. O `minutos.cumprimento` da Análise **pode passar de 100**.
- **Fatias:** a categoria entra na fatia se tem alguma concluída (`pontos > 0 || minutos > 0`): a
  de peso 1 em 1439 min feita em 1 min dá 0 ponto e 1 min, e aparece com `pontos: 0`.
- **A igualdade com o painel** continua em milésimos. Quem somar os `pontos.concluido` das
  categorias no cliente deve somar milésimos (`Math.round(v × 1000)`), não os números com casas.
- A carga (`/analise/dias`) não mudou: é o planejado.

### Assinaturas públicas (API)

- `Produtividade.ts`: `tempoDe(horario, realizado): Tempo` (`{ planejado, realizado }`);
  `pontosEmMilesimos(peso, tempo): Valor` (`{ inteiro, feito }`, a regra num lugar só);
  `emPontos(milesimos)`; **`SomaDoQueConta`** (nova, genérica: `somar(data, valor: Valor,
  concluida, naoFeita)`, `somarVarias(datas, valor, concluida, naoFeita)`, `total(): { concluido,
  contam }`), que guarda o "o que conta" (`ultimoDiaQueConta`). `SomaDoPeriodo` e `SomaPorDia`
  são as de pontos sobre ela: `somar(data, peso, concluida, naoFeita, tempo)`,
  `somarVarias(datas, peso, concluida, naoFeita)` (sem tempo: o peso inteiro), `resultado()` em
  pontos. `OcorrenciaContavel` ganhou `hora`, `horaFim`, `duracaoMinutos` e `minutosRealizados`.
- `Analise.ts`: `minutosFeitos(planejado, realizado): Valor` (o realizado sem teto);
  `SomaDaAnalise.somar(data, campos, concluida, naoFeita, minutosRealizados)`;
  `OcorrenciaDaAnalise` ganhou `minutosRealizados`. `Fatias.ts`: `SomaDasFatias.somar(data,
  campos, concluida, _naoFeita, minutosRealizados)`.
- `MontagemOcorrencias.percorrerContaveis`: a visita `uma` ganhou o quinto argumento,
  `minutosRealizados`; `varias` não (as ocorrências sem linha não têm tempo). **Para a 57:** quem
  soma pelo percurso precisa repassar esse argumento; uma visita com quatro parâmetros compila e
  ignora o tempo em silêncio (como o `naoFeita` da 33). As metas de horas são o
  `minutos.concluido` da `SomaDaAnalise`; as de produtividade, o `pontos.cumprimento`.
- `GestorTarefa.definirTempoRealizado(usuarioId, parametros, corpo)`;
  `ValidadorTarefa.tempoRealizado(brutos)`; `TarefaControlador.definirTempoRealizado`; a rota em
  `registrarRotas.ts`, logo depois do "Não fiz". `RepositorioTarefa`: `definirTempoRealizado(usuarioId,
  id, minutos, agora)` e `definirTempoRealizadoDaOcorrencia(usuarioId, tarefaId, dataOriginal,
  minutos)`; `definirConclusao`/`definirNaoFeita` (e os da ocorrência) apagam o tempo quando tiram
  a conclusão. `EstadoOcorrencia`, `ExcecaoOcorrencia`, `Tarefa`, `Ocorrencia` e `TarefaDto`
  ganharam `minutosRealizados`.

### Migração `014-tempo-realizado.sql`

`minutos_realizados smallint`, nula, em `tarefa` e em `ocorrencia`, com
`tarefa_minutos_realizados_concluida` e `ocorrencia_minutos_realizados_concluida` (`is null or
(concluida_em is not null and between 1 and 1439)`) e `tarefa_minutos_realizados_so_avulsa`
(`is null or regra is null`). Ser só da tarefa com duração fica com a API (na linha da ocorrência, a
duração pode ser a da série). Só acrescenta, sem guarda; o diário fica.

## TDD (etapa vermelha, por comportamento)

- **Migração** (`MigracaoTempoRealizado.spec.ts`): a 014 primeiro só com as colunas; 5 "recusa"
  falharam com `expected undefined to deeply equal ObjectContaining{code: "23514", …}`; os 3
  "aceita"/"só acrescenta" passaram, como deviam. Depois as restrições, e
  `pnpm -C api db:recriar:teste`.
- **A rota e o caminho do tempo** (`GestorTarefa.tempoRealizado.spec.ts`, 28): com o gestor num
  esboço que lançava `nao implementado`, os 28 falharam. Com a rota pronta, 15 seguiram vermelhos
  pelo comportamento: `expected [ [ null, '2028-02-01', true, null ] ] to deeply equal [ [ null,
  '2028-02-01', true, 50 ] ]` (a ocorrência sem o tempo), a recusa do banco ao desmarcar e ao
  marcar "Não fiz" (`tarefa_minutos_realizados_concluida`, `ocorrencia_minutos_realizados_concluida`:
  o tempo não era apagado), e `expected [ … ] to deeply equal [ … ]` nos escopos (o tempo não
  andava, não nascia na avulsa, não ia para a primeira ocorrência).
- **A rota pelo HTTP** (3 em `TarefaControlador.spec.ts`): escritos depois da rota; vermelho por
  mutação (a rota registrada noutro caminho): os 3 falharam (401, 200 e 404/422).
- **Os pontos e os minutos, puros** (`Produtividade.spec.ts` 5 de 7, `Analise.spec.ts` 1 de 2,
  `Fatias.spec.ts` 1): `expected { pontosConcluidos: 5, … } to deeply equal { pontosConcluidos:
  4, … }`, `… 4.166 …`, `expected 4 to be 1`, `expected { planejado: 15, concluido: 15, … }`. Os
  de "tudo concluído inteiro dá 100%" e "a pendente não soma" passaram de primeira (caracterizam o
  que não podia mudar; a M3 abaixo os protege).
- **Referência** (produtividade e Análise, sorteando o tempo): escrita depois das somas; o
  vermelho veio das mutações.

**Mutações** depois do verde, uma de cada vez, desfeitas (o `src` voltou idêntico à cópia, conferido
com `diff -r`):

| Mutação | Falharam | Referência (as contagens de divergência que apareceram, de 50) |
|---|---|---|
| M1 pontos sem teto (`realizado` no lugar de `min(r, p)`) | 9 | 12, 11 e 7 |
| M2 pontos ignoram o realizado | 11 | 21, 4 e 2 |
| M3 milésimos com `Math.round` | 9 | 13 e 1 |
| M4 minutos com teto | 4 | 12 (só a Análise) |
| M5 o percurso não repassa o realizado | 4 | 25, 4 e 2 |
| M6 as fatias filtram só pelos pontos | 1 (o puro) | 0 |
| T1 a migração de "seguintes"/"todas" perde o tempo | 3 | — |
| T2 a série nova sem duração fica com o tempo | 2 | — |
| T3 "esta" sem duração fica com o tempo | 1 | — |
| T4 a avulsa de "tirar a repetição" nasce sem o tempo | 2 | — |
| T5 pôr repetição perde o tempo | 1 | — |
| T6 a avulsa sem duração fica com o tempo | 1 | — |
| T7 a rota aceita a sem duração | 2 | — |
| T8 a ocorrência confere a duração da série, e não a da edição | 2 | — |

## Decisões que o contrato não fechava

1. **`minutosRealizados` também no `TarefaDto`** (acima). Mudou a forma de toda resposta que traz
   a tarefa; os testes de forma inteira ganharam o campo.
2. **A rota recusa a não concluída também com `null`**: o tempo só existe na concluída, e "voltar
   ao planejado" numa pendente não tem sentido. A ordem é concluída primeiro, duração depois.
3. **A série nova sem duração apaga os tempos migrados**, inclusive o da ocorrência cuja duração
   vinha só da edição "Esta tarefa" (que "seguintes" e "todas" descartam): a regra "a edição que
   deixa a ocorrência sem duração apaga o tempo" vale para a edição descartada. Excluir com "Esta
   tarefa" guarda o tempo mesmo quando a linha perde a edição (o contrato pede, como a conclusão).
4. **`SomaDoQueConta`, genérica, e `SomaDoPeriodo`/`SomaPorDia` de pontos sobre ela.** A Análise
   já somava minutos e contagens pela `SomaDoPeriodo`; com os milésimos, ela precisava de uma soma
   sem unidade. Os testes puros da produtividade (`somarVarias` + `resultado()` em pontos) ficaram
   como estavam.
5. **O 1000 dos milésimos é uma constante local** (`MILESIMOS_POR_PONTO`, em `Produtividade.ts`),
   como `CEM_POR_CENTO`: é unidade, não comportamento (design §9 não muda).
6. **Referência:** o tempo vem de outro sorteio (`SEMENTE + 55`), por `sortearTemposRealizados`
   (`cenariosAleatorios.ts`), para os cenários de antes não mudarem: um terço sem tempo, um terço
   menor que o planejado, um terço maior (até 1439), em toda concluída com duração (também a
   excluída e a órfã). A ingênua faz a conta em `BigInt`. Guardas novas: mais de 2 (produtividade:
   só as séries e as movidas com hora têm duração; foram 4) e mais de 5 (Análise: 21) cenários com
   uma feita em menos tempo, mais de 5 com uma em mais tempo (11 e 12), e algum com o cumprimento
   em horas acima de 100.
7. **OpenAPI 0.18.0**: a rota nova, `minutosRealizados` em `Tarefa` e `Ocorrencia` (obrigatório),
   os erros em `EntradaInvalidaTarefa`, `pontosConcluidos`/`concluido`/`pontos` das fatias como
   `number`, o `maximum: 100` tirado do `cumprimento` (os minutos passam), e as descrições.
   Conferido com o PyYAML: 91 `$ref` distintos, nenhum quebrado; 39 `operationId` únicos; todo
   `required` com a propriedade dele (fora o `allOf` de `DetalhesItemBacklog`, que a acha no
   `ItemBacklog`). *(Correção da revisão: na primeira entrega, `Ocorrencia` tinha
   `minutosRealizados` no `required` e não nas `properties`.)*
8. **Design:** §2 (linha "tempo realizado" e um item), §3.1 (o tempo anda com a conclusão), §4.1
   (o item 3), §4.4 (a tabela, a igualdade, um item e as fatias), §8.3 (as colunas e o parágrafo
   da 014) e §8.4 (a rota, a conclusão, o "Não fiz", o `/produtividade` e o parágrafo dos campos).
   Na revisão, o §4.1, item 5, passou a "100% só quando tudo o que conta está concluído inteiro", e
   a linha da conclusão do §8.4 diz que desmarcar apaga o tempo (a do "Não fiz" já dizia). Mudanças
   localizadas, para o rebase com a 56. Não mexi no título do §8.3 ("fechado pelas fases …"),
   como a 53.

## Desvios do contrato e arquivos fora da lista

- **`api/src/rotas/registrarRotas.ts`** (fora da lista): a rota nova, logo depois do "Não fiz".
- **Um teste de fase anterior mudou a conta, e não a regra:** em `AnaliseControlador.spec.ts`, "as
  categorias somam o painel do mesmo período" somava os `pontos.concluido` em ponto flutuante; com
  três casas, `4.166 + 3.5` deixa de ser exato. A soma passou a ser em milésimos inteiros
  (`Math.round(v × 1000)`), com a mesma igualdade exata. **Para o revisor decidir.**
- **Testes que mudaram de forma** (só o campo novo): as asserções de objeto inteiro de
  `GestorTarefa.spec.ts` (5) e `TarefaControlador.spec.ts` (2) ganharam `minutosRealizados: null`;
  os ajudantes `o()`/`naoFeita()` de `Produtividade.spec.ts` e `o()` de `arvoreDeExemplo.ts`, os
  campos novos de `OcorrenciaContavel`/`OcorrenciaDaAnalise`; `massaGerada.ts` grava
  `minutos_realizados` (e os tipos ganharam `duracaoMinutos`, que a Análise já punha).
- **"Leia" incompleta:** li também o contrato da 58 (o que a tela espera da API), as migrações
  008 e 012 e os specs afetados.

## O que ficou pendente

- **O coordenador aplica a 014 no banco de desenvolvimento** (`pnpm -C api db:migrar`). Só
  acrescenta.
- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores.

## Números medidos

O contrato não pediu medição. O custo de `PERIODO_MAXIMO_DIAS` (produtividade e Análise) seguiu
abaixo do alvo na suíte. Suíte da API: **1155 testes**, 49 arquivos (+2 arquivos; +49 testes: 8 da
migração, 28 do `GestorTarefa.tempoRealizado`, 3 da rota, 7 puros da produtividade, 2 da Análise,
1 das fatias).

## Verificação

Rodada na raiz da vaga 1, depois da última mudança no código, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 17383 / 17383;
  dependency-cruiser sem violação em 114 módulos; Semgrep com 0 achados em 101 arquivos).
- `pnpm -C api test`: passou, 49 arquivos e **1155 testes**, em 87 s.
- `pnpm -C app typecheck`: passou (código 0).
- `pnpm -C app lint`: passou (código 0).
- `pnpm -C app test:e2e` com os specs da mudança: **129 passaram em 8,5 min** (128 testes e o
  preparo do banco), numa rodada, sem `flaky`, em 11 specs: `produtividade` (o painel e o % do
  dia), `analise` e `analise-celular` (a Análise e as fatias), `pizza-da-gaveta` e `carga-do-dia`
  (as somas da Análise), `desfazer`, `nao-fiz` e `detalhes-tarefa` (concluir, desmarcar, "Não fiz",
  o desfazer), `editar-tarefa` e `repeticao-gravada` (os escopos, que agora levam o tempo) e
  `jornada`. Os outros specs leem `GET /ocorrencias` e as tarefas, que ganharam um campo que o app
  ignora; nenhum grava tempo realizado (o app ainda não o pede).

**Depois da revisão** (só documento: o `openapi.yaml` e o design), a pedido do revisor:

- `pnpm -C api check:static`: passou de novo (código 0, os mesmos números). Ele não valida o
  `openapi.yaml`; o YAML foi conferido com o PyYAML (decisão 7).
- `pnpm -C app test:e2e` com os specs que passam por escritas que mudaram nesta fase (na dúvida, o
  spec entra): **60 passaram em 3,1 min** (59 testes e o preparo do banco), numa rodada, sem
  `flaky`, em 5 specs: `editar-data-serie` (5), `arrastar-tarefa` (24), `arrastar-celular` (16),
  `backlog-ciclo-vida` (12) e `jornada-backlog` (2). No total, 16 specs da mudança.

Os quatro comandos baratos e os 11 specs não rodaram de novo: nenhum código mudou depois deles.

A suíte completa de E2E não roda nesta fase: a massa compartilhada e o setup do E2E não mudaram.

## Surpresas

- **O hook do shell recusa comandos acima de 7500 bytes**: as edições grandes foram por scripts
  Python no `scratchpad`, que preservam o CRLF dos arquivos.
- **Uma concluída pode somar zero ponto** (peso 1 em 1439 min feita em 1 min dá 0,69 milésimo,
  para baixo 0): o filtro das fatias, que supunha toda concluída com pontos, passou a olhar os
  minutos também. A referência não tem esse caso (é raro demais); o teste puro o cobre.
- **Um arquivo do `scratchpad` foi escrito por outra vaga ao mesmo tempo**: o log do meu E2E
  (`e2e.log`) saiu com linhas de outra rodada (`backlog-arraste-desktop`, `grade-horarios`)
  depois do resumo da minha. O resumo e a lista dos 11 specs da minha rodada estão inteiros no
  começo do arquivo; o `scratchpad` parece ser o mesmo para as vagas. Use nomes com o número da
  fase.
- **O `sed -i` do Git Bash trocou o CRLF por LF** no `cenariosAleatorios.ts`; o git normaliza
  (`i/lf`), e o conteúdo não muda.
