# Handoff 07 — Desfazer na API

Estado: **completa**. Os cinco comandos de verificação passam na vaga 1:

- `pnpm -C api check:static`: código 0; type-coverage 100 %; dependency-cruiser sem violação; Semgrep
  com 0 achados. Os arquivos novos estavam no índice (`git add`, sem commit). Na última rodada, nenhum
  "config files produced errors". Numa rodada anterior ele apareceu no `semgrep:test`, com código 0
  (pendência 2);
- `pnpm -C api test`: 20 arquivos e **490 testes** (eram 443);
- `pnpm -C app typecheck`;
- `pnpm -C app lint`: 0 erros e os 2 avisos de sempre, nos arquivos do shadcn;
- `pnpm -C app test:e2e`: 29 testes.

A 004 só foi aplicada no banco de testes da vaga, pelo seed. **O coordenador aplica a 004 no banco
de desenvolvimento.**

**Rebase sobre a `main` `37a57a1` (fases 09, 06 e 10).** Os conflitos no `Instanciador` e em
`registrarRotas` foram resolvidos ficando com os dois lados: a produtividade da 06 e o desfazer.
Nenhum caminho de escrita do `GestorTarefa` passa pelo `percorrer` de `MontagemOcorrencias.ts`,
que a 06 mudou. Ele é puro e só serve à leitura: `montarOcorrencias`, chamada por
`ocorrenciasDoPeriodo` (`GET /ocorrencias`), e `percorrerPesos`, chamada pelo
`GestorProdutividade`, que só lê por `listarDoPeriodo`, sem transação e sem diário. O
`ocorrenciasSchema` exportado só é usado pelo `ValidadorProdutividade`. Por isso os `alvos` e o
`alteracaoId` continuam cobrindo tudo o que é escrito. Depois de `pnpm -C api db:recriar:teste`:
`pnpm -C api test` com 23 arquivos e 544 testes passando, e `pnpm -C api check:static` com código
0 e 0 achados.

## O que ficou pronto

Toda operação que altera tarefas grava, na própria transação, a imagem crua das linhas que vai tocar
e os ids das tarefas que cria. Toda rota que altera responde o `alteracaoId` real. O `DELETE`
passou de 204 para 200 `{ alteracaoId }`. `POST /alteracoes/:id/desfazer` devolve essa imagem com
os mesmos ids e apaga as tarefas criadas, num mecanismo só para todas as operações e escopos (a
divisão do "seguintes" não é caso especial). O diário guarda as `ALTERACOES_GUARDADAS` mais
recentes de cada usuário.

## Contratos para a próxima fase

### Rotas e respostas

| Rota | Sucesso | `alteracaoId` |
|---|---|---|
| `POST /tarefas` | 201 `{ tarefa, alteracaoId }` | desfazer apaga a tarefa criada |
| `PATCH /tarefas/:id` (editar e mover, todos os escopos) | 200 `{ tarefa, alteracaoId }` | desfazer devolve a série original e apaga a nova, no "seguintes" |
| `PUT /tarefas/:id/conclusao` (concluir e desmarcar) | 200 `{ tarefa, alteracaoId }` | |
| `DELETE /tarefas/:id` (todos os escopos) | **200 `{ alteracaoId }`** (era 204 sem corpo) | desfazer devolve a série inteira, mesmo a apagada por ficar sem ocorrência visível |
| `POST /alteracoes/:id/desfazer` | 200 `{ alteracaoId, desfeitaEm }` | não gera alteração nova |

- **`alteracaoId`** é um inteiro positivo (o `bigserial` da tabela `alteracao`), sempre presente,
  nunca `null`. A operação recusada (422 ou 404) não grava nada.
- **`desfeitaEm`** é o instante do relógio do servidor, em ISO com milissegundos e `Z`.
- **Criar também grava alteração.** Depois de criar, a exclusão anterior já não se desfaz.
- **O desfazer não devolve tarefa.** Depois dele, o app recarrega `/ocorrencias` e a produtividade.

**Erros do desfazer** (envelope `{ codigo, errors }`):

| Status | `codigo` | Mensagem | Quando |
|---|---|---|---|
| 401 | `SessaoInvalidaException` | `Sessao invalida ou expirada` | sem sessão |
| 404 | `NaoEncontradoException` | `Alteracao nao encontrada` | não existe, já foi podada ou é de outro usuário |
| 409 | `RegraNegocioException` | `A alteracao ja foi desfeita` | já desfeita (checada primeiro) |
| 409 | `RegraNegocioException` | `So a ultima alteracao pode ser desfeita` | existe uma alteração mais nova do usuário, desfeita ou não |
| 422 | `EntradaInvalidaException` | `id: id deve ser um numero` (e as outras do `id`, iguais às de tarefa) | id da rota inválido |

**"Última"** é a de maior id do usuário. Uma alteração desfeita continua contando. Com A1 e A2,
depois de desfazer A2, A1 responde 409: não há desfazer em vários níveis, como o design §5.9 pede.
Os 409 e 404 não mexem em nada.

### Como uma operação nova grava o diário

Tudo passa por **`GestorTarefa.comDiario`** (privado). Ele roda dentro do `emTransacao` da
operação:

```ts
this.comDiario(repositorio, usuarioId, alvos, agora, aplicar, criadas?)
// -> { resultado, alteracaoId }
```

1. `repositorio.registrador().capturar(usuarioId, alvos)` lê a imagem anterior. A leitura não
   escreve nada, então pode vir antes das recusas.
2. `aplicar()` faz as escritas.
3. `registrador.registrar(usuarioId, antes, criadas(resultado), agora)` grava a alteração e faz a
   poda.

Se qualquer passo lança, a transação inteira volta e nada fica no diário.

**`alvos` (`AlvosAlteracao`)** diz o que a operação vai tocar:

- **`tarefas: [id]`** é a tarefa inteira: a linha de `tarefa` e todas as linhas de `ocorrencia`
  dela. Use quando a operação pode reescrever ou apagar a tarefa. É o caso de editar e mover a
  avulsa, de pôr repetição, de "seguintes" e "todas", de toda exclusão (inclusive "esta", que pode
  apagar a série) e de concluir a avulsa.
- **`ocorrencias: [{ tarefaId, dataOriginal }]`** são linhas de `ocorrencia` pela chave, existindo
  ou não. Use quando a operação só mexe nelas: concluir ou desmarcar uma ocorrência e editar "esta".
  A linha de `tarefa` não entra.
- **`criadas`** são os ids que a operação criou: em criar, a tarefa da resposta; em "seguintes",
  a tarefa da resposta quando o id muda.

Quem acrescentar uma tabela com chave estrangeira para `tarefa` precisa saber disto: **desfazer
apaga e reinsere a linha de `tarefa`** de cada alvo `tarefas`. As filhas que não estão na imagem
somem pela cascata (veja "O que ficou pendente").

`RepositorioTarefa.registrador(): RegistradorAlteracao` só existe dentro do `emTransacao`. Fora
dele, lança `RepositorioException`. O `registrar` do `RepositorioAlteracaoEmBDR` também recusa
rodar sem o cliente da transação.

### O `antes` (jsonb da tabela `alteracao`, migração 004)

```json
{
  "tarefas":     [ <to_jsonb(tarefa)>, ... ],
  "ocorrencias": [ <to_jsonb(ocorrencia)>, ... ],
  "chaves":      [ { "tarefaId": 20, "dataOriginal": "2026-10-02" } ],
  "criadas":     [ 101 ]
}
```

- **As linhas são cruas, com todas as colunas.** Isso inclui `usuario_id`, `criado_em`,
  `atualizado_em`, a `regra` em texto e a `hora` como `time`. Elas voltam por
  `jsonb_populate_recordset(null::tarefa | null::ocorrencia, ...)`, sem lista de colunas. Uma
  coluna que já existia quando a imagem foi gravada volta sem mudar o código. **Uma coluna que não
  existia, não:** o `jsonb_populate_recordset` a preenche com `NULL`, e não com o default. Desfazer
  uma alteração gravada antes de uma migração que acrescente uma coluna `not null` dá 500, e uma
  coluna com default volta nula (veja "O que ficou pendente").
- `ocorrencias` reúne as linhas das tarefas inteiras e as das chaves. Uma chave cuja tarefa também
  está em `tarefas` é descartada, porque já está na imagem.
- **A restauração** (`RepositorioAlteracaoEmBDR.restaurar`) roda em SQL, lendo o `antes` direto da
  linha da alteração, em quatro comandos:
  1. apaga as `criadas` e as `tarefas` (as ocorrências vão em cascata);
  2. reinsere as `tarefas`;
  3. apaga as linhas das `chaves`;
  4. reinsere as `ocorrencias`.
- **O que trava o quê:** o desfazer trava a linha da alteração e depois as tarefas que ela tocou ou
  criou, em ordem de id e com `for update`. **Só depois** ele pergunta se ela é a última. Toda
  operação trava a tarefa antes de escrever. Por isso, uma operação em curso sobre as mesmas
  tarefas termina antes, a alteração dela aparece, e o desfazer responde 409 em vez de sobrescrevê-la.
  Há um teste para isso. Ele não depende de tempo: só libera a operação depois que o
  `pg_stat_activity` mostra o desfazer esperando uma trava (com prazo de 10 s).
- **No outro sentido, a operação que chega durante um desfazer responde 404 para uma tarefa que
  existe.** A restauração faz `delete` + `insert` da linha de `tarefa`, com o mesmo id. A operação
  que esperava no `select ... for update` do `buscarParaAlterar` vê a linha apagada, em READ
  COMMITTED, e não enxerga a reinserida. O resultado é `Tarefa nao encontrada`, sem escrever nada.
  Achado pelo revisor; **o subcoordenador decidiu não consertar agora**: é usuário único, a janela
  é de milissegundos, e o conserto mexe na restauração genérica (veja "O que ficou pendente").

### Assinaturas públicas (API)

- Módulo `api/src/modulos/alteracao/`:
  - `RegistradorAlteracao` (interface):
    - `capturar(usuarioId, alvos): Promise<ImagemAnterior>`;
    - `registrar(usuarioId, antes, criadas, agora): Promise<number>`;
    - os tipos `AlvosAlteracao`, `ImagemAnterior` e `LinhaCrua`.
  - `RepositorioAlteracao` (interface):
    - `emTransacao`;
    - `buscarParaDesfazer(usuarioId, id): Promise<{ desfeita, ultima } | null>`, que faz as travas;
    - `restaurar(usuarioId, id)`;
    - `marcarDesfeita(usuarioId, id, agora)`.
  - `RepositorioAlteracaoEmBDR(pool, cliente?)` implementa as duas interfaces.
  - `GestorAlteracao(repositorio, validador, relogio).desfazer(usuarioId, parametros):
    Promise<AlteracaoDesfeita>`.
  - `ValidadorAlteracao.parametros`, `AlteracaoControlador.desfazer` e o DTO `AlteracaoDesfeita
    { alteracaoId, desfeitaEm }`.
- `TarefaDto.ts`:
  - `ResultadoTarefa(tarefa, alteracaoId: number)`;
  - a classe nova `ResultadoExclusao { alteracaoId }`.
- `GestorTarefa.excluir` devolve `Promise<ResultadoExclusao>`.
- Instanciador: `getGestorAlteracao()`, `getRepositorioAlteracao()` e `getValidadorAlteracao()`.
  O `RepositorioTarefaEmBDR` não mudou de construtor: ele cria o registrador com o próprio cliente.
- Rota: `POST /alteracoes/:id/desfazer`, com autenticador.

### O retrato usado nos testes

O retrato de um usuário (`retrato()` nos dois specs de `GestorAlteracao`) tem quatro partes:

- as linhas cruas de `tarefa` (`to_jsonb`, em ordem de id);
- as linhas cruas de `ocorrencia` das tarefas dele;
- `GET /ocorrencias` (`listarOcorrencias`) num intervalo largo. É `2026-01-01..2035-12-31` no
  spec de casos e `2030-09-01..2032-06-30` na sequência;
- `GET /tarefas/:id` (`buscarPorId`) de cada tarefa.

Os testes usam três instantes diferentes: um para preparar, outro para a operação e outro para
desfazer. Assim, um `atualizado_em` que não voltasse aparece na comparação.

## TDD (etapa vermelha, por comportamento)

Escrevi a migração 004 e esboços que só compilavam: um `GestorAlteracao.desfazer` que devolvia um
resultado sem fazer nada e um `RepositorioAlteracaoEmBDR` vazio. Depois escrevi os specs e os rodei
contra o código da fase 05. Foram **54 falhas, todas por comportamento**:

- **`alteracaoId` real** (criar, editar, mover, concluir, desmarcar, nos dois specs de tarefa):
  `expected null to deeply equal Any<Number>`.
- **`DELETE` 200:** `expected 204 to be 200`.
- **Os 29 casos de operação e escopo**, o critério do "seguintes", a exclusão "todas" da massa e
  a sequência aleatória: `A resposta nao trouxe um alteracaoId numerico: {... "alteracaoId":null}`.
  Nas exclusões, a resposta era `undefined`.
- **404 da inexistente:** `promise resolved "AlteracaoDesfeita{…}" instead of rejecting`.
- **404 da de outro usuário:** `expected EntradaInvalidaException … to be an instance of
  NaoEncontradoException`, porque o `alteracaoId` nulo virava id inválido.
- **409 (não é a última, já desfeita), "não grava alteração nova", 422 recusada, poda:** o
  `alteracaoId` nulo, como acima.
- **Rota:** sem a rota, o Express respondia HTML (`Unexpected token '<'`), no 401 e no 404/422.
- **O 422 do id inválido** já seria atendido pelo validador real. O vermelho dele foi um artefato
  do esboço, que lançava de forma síncrona. O teste é uma guarda.
- **Escritos depois do verde:**
  - "a operação que falha depois de gravar o diário não deixa alteração", com o vermelho em M9;
  - "espera a operação em curso … e responde 409", com o vermelho em M13.

**Mutações** depois do verde, uma de cada vez. O script e as cópias ficaram em `api/.mutacoes/`, o
`md5sum -c` conferiu a restauração e a pasta foi apagada:

| Mutação | Falharam (de 47 nos specs de alteracao) |
|---|---|
| M1 a imagem sem as ocorrências das tarefas inteiras | 18, inclusive a sequência |
| M2 a restauração sem apagar as `criadas` | 8 (criar, "seguintes", critério do "seguintes", sequência) |
| M3 "esta" (edição) sem alvo | 4 |
| M4 a conclusão da ocorrência sem alvo | 5 |
| M5 `ultima` sempre verdadeira | 6 (inclusive o HTTP e a concorrência) |
| M6 sem checar a desfeita | 2 |
| M7 sem poda | 2 |
| M8 a poda sem filtrar o usuário | 1 |
| M9 o registrador no pool, fora da transação | 1 (falha depois do diário) |
| M10 a restauração sem apagar as linhas das chaves | 7 |
| M11 a imagem sem as linhas das chaves | 5 |
| M12 a restauração sem reinserir as tarefas | 26 |
| M13 o desfazer sem travar as tarefas | 1 (a concorrência). Reconfirmada em 3 de 3 rodadas depois da troca da espera fixa de 300 ms pela sondagem do `pg_stat_activity` |
| M14 a exclusão "esta" com a imagem só da chave | 7 (inclusive "esta que apaga a série") |
| M15 o "seguintes" sem anotar a tarefa criada | 6 |
| M16 sem marcar a desfeita | 3 |
| M17 a busca da alteração sem filtrar o usuário | 1 (404 do outro usuário) |

## Decisões que o contrato não fechava

1. **O relógio é injetado, sem `now()` do banco.** `criada_em` usa o `agora` do `Relogio` que o
   `GestorTarefa` já recebe, o mesmo instante do `atualizado_em` da operação. `desfeita_em` usa o
   `Relogio` injetado no `GestorAlteracao`. Os motivos: é o padrão do projeto (decisões da 02), os
   testes ficam determinísticos e nenhuma regra lê o relógio. O Semgrep não acha nada.
2. **O registrador lê as linhas pela chave**, em vez de recebê-las do gestor. O contrato diz que
   "ele recebe as linhas antes da mudança"; aqui ele recebe as chaves e as lê cruas (`to_jsonb`) na
   mesma transação, depois da trava. Assim, a restauração é exata coluna a coluna (inclusive
   `criado_em`, microssegundos e a `regra` em texto), sem passar pelas entidades, que não têm todas
   as colunas.
3. **A unidade é a tarefa inteira**, e não cada linha tocada, em toda operação que pode reescrever
   ou apagar a tarefa. A exclusão "esta" também captura a série inteira, porque pode apagá-la. Ela
   já lia todas as linhas da série (`apagarSeNadaVisivel`), então o custo é da mesma ordem. Só
   concluir, desmarcar e editar "esta", as ações mais frequentes, guardam uma linha.
4. **O id criado no "seguintes" é o da tarefa da resposta, quando difere do original.** O handoff
   05 garante isso. Os testes cobrem os quatro sabores de "seguintes" (M15).
5. **Corpo do desfazer:** `{ alteracaoId, desfeitaEm }`. O contrato só dizia "200".
6. **A ordem dos 409:** "já desfeita" vem antes de "não é a última".
7. **`alteracao.usuario_id` tem `on delete cascade`.** Com a restrição padrão, um usuário que já
   fez qualquer coisa nunca mais poderia ser excluído, porque o diário sempre tem linhas. As tarefas
   continuam segurando o usuário, como antes.
8. **Concorrência:** um teste cobre a trava das tarefas antes da checagem da "última".

## Desvios do contrato e arquivos fora da lista

- **Testes de fases anteriores que mudaram**, porque o contrato manda trocar o comportamento (e não
  para fazê-los passar):
  - `GestorTarefa.spec.ts`:
    - 5 asserções `expect(resultado.alteracaoId).toBeNull()` viraram
      `toEqual(expect.any(Number))`;
    - 2 asserções `excluir(...).resolves.toBeUndefined()` viraram
      `resolves.toEqual({ alteracaoId: expect.any(Number) })`. A segunda ("esta: some só a
      ocorrência pedida") só apareceu na suíte inteira, depois do verde.
  - `TarefaControlador.spec.ts`:
    - `alteracaoId: null` virou `expect.any(Number)` em 4 lugares;
    - `204` virou `200`, com o corpo `{ alteracaoId }`, em 2 lugares;
    - o nome "… e exclui (204) uma tarefa" virou "(200)".

  Nenhum teste foi apagado nem afrouxado além disso.
- **`api/sql/teste/001-limpar-tabelas.sql`** ganhou `alteracao` no `truncate`, como o comentário do
  arquivo pede para tabelas novas. Fora da lista do contrato, mas é uma linha só.
- **Arquivos de spec novos:**
  - `api/spec/modulos/alteracao/GestorAlteracao.spec.ts`;
  - `GestorAlteracao.sequencia.spec.ts`: a sequência aleatória ficou num arquivo próprio, com
    seed próprio e o usuário 3, como o de invariantes da 05, e com
    `describe("GestorAlteracao") > describe("desfazer")`;
  - `AlteracaoControlador.spec.ts`.
- **Contrato incompleto na seção "Leia".** Além do que ela lista, li:
  - `docs/plano/v1/decisoes.md` (fases 02, 04 e 05, que o prompt apontou) e o design §3.1 e §9;
  - o código e os specs do módulo `tarefa`, as rotas e o `Instanciador`;
  - as migrações 002 e 003, a massa e o seu README, o seed (só a linha da migração);
  - as exceções, `entrada.ts`, o `Relogio`, a configuração do dependency-cruiser, as regras do
    Semgrep, o `eslint.config.mjs` e o `tsconfig`;
  - o `RepositorioUsuarioEmBDR` (exclusão de usuário com chave estrangeira);
  - os contratos 12 e 15, por grep, para ver o que consomem do desfazer.
- **Desvio de processo:** a primeira rodada de `check:static` redirecionou a saída para
  `/tmp/cs07.log`, **fora da raiz**. O arquivo só tinha a saída das ferramentas e foi apagado em
  seguida. As outras sondas (`api/.check-static-07.log`, `api/.mutacoes/` e
  `api/.editar-openapi.py`) ficaram dentro da raiz e foram apagadas.

## Pendências recebidas

1. **Semgrep e os arquivos rastreados:** os arquivos novos estavam no índice nas rodadas de
   `check:static`. Resultado: 0 achados.
2. **"config files produced errors":** apareceu uma vez, no `semgrep:test`, com código 0. A rodada
   final saiu limpa.
3. **Parser de `date[]`:** não se aplica. A imagem é jsonb, e nada volta do banco como `date[]`. O
   `capturar` só **envia** `$3::date[]` como parâmetro, no `unnest` das chaves.
4. **`api/scripts/migrar.cjs`:** não mexi.

## O que ficou pendente

- **O coordenador aplica a 004 no banco de desenvolvimento** (`pnpm -C api db:migrar`).
- O `api/docs/openapi.html` não foi regenerado, como nas fases anteriores. O `openapi.yaml` foi
  editado preservando o CRLF; o YAML e os 38 `$ref` foram conferidos com um script. A versão
  passou a `0.5.0` (a 06 usou a `0.4.0`), e a descrição de `info` cita o desfazer.
- **O design §8.3** diz só "imagem das linhas tocadas e ids criados". O formato exato está aqui e
  no comentário da migração. Se o coordenador quiser, ele pode levar o formato ao design.
- **A operação que chega durante um desfazer responde 404 para uma tarefa que existe** (veja "O
  que trava o quê"). Decisão do subcoordenador: fica assim por ora. Se voltar a importar, o conserto
  é restaurar a linha de `tarefa` por `update` quando ela existe, em vez de `delete` + `insert`, o
  que exige listar as colunas ou montar o `update` a partir do jsonb.
- **Para o futuro, o schema que muda depois da imagem gravada:**
  - **Tabelas filhas:** uma tabela nova com chave estrangeira para `tarefa` e `on delete cascade`
    não entra na imagem. Desfazer uma operação que captura a tarefa inteira apagaria as linhas
    filhas. Quem criar essa tabela precisa estender `capturar` e `restaurar`.
  - **Colunas novas:** a imagem gravada antes de uma migração não tem a coluna nova, e o
    `jsonb_populate_recordset` a preenche com `NULL`, e não com o default. Desfazer essa alteração
    dá 500 se a coluna for `not null`, e a devolve nula se ela tiver default. Quem acrescentar uma
    coluna a `tarefa` ou `ocorrencia` precisa, na mesma migração, completar o `antes` das
    alterações guardadas com o valor da coluna, ou apagar o diário. São no máximo
    `ALTERACOES_GUARDADAS` por usuário, e só a última se desfaz.

## Números medidos

O contrato não pediu medição. Para referência:

- **Sequência aleatória** (semente 20261007, 100 passos, usuário 3), com a contagem impressa em
  `--reporter=verbose`:

  ```
  {"criar":11,"avulsa: editar":4,"avulsa: mover":5,"avulsa: repetir":3,"avulsa: concluir":5,
   "avulsa: excluir":3,"ocorrencia: concluir":16,"excluir esta":6,"excluir seguintes":6,
   "excluir todas":3,"editar esta":14,"editar seguintes":13,"editar todas":8,"recusadas":3}
  ```

  O tempo foi de 2,6 a 6,1 s nas rodadas. Cada passo:
  - aplica a operação;
  - confere que o diário ganhou exatamente ela, com a poda;
  - confere que a alteração anterior responde 409;
  - desfaz e compara o retrato;
  - aplica de novo, para o estado andar.

  A recusada confere que o diário e o retrato não mudaram. Há guardas de cobertura: pelo menos 2 de
  cada tipo.
- **Os specs de alteracao:** 47 testes em cerca de 10 s, contando o seed. Suíte inteira da API: 31 a
  54 s nas rodadas desta máquina.

## Surpresas

- **O `sed -i` do Git Bash troca CRLF por LF.** Os arquivos da cópia de trabalho misturam os dois. As
  edições por script normalizaram para LF e devolveram o CRLF onde ele estava. O git avisa "LF will
  be replaced by CRLF", e o aviso é inofensivo, como na 05.
- **Um hook recusa comandos de shell acima de 7500 bytes.** As edições grandes foram feitas com a
  ferramenta de edição ou com scripts gravados pelo Write e apagados depois.
- **Uma rodada da suíte inteira levou 19 s, e outras levaram de 31 a 54 s**, com os mesmos testes.
  A variação parece vir da carga da máquina (outras vagas rodando).
