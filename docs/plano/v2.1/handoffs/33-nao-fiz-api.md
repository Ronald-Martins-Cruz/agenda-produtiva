# Handoff 33 — "Não fiz" na API

Estado: **completa**. Fase retomada: o primeiro construtor caiu por falha de rede sem
escrever handoff, e eu parti do que estava no disco (veja "TDD"). O app não mudou. Migração
`008`, aplicada só no banco de testes da vaga 1 (`pnpm -C api db:recriar:teste` e
`db:seed` aplicam a `008` com a massa sem erro). **O coordenador aplica a `008` no banco de
desenvolvimento** depois de integrar: ela só acrescenta.

## O que ficou pronto

A API grava o "Não fiz" de uma avulsa ou de uma ocorrência (`PUT /tarefas/:id/nao-feita`),
que nunca convive com a conclusão, e o devolve como `naoFeita` em toda tarefa e ocorrência.
A soma passou a contar a futura fechada (concluída ou "Não fiz"), e por ela a produtividade e
o `contam` da Análise, sem uma cópia nova do "o que conta". O "Não fiz" anda como a conclusão
em todos os escopos, e o desfazer o cobre.

## Contratos para a próxima fase (34)

### `PUT /tarefas/:id/nao-feita` (autenticador; sem sessão, 401 `SessaoInvalidaException`)

Espelha `PUT /tarefas/:id/conclusao`: o mesmo caminho no gestor (`marcar`), os mesmos erros,
na mesma ordem, e uma alteração só no diário.

| Corpo | Faz |
|---|---|
| avulsa `{ "naoFeita": true }` | grava `nao_feita_em` com o relógio do servidor; marcar de novo preserva o instante original. Se estava concluída, tira a conclusão na mesma alteração |
| avulsa `{ "naoFeita": false }` | tira só o "Não fiz" (a pendente volta a pendente; a concluída continua concluída). Desmarcar de novo não falha |
| repetida `{ "naoFeita": true, "dataOriginal": "2026-10-14" }` | o mesmo, só na linha de `ocorrencia` da `dataOriginal` |
| repetida `{ "naoFeita": false, "dataOriginal": "…" }` | tira só o "Não fiz"; a linha que fica igual à série é apagada (a editada continua) |

Resposta 200, a mesma forma da conclusão:

```json
{
  "tarefa": {
    "id": 6, "titulo": "F", "descricao": "", "data": "2026-10-08", "hora": null,
    "horaFim": null, "peso": 10, "categoriaId": 7, "concluida": false,
    "concluidaEm": null, "naoFeita": true, "repeticao": null
  },
  "alteracaoId": 43
}
```

Numa repetida, `tarefa` é a série, com `concluida: false` e `naoFeita: false` sempre: o estado
de cada ocorrência sai em `GET /ocorrencias`.

**`PUT /tarefas/:id/conclusao` mudou só nisto:** `concluida: true` numa "Não fiz" a conclui e
tira o "Não fiz", na mesma alteração; `concluida: false` não mexe no "Não fiz".

**Erros** (envelope `{ codigo, errors }`), na ordem em que são checados:

| Status | `codigo` | Mensagem | Quando |
|---|---|---|---|
| 422 | `EntradaInvalidaException` | `id: id deve ser um numero` (e `… um numero inteiro`, `… maior que zero`, `… um numero valido`) | id da rota |
| 422 | `EntradaInvalidaException` | `naoFeita: naoFeita deve ser verdadeiro ou falso` | ausente, nulo, texto |
| 422 | `EntradaInvalidaException` | `dataOriginal: dataOriginal deve ser uma data valida no formato AAAA-MM-DD` | formato |
| 422 | `EntradaInvalidaException` | `Dados do nao fiz devem formar um objeto` | corpo que não é objeto |
| 404 | `NaoEncontradoException` | `Tarefa nao encontrada` | não existe ou é de outro usuário |
| 422 | `EntradaInvalidaException` | `dataOriginal: dataOriginal nao se aplica a tarefa avulsa` / `dataOriginal: dataOriginal e obrigatoria na tarefa repetida` | |
| 404 | `NaoEncontradoException` | `Ocorrencia nao encontrada` | `dataOriginal` fora da regra ou excluída |

As do corpo saem juntas, e as do id vêm antes, sozinhas, como na conclusão. A recusa não
grava nada, nem no diário.

### Onde o `naoFeita` aparece

- **`TarefaDto`** (`POST /tarefas`, `PATCH /tarefas/:id`, `PUT …/conclusao`, `PUT …/nao-feita`,
  `GET /tarefas/:id`): `naoFeita: boolean`, logo depois de `concluidaEm`. Não há `naoFeitaEm`
  na resposta (decisão abaixo). Na série, sempre falso.
- **`Ocorrencia`** (`GET /ocorrencias`, inclusive as da véspera que atravessam a meia-noite):
  `naoFeita: boolean`, logo depois de `concluida`. Nunca `true` junto com `concluida` (o banco
  garante, e a invariante testa).

### O que a fase 34 precisa para marcar, desmarcar e desfazer

- **Marcar "Não fiz"** (na pendente e na concluída): `PUT /tarefas/:id/nao-feita` com
  `{ naoFeita: true }` (e `dataOriginal` na ocorrência, a mesma que a conclusão usa). Uma
  chamada só, mesmo na concluída.
- **"Desmarcar 'Não fiz'"**: `{ naoFeita: false }`.
- **Concluir uma "Não fiz"**: o `PUT /conclusao` de hoje, com `concluida: true`. Nada mais.
- **Desfazer**: o `alteracaoId` da resposta vai para `POST /alteracoes/:id/desfazer`, como na
  conclusão. Ele devolve a marca e a conclusão que ela tirou.
- **Depois de marcar, desmarcar ou desfazer**, recarregue o que se recarrega depois da
  conclusão (`/ocorrencias`, `/produtividade`, `/produtividade/dias` e, se aberta, a Análise):
  a futura "Não fiz" muda o % do período e o `contam` da Análise.
- **O app de hoje ignora o campo**: o E2E passou sem mudança no app.
- **Texto que a 34 pode querer rever**: o hover do cumprimento na Análise (design §5.11) diz
  "só as que já venceram e as futuras já concluídas". Não mexi: é texto de tela.

### O que mudou na soma e na Análise

- **`SomaDoPeriodo`** (`produtividade/Produtividade.ts`): `somar(data, peso, concluida,
  naoFeita)` e `somarVarias(datas, peso, concluida, naoFeita)`. O que conta é decidido num
  lugar só, o privado `ultimoDiaQueConta(concluida, naoFeita)`: a fechada conta até `ate`; a
  pendente, até `min(hoje, ate)`. O numerador continua só com `concluida`. As duas cópias
  da pendência "Regra duplicada na soma" agora chamam essa decisão (o `hoje` privado deu
  lugar a `ultimoDiaDaPendente`).
- **`SomaPorDia`** ganhou o parâmetro e o ignora (`_naoFeita`): por dia, só até hoje, onde
  tudo já conta. `GET /produtividade/dias` não mudou.
- **`OcorrenciaContavel`** e **`OcorrenciaDaAnalise`** ganharam `naoFeita`.
- **`percorrerContaveis`** (`tarefa/MontagemOcorrencias.ts`): a visita é `uma(data, campos,
  concluida, naoFeita)` e `varias(datas, campos, concluida, naoFeita)`. O `naoFeita` sai de
  uma função só, `naoFeita(tarefa, excecao)`, ao lado de `concluida`, usada também pela lista
  do `GET /ocorrencias`.
- **A Análise** (`analise/Analise.ts`): `SomaDaAnalise`, `SomaDaCategoria` e
  `SomaDeUmaGrandeza` só repassam o `naoFeita` ao `SomaDoPeriodo`. O planejado e o dia
  inteiro somam com o hoje no fim do período, então não mudam; o concluído e as fatias, também
  não. **`GestorAnalise.ts`** mudou em 4 linhas: as duas visitas repassam o `naoFeita` (sem
  isso, a soma não o recebe). `Fatias.ts` não mudou: a visita dele aceita os 3 primeiros
  argumentos.
- **Para a fase 35:** quem soma pelo `SomaDaAnalise` ou pelo `SomaDoPeriodo` passa o quarto
  argumento: uma chamada com três não compila (de propósito: um padrão `false` contaria errado
  em silêncio). *(Correção do subcoordenador:)* o visitante de `percorrerContaveis` com três
  parâmetros **compila** sem aviso, como o de `Fatias.ts`. Quem consome o percurso não pode
  contar com o compilador para achar onde o `naoFeita` precisa chegar.

### Assinaturas públicas (API)

- `GestorTarefa.definirNaoFeita(usuarioId, parametros, corpo): Promise<ResultadoTarefa>`;
  `definirConclusao` e `definirNaoFeita` passam pelo privado `marcar(…, GravacaoDaMarca)`.
  `herdarConclusao` virou `herdarMarca(…, origem: Pick<ExcecaoOcorrencia, "concluidaEm" |
  "naoFeitaEm"> | undefined, …)`.
- `ValidadorTarefa.naoFeita(brutos) → { naoFeita, dataOriginal? }`.
- `TarefaControlador.definirNaoFeita`; a rota em `registrarRotas.ts`, logo depois da
  conclusão. O `Instanciador` não mudou.
- `RepositorioTarefa`: `definirNaoFeita(usuarioId, id, naoFeitaEm, agora)` e
  `definirNaoFeitaDaOcorrencia(usuarioId, tarefaId, dataOriginal, naoFeitaEm)`.
  `definirConclusao` e `definirConclusaoDaOcorrencia` tiram o "Não fiz" ao concluir.
  `EstadoOcorrencia` ganhou `naoFeitaEm`, e `substituirExcecoes` o grava.
- Entidades: `Tarefa.naoFeitaEm`, `ExcecaoOcorrencia.naoFeitaEm`, `Ocorrencia.naoFeita`,
  `TarefaDto.naoFeita`.
- `migrarExcecoes` leva as linhas com "Não fiz" como leva as concluídas, com o mesmo instante.

### O banco (migração `008-nao-feita.sql`)

`nao_feita_em timestamptz`, nula, em `tarefa` e em `ocorrencia`, com três restrições:
`tarefa_nao_feita_sem_conclusao`, `tarefa_nao_feita_so_avulsa` (`regra is null`) e
`ocorrencia_nao_feita_sem_conclusao`. A linha de `ocorrencia` excluída ou editada pode ter o
"Não fiz" (excluir com "Esta tarefa" guarda a marca). Só acrescenta: não toca nas linhas nem no
diário. O desfazer não mudou: a restauração não lista colunas, e uma imagem sem a chave
`nao_feita_em` volta com ela nula (testado).

## TDD

**Sem registro das etapas vermelhas do trabalho que encontrei no disco.** A migração, a
rota, as mudanças em `tarefa/**`, `produtividade/**`, `analise/Analise.ts` e
`GestorAnalise.ts` e os specs já estavam escritos, sem handoff. Não sei em que ordem o
construtor anterior escreveu teste e código. Na retomada, a suíte da API passou de primeira
(841). Para não dar os testes por bons sem prova, reconfirmei a vermelha plantando cada erro
e desfazendo (o `src` voltou idêntico ao backup, conferido com `diff -r`):

| Erro plantado | Falharam |
|---|---|
| M1 a futura "Não fiz" fora do que conta (`ultimoDiaQueConta` só com `concluida`) | 8: a referência da produtividade (**9 de 50** cenários), a da Análise (**14 de 50**), o exemplo da F e da B (gestor e puro), a ocorrência futura de uma série, `somarVarias` e o da Análise na massa |
| M2 concluir a avulsa não tira o "Não fiz" | 2 (o banco recusa pela restrição): o exemplo e o desfazer |
| M3 marcar "Não fiz" numa concluída não tira a conclusão | 2 |
| M4 concluir a ocorrência não tira o "Não fiz" | 3, inclusive as invariantes |
| M5 desmarcar a conclusão apaga a linha da "Não fiz" | 1 (o exemplo; as invariantes não pegam) |
| M6 a linha só com "Não fiz" não migra em "seguintes" e "todas" | 3, inclusive as invariantes |
| M7 a linha migra sem a marca | 3, inclusive as invariantes |
| M8 a avulsa de "seguintes" e "todas" sem repetição não herda o "Não fiz" | 3, inclusive as invariantes |
| M9 pôr repetição numa avulsa "Não fiz" perde a marca | 1 |
| M10 a ocorrência nunca vem `naoFeita` | 9 |
| M11 a rota não registrada | 3 (401, 200 e erros pelo HTTP) |

O que escrevi de novo nesta retomada não é comportamento: os ajustes de tipo nos specs, o
OpenAPI, o design e o `CLAUDE.md`. Não reconfirmei a vermelha dos testes da migração
(`MigracaoNaoFeita.spec.ts`), porque o seed não reaplica uma migração já aplicada. Nem a do
desfazer com a imagem sem a coluna, porque a restauração é genérica e não tem onde plantar
o erro.

## Decisões que tomei (ou que achei tomadas e mantive)

1. **Sem `naoFeitaEm` na resposta.** O contrato pede `naoFeita` boolean. O instante fica no
   banco, como auditoria, e ninguém o lê.
2. **`tarefa_nao_feita_so_avulsa` é uma restrição de verdade**, embora a `concluida_em` não
   tenha uma igual (a regra dela só está no comentário da `002`). O contrato pede que o banco
   garanta. Por isso, ao pôr repetição numa avulsa "Não fiz", o gestor zera o `nao_feita_em`
   antes do `update` que grava a regra.
3. **O desmarcar da conclusão numa ocorrência** continua `update … set concluida_em = null`
   mais "apagar a linha igual à série", como já era na `main`. O `delete` dessa linha foi para
   o privado `apagarLinhaIgualASerie` e ganhou `and o.nao_feita_em is null`: sem isso, ele
   apagaria a linha de uma "Não fiz". O comportamento da ocorrência concluída não mudou.
   *(Corrigido pelo subcoordenador: a primeira versão deste item dizia que antes era um
   `delete` direto.)*
4. **Os cenários aleatórios** (`cenariosAleatorios.ts`, os mesmos da produtividade e da
   Análise) sorteiam o "Não fiz": 15 % das linhas só com ele, 25 % das outras não concluídas
   (excluída, editada ou movida) também com ele, metade das órfãs não concluídas, e 30 % das
   avulsas não concluídas. Com a mesma semente, os cenários mudaram. O teste da produtividade
   exige mais de 3 cenários com uma futura "Não fiz" no período.
5. **As invariantes** sorteiam o "Não fiz" num fluxo próprio (`semente + 2 000 000`), entre as
   operações de antes, e conferem a marca (`conferirMarca`) e a herança. Elas exigem mais de 100
   "Não fiz" aplicados e mais de 50 migrados.
6. **A versão do `openapi.yaml` ficou em 0.10.0**, para não conflitar com a 35 e a 37, que
   também mexem nele. O coordenador sobe a versão ao integrar, se quiser.

## Desvios do contrato e arquivos fora da lista

- **`api/src/modulos/analise/GestorAnalise.ts`** (dono: fase 35): 4 linhas, as duas visitas
  repassando o `naoFeita`. Necessário e mínimo (acima).
- **`analise/Analise.ts`**: além do "o que conta", o tipo `OcorrenciaDaAnalise` e as
  assinaturas das três somas ganharam o parâmetro, só para repassá-lo.
- **Testes que mudaram de forma** (não de regra): as asserções de objeto inteiro em
  `GestorTarefa.spec.ts` e `TarefaControlador.spec.ts` ganharam `naoFeita: false`, porque a
  resposta tem um campo novo. Em `Produtividade.spec.ts`, as chamadas antigas de `somarVarias`
  ganharam o quarto argumento (`false`). Em `analise/arvoreDeExemplo.ts`, `naoFeita: false`.
  Em `GestorAlteracao.spec.ts`, troquei por datas literais um `serie.d[0]` que não tipava.
  Esses três últimos são correções de tipo. Nenhuma checagem os pega, porque `spec/` não passa
  pelo `tsc`: rodei `tsc -p spec/tsconfig.json` à mão, e sobrou só o `TS2352` de antes
  (`GestorAlteracao.spec.ts:430`).
- **"Leia" incompleta:** li também as migrações `002` e `003` (as restrições de
  `concluida_em`), o `MigracaoHoraFim.spec.ts` (o molde do spec da migração), o
  `recriar-banco-teste.cjs` (para saber que só toca o banco de testes), o `spec/tsconfig.json`,
  o `GestorAnalise.ts` e o `Fatias.ts` inteiros e as pendências do `ESTADO.md`.

## O que ficou pendente

- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores. O YAML foi conferido
  com o `js-yaml`: 175 `$ref`, nenhum quebrado, 21 `operationId` únicos.
- O `TS2352` dos specs continua (pendência da v2).

## Números medidos

**Custo** (melhor de 5 depois de aquecer, 3660 dias, massa e as 300 séries; "com linhas" são
as 2910 linhas de `ocorrencia`). Alvo de 300 ms, sem mexer.

| Rodada | `/produtividade` sem / com linhas | `/analise` sem / com linhas |
|---|---|---|
| **Suíte final, máquina mais livre** | **24,7 / 45,6 ms** | **35,0 / 65,3 ms** |
| Primeira suíte da retomada | passou (o reporter não imprime) | passou |
| Sob o E2E das vagas 2 e 3 (35 `chrome-headless-shell`), 9 rodadas | 105,8 a 167,2 / 190,0 a 372,7 ms | 150,2 a 239,8 / 253,9 a 473,8 ms |

Sob carga, o teste reprovou em 6 das 9 rodadas, sempre no "com linhas": o da Análise (304,
328, 376, 404 e 474 ms) e o da produtividade (322 e 373 ms). Rodei de novo, como a pendência
pede, e o limite ficou. **Não é regressão.** Medi intercalado, na mesma carga, o `src` da
`main` contra o desta fase (o `src` voltou idêntico ao backup). O da `main` também reprovou
uma vez (Análise, 313 ms):

| | `/produtividade` sem / com | `/analise` sem / com |
|---|---|---|
| `main`, 3 rodadas | 108,4 a 170,3 / 196,6 a 286,7 | 176,7 a 209,4 / 271,5 a 313,2 |
| fase 33, 3 rodadas | 119,1 a 167,2 / 214,2 a 235,9 | 164,2 a 227,4 / 253,9 a 375,7 |

Com a máquina livre, a folga da produtividade com linhas é de ~6,6× (45,6 ms). A folga curta
da pendência é a da máquina carregada.

- **Suíte da API:** 785 → **841** testes (+56), 32 → 33 arquivos.
- **Referência:** sementes de antes (20261006 na produtividade, 20261014 na Análise), 50
  cenários cada.

## Verificação

Rodada na raiz da vaga 1, depois da última mudança no código, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 11681 / 11681;
  dependency-cruiser sem violação em 96 módulos; Semgrep com 0 achados em 83 arquivos, sem
  erro intermitente).
- `pnpm -C api test`: passou, 33 arquivos e **841 testes**, em 69 s (custo nessa rodada:
  produtividade 20,4 / 37,2 ms, Análise 25,3 / 44,2 ms).
- `pnpm -C app typecheck`: passou (código 0).
- `pnpm -C app lint`: passou (código 0).
- `pnpm -C app test:e2e`: passou, **273 testes em 27,0 min** (com o de preparar o banco; a
  máquina estava com o E2E das outras vagas), sem mudar o app.

Antes dessa última rodada, devolvi o CRLF a quatro arquivos que o `sed -i` tinha passado para
LF (Surpresas). O conteúdo para o git não mudou (`git diff --stat` igual), mas rodei os cinco
de novo assim mesmo. As rodadas anteriores do E2E: uma de 25,8 min, com 3 reprovados por tempo
(`Test timeout of 30000ms exceeded`, com `net::ERR_ABORTED` e `session closed`:
`analise.spec.ts:59` e `repeticao-gravada.spec.ts:213` e `:353`), que passaram sozinhos (4 de
4, com o preparo); e uma de 13,2 min, com 273 passando.

## Surpresas

- **A `concluida_em` não tem restrição de "só avulsa" no banco**, só o comentário da `002`. O
  contrato pedia "copie a regra que `concluida_em` já tem". A `008` deixou o "Não fiz" mais
  protegido que a conclusão.
- **O reporter do Vitest só imprime o `console.info` dos testes que falham.** Para ver o custo
  de um teste que passa, use `--silent=false`.
- **`pnpm test -- <arquivos>` roda a suíte inteira:** o `--` chega ao Vitest e desliga o
  filtro. Use `pnpm test <arquivos>`.
- **O `sed -i` do Git Bash troca CRLF por LF no arquivo inteiro.** O `grep -c $'\r'` não
  mostra isso, e o `git ls-files --eol` mostra (`w/lf`). Quatro arquivos editados assim
  voltaram a CRLF. Para editar em lote, um script Python que lê e grava em binário preserva o
  CRLF.
- **O desmarcar antigo da conclusão numa ocorrência apagaria a linha de uma "Não fiz"** (o
  `delete` da linha igual à série não olhava a marca). O construtor anterior já tinha corrigido
  isso, e a M5 prova que o teste pega.
