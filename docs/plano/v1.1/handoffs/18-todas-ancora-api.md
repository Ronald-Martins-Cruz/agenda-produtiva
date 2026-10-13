# Handoff 18 — "Todas" ancorado na ocorrência, na API

Estado: **completa**. Os cinco comandos de verificação passam na vaga 2:
- `pnpm -C api check:static`: código 0, Semgrep com 0 achados, type-coverage 100 %;
- `pnpm -C api test`: 23 arquivos e **569 testes** (eram 544);
- `pnpm -C app typecheck`;
- `pnpm -C app lint`: 0 erros e 3 avisos, todos em arquivos que esta fase não toca;
- `pnpm -C app test:e2e`: 161 testes. Nenhum E2E afirmava a âncora antiga.

Não houve migração, e o app não mudou.

## O que ficou pronto

Com "Todas as tarefas", a API grava a regra ancorada na ocorrência editada ou arrastada, na
data nova dela, e a série continua desde o começo, na primeira data dessa regra a partir do
início antigo andado *d* dias. "Anual em 6 de outubro" pedida na de 06/10 fica em 6 de outubro,
e a mensal no dia 15 arrastada de 15/11 para 05/12 passa para o dia 5. Com a data mudada, uma
`repeticao` igual à da série vale como veio em "seguintes" e "todas". O design §3.1 e o
`openapi.yaml` dizem isso.

## Contratos para a próxima fase

### A função do motor (`api/src/modulos/repeticao/MotorRepeticao.ts`)

```ts
inicioAncorado(repeticao: Repeticao, ancora: DataCivil, limite: DataCivil):
  { repeticao: Repeticao; inicio: DataCivil; ancora: DataCivil }
```

- **`ancora` devolvida** é a âncora efetiva *A\**, `normalizarInicio(repeticao, ancora)`: a
  própria âncora se ela casa com a regra contada a partir dela, ou a primeira data seguinte que
  casa. Exemplos: "seg e qua" pedida numa terça vai para a quarta, e a "primeira terça" pedida
  na segunda terça vai para a primeira terça do mês seguinte.
- **`inicio`** é *S'*: a primeira data ≥ `limite` da série que passa por *A\**, estendida para
  trás. Ela tem os mesmos dias da semana, o mesmo dia do mês (e os meses sem ele ficam de fora),
  o mesmo dia da semana e ordinal, o mesmo dia e mês (29/02 só nos bissextos) e a mesma fase do
  "a cada *N*" que *A\**. Nunca passa de *A\**.
- **`repeticao`** volta igual (uma cópia). *S'* e *A\** têm o mesmo dia do mês, dia da semana,
  dia e mês e fase, então a regra gravada com o início *S'* já fixa o que vem da data. Não
  existe ajuste a fazer na estrutura.
- **Bordas:**
  - o término é ignorado, como no `normalizarInicio`, e quem grava confere se sobra ocorrência
    desde *S'*;
  - o motor lança `RangeError` quando *A\** passaria de 9999-12-31;
  - o motor espera `limite ≤ ancora`, o que vale sempre no `GestorTarefa`, porque *S* ≤ *O*.
    Com o limite depois da âncora, o início é *A\**;
  - o custo é constante por frequência, sem andar dia a dia: são no máximo duas semanas na
    semanal, ~12 meses na mensal (o dia 31) e ~8 anos na anual (o 29/02 com 2100 no meio).

### A regra de "todas", como ficou (`GestorTarefa.editarTodas` → `serieAncorada`)

Termos: série *R* desde *S*, ocorrência *O* = `dataOriginal`, *d* = `data` − *O* (0 sem
`data`), âncora *A* = *O* + *d*.

1. **`repeticao: null`:** não mudou. A série vira avulsa em *S* + *d*.
2. **Sem regra nova e *d* = 0:** a série fica com *R* e *S* (edição de título, hora, peso ou
   descrição). As edições individuais continuam sendo descartadas, como antes.
3. **Sem regra nova e *d* ≠ 0:** *R'* = `deslocar(R, O, d).repeticao` (ver o cálculo abaixo).
4. **Com regra nova** (diferente da da série, ou igual com *d* ≠ 0), *R'* é ela como veio.
5. Depois, `inicioAncorado(R', A, S + d)` dá *S'*, e a série é gravada com *R'* desde *S'*. O
   `em` fica como veio (no caso 3, ele andou *d*). O COUNT conta a partir de *S'*. Sem ocorrência
   desde *S'*, a resposta é 422 `repeticao: a repeticao termina antes da primeira ocorrencia`.
   Se *S* + *d* ou o `em` andado saem de 0001..9999, 422 `data: a serie sairia das datas
   suportadas`.
6. As conclusões e exclusões passam pelo `migrarExcecoes` sem mudança: andam *d* e ficam onde
   a data existe em *R'* desde *S'*.

### A regra de "seguintes", como ficou

Igual à da fase 05, menos a `repeticaoPedida`. A série nova começa em
`normalizarInicio(R', A)`, com *R'* = `deslocar(restanteApos(R, S, O), O, d)` sem regra nova, ou
a regra nova como veio. Mudou um caso só: a `repeticao` igual à da série com *d* ≠ 0 agora é
regra nova. Ela não passa pelo `deslocar`, e o COUNT recomeça (não é mais o `restanteApos`).

### `repeticaoPedida(serie, repeticao, { escopo, dias })`

| `repeticao` no corpo | "esta" | "seguintes" e "todas" com *d* = 0 | "seguintes" e "todas" com *d* ≠ 0 |
|---|---|---|---|
| ausente | não muda | não muda | não muda (anda com `deslocar`) |
| igual à da série (RRULE canônica desde *S*) | não muda (aceita) | não muda | **vale como veio** |
| diferente | 422 | vale como veio | vale como veio |
| `null` | 422 | vira avulsa | vira avulsa |

### O que a fase 19 precisa mandar no `PATCH`

- **A regra própria da série, que o usuário não mexeu (só a data mudou):** não mande
  `repeticao`, em nenhum escopo. A API a anda com o `deslocar` a partir da ocorrência, e é isso
  que a tela deve mostrar.
  - Em "todas", mandar a regra **já andada**, igual à que a tela mostra, dá o mesmo resultado:
    com *d* ≠ 0 ela vale como veio, ancorada em *A*.
  - Em "seguintes" com "após *N*", **não** dá o mesmo resultado. Sem `repeticao`, a série nova
    recebe `deslocar(restanteApos(…))`, só com as ocorrências que faltavam. Com a regra andada e
    *d* ≠ 0, ela vale como veio, e a contagem recomeça. Exemplo: diária 10 vezes desde
    13/11/2028, "seguintes" na de 16/11 levada a 17/11. Sem `repeticao`, a nova tem 7 e o total
    continua 10. Com a regra andada, a nova tem 10 e o total vira 13. O teste "seguintes com a
    mesma repeticao no corpo e a data mudada vale como veio" afirma isso, e vale também para a
    semanal.
  - Mandar a regra **original, sem andar**, com *d* ≠ 0, também muda o resultado: ela fica como
    veio, e os dias da semana não andam.
  - Por isso, quando o usuário não escolheu uma regra, a 19 não manda nem a andada nem a
    original.
- **Um atalho ou um "Personalizar" que o usuário escolheu** (por exemplo "Todos os dias úteis"
  ou "Anual em 6 de outubro"): em "seguintes" e "todas", mande sempre, mesmo igual à regra da
  série (com "esta", veja abaixo). Com *d* = 0, a igual
  é inofensiva (conta como não enviada). Com *d* ≠ 0, é o único jeito de ela não andar.
- **A `repeticao` enviada com *d* ≠ 0 (igual à da série ou não) vale inteira**, inclusive o
  término. O `em` não anda *d* dias, como andaria sem `repeticao` no `deslocar`, e um `em` antes
  de *A\** corta a ocorrência editada. Em "todas", se o `em` vem antes do início *S'*, a
  resposta é 422 `repeticao: a repeticao termina antes da primeira ocorrencia`. Se ele cai
  entre *S'* e *A\**, a série fica, sem a ocorrência. O "após *N*" conta a partir de *S'*, e
  também pode cortá-la (ver "A ocorrência pode sumir depois de salvar", abaixo).
- **"Esta tarefa":** só a `repeticao` igual à da série **sem andar** é aceita. A regra andada é
  diferente da da série quando os dias da semana, o ordinal ou o `em` (que vira `em` + *d*)
  mudam, e aí a resposta é 422
  `repeticao: a repeticao nao muda com o escopo esta`. Com "esta", não mande a regra andada.
- **`data`:** continua indo só quando o usuário muda a data (emenda da fase 05). A âncora é
  `dataOriginal + d`. A ocorrência já movida com "esta" continua nas pendências (escopo §3).
- **Depois de salvar:** recarregue `/ocorrencias`. Em "todas", a ocorrência fica em *A\**: em
  *A* quando a regra casa com *A*, e sempre em *A* sem regra nova. A exceção é o término cortar
  *A\**. **A tela não pode supor que a ocorrência aberta continua existindo depois de salvar**
  (ver abaixo).

### A ocorrência pode sumir depois de salvar (pendência, decisão do subcoordenador)

Quando o término de *R'* corta *A\**, a ocorrência editada ou arrastada some da série, sem 422,
porque a série ainda tem outras ocorrências. O subcoordenador decidiu que é consequência aceita do
contrato (item 4: o "após *N*" conta a partir de *S'*) e vira pendência, não defeito. O caso não
é tão estreito:

- **No arraste, sem regra nova**, quando o deslocamento não é exato e a série tem "após *N*":
  dias 29 a 31 e 29/02. Exemplo medido com o motor: mensal no dia 31, 3 vezes desde 31/01/2027
  (31/01, 31/03 e 31/05). Arrastar a de 31/05 para 01/06 com "todas" grava o dia 1 com COUNT=3
  desde 01/02, ou seja, 01/02, 01/03 e 01/04, e a de 01/06 fica fora. Também na semanal a cada
  *N* semanas, quando um dia da regra, andado *d*, passa do sábado (achado na segunda revisão):
  a cada 2 semanas (seg, sex e sáb), 2 vezes, desde sáb 10/10/2026 (10/10 e 19/10); arrastar a
  de 19/10 para 21/10 com "todas" grava dom, seg e qua desde 18/10, 2 vezes (18/10 e 19/10), e a
  de 21/10 some: para o usuário, a tarefa parece ter ficado em 19/10.
- **Com mais frequência, com uma regra nova com "após *N*"** em que *S'* fica muito antes de
  *A\**. Exemplo: diária desde 01/01/2026, "todas" na de 06/10 com "Mensal na primeira terça, 5
  vezes". A série vai de 06/01 a 05/05 (06/01, 03/02, 03/03, 07/04 e 05/05), e a de 06/10 some,
  sem 422.
- **Com um `em` enviado** antes de *A\** (item anterior).

Depois de salvar, a tela da 19 tem de lidar com a ocorrência aberta que não existe mais (por
exemplo, ao voltar para os detalhes dela).

### O cálculo exato do `deslocar(R, O, d)` (a regra própria andada que a tela mostra)

A data nova é *A* = *O* + *d*. O intervalo não muda, e a fase do "a cada *N*" passa a contar de
*A*.

| Frequência | A regra andada |
|---|---|
| diária | igual |
| semanal | cada dia `(dia + d) mod 7` (0 = domingo), em ordem crescente. (seg, qua) +2 → (qua, sex); (seg, qua) −1 → (dom, ter) |
| mensal no dia do mês | igual; o dia passa a ser o de *A* ("dia 8") |
| mensal ordinal | o dia da semana é o de *A*. O ordinal fica −1 se a regra era −1 e *A* é a última daquele dia da semana no mês; senão, é o ordinal de *A* no mês (1 a 4), e um 5º dia da semana vira −1 |
| anual | igual; o dia e o mês passam a ser os de *A* |
| término | `em` → `em` + *d*; `apos N` e `nunca` iguais |

Exemplo do escopo: "Mensal no dia 6, 3 vezes", com a de 06/11 levada a 08/11, mostra "Mensal no
dia 8, 3 vezes". A API grava `BYMONTHDAY=8;COUNT=3` em "todas", desde a primeira data do dia 8
que não fica antes do início antigo andado 2 dias.

### Assinaturas públicas

- `MotorRepeticao.inicioAncorado` (nova, acima).
- `GestorTarefa`: as públicas não mudaram. As privadas que mudaram são `repeticaoPedida`, que
  agora recebe `{ escopo, dias }`, e a nova `serieAncorada(serie, pedido, repeticao, limite)`.
  O `serieNova`, o `migrarExcecoes` e o `editarSeguintes` ficaram iguais.
- HTTP: o corpo e as respostas do `PATCH /tarefas/:id` não mudaram, só o que eles fazem. O
  `openapi.yaml` ganhou o exemplo `moverTodas` e as descrições novas.

## TDD (etapa vermelha, por comportamento)

- **`inicioAncorado`, exemplos e referência:** com um stub que devolvia a âncora como início,
  11 dos 13 testes falharam pelo valor (`expected '2026-10-06' to be '2026-01-06'` e outros). Os
  dois que passaram são os casos em que o início é a própria âncora. A primeira rodada da
  referência falhou por um índice de teste fora do calendário ingênuo (infraestrutura), que
  corrigi limitando o limite sorteado. Depois disso, ela ficou verde com a implementação.
- **Tabela do `GestorTarefa.spec.ts`**, contra o código da fase 05:
  - anual: `expected '2026-10-01' to be '2026-10-06'` (mesma RRULE, início diferente);
  - mensal ordinal desde 01/10: `BYDAY=1TH` no lugar de `1TU`;
  - mensal no dia do mês: `BYMONTHDAY=1` no lugar de `6`;
  - a cada 2: `expected '2026-10-01' to be '2026-10-02'` (mesma RRULE);
  - mensal ordinal desde 01/01: `BYDAY=1TH` no lugar de `1TU`;
  - arrastar a mensal no dia 15: `BYMONTHDAY=4` no lugar de `5`;
  - 2ª terça para quinta: `BYDAY=3TH` no lugar de `2TH`;
  - dias úteis com "todas": `BYDAY=SU,WE,TH,FR,SA` no lugar de `MO,TU,WE,TH,FR`;
  - primeira ocorrência: passou, como o contrato pede (é a regressão protegida).
- **"seguintes" com a repetição igual e a data mudada** (o teste trocado e o dos dias úteis):
  `expected TarefaDto{…} to deeply equal ObjectContaining{…}` (`apos 7` no lugar de `apos 10`,
  e os dias andados).
- **Guardas que já passavam** (regressão): "seguintes" com a igual e *d* = 0, e "esta" com a
  igual e a data mudada. O vermelho delas são os erros plantados R1 e R2 abaixo.
- **Invariante nova:** nasceu depois do código. O vermelho dela é o `editarTodas` antigo
  plantado.

**Erros plantados** (um de cada vez, desfeitos de uma cópia guardada dentro de `api/` e
conferidos com `diff`):

| Mutação | O que pegou |
|---|---|
| M1 semanal com `>` no lugar de `>=` no limite | referência: 7 de 300 casos |
| M2 mensal sem alinhar a fase (começa no mês do limite) | referência: 48 de 300 |
| M3 29/02 vira 28/02 na anual (só no `inicioAncorado`) | referência: 4 de 300, e o exemplo do 29/02 |
| M4 âncora sem `normalizarInicio` | referência: 112 de 300, e o exemplo de "seg e qua" |
| M5 diária com `ceil` | referência: 33 de 300, e o exemplo do "a cada N" |
| `ceil` no lugar de `floor` no passo da mensal | **sobrevive, e é equivalente**: começar o laço um mês antes só custa uma volta, porque o dia ainda é filtrado por `>= limite` |
| **`editarTodas` antigo inteiro** (o do contrato) | **invariante nova: pega** em 5 das 20 sequências, com `a ancora nao e ocorrencia da serie` (ex.: `ancora 2031-03-25, regra …BYMONTHDAY=19…, inicio 2031-03-19`). O código antigo passava em todas as outras invariantes |
| R1 a igual com *d* = 0 também vale como veio | "seguintes … sem mudar a data …" |
| R2 "esta" contando a igual com *d* ≠ 0 | "esta: aceita a mesma repeticao com a data mudada …" (vira 422) |
| R3 sem o atalho de *d* = 0 sem regra nova | **sobrevive, e é equivalente**: `deslocar(R, O, 0)` é *R*, e o início ancorado volta a *S*. O atalho só deixa explícito o item 6 do contrato |

## Testes cuja expectativa mudou

- `GestorTarefa.spec.ts › editar ›` "seguintes com a mesma repeticao no corpo e o mesmo que sem
  ela: a nova conta so as que faltam". Ele **virou** "seguintes com a mesma repeticao no corpo e
  a data mudada vale como veio: a nova recomeca a contagem". A entrada é a mesma
  (`diariaVezes(10)` e a data +1). A expectativa passou de `diariaVezes(7)` para
  `diariaVezes(10)`, com um comentário que cita a fase 18. Troquei o título junto, porque o
  antigo afirmava o contrário. A garantia antiga, para *d* = 0, ficou num teste novo logo
  abaixo ("… sem mudar a data, e o mesmo que sem ela …").
- Nenhum outro. Os testes de "todas" que já existiam caem na primeira ocorrência, em *d* = 0 ou
  em deslocamentos exatos, e o resultado é o mesmo. Nenhum teste foi apagado.

## Os testes novos

- `MotorRepeticao.spec.ts › inicioAncorado`: 12 de exemplo e 1 de referência. A referência usa
  300 regras, semente `20261009` (`SEMENTE + 3`), as quatro frequências, intervalos de 1 a 4,
  âncoras com as bordas do gerador da fase 03 (29/02, dia 31, dia 30, 28/02), limite até 1500
  dias antes (15 % igual à âncora) e término qualquer. A referência é a ingênua do contrato:
  *A\** é a primeira data desde a âncora que casa pelo predicado ingênuo, e *S'* é a menor *X*
  em [limite, *A\**] que casa consigo mesma, passa por *A\** e tem a mesma `paraRrule`. Na falha,
  a mensagem traz a semente e os 5 primeiros casos. As guardas pedem as quatro frequências e
  mais de 150 casos em que o início volta antes da âncora.
- `GestorTarefa.spec.ts › editar`:
  - os 9 da tabela ("todas: …"), cada um com a regra gravada, o início, as ocorrências
    listadas e uma conclusão antes e outra depois da ocorrência editada;
  - "seguintes: os dias uteis enviados com a data mudada valem como vieram …";
  - "seguintes … sem mudar a data …";
  - "esta: aceita a mesma repeticao com a data mudada …".
- `GestorTarefa.invariantes.spec.ts`: a invariante nova, `conferirAncora`, roda em toda
  "seguintes" e "todas" que deixa uma série. Confere que *A\** (`normalizarInicio` da regra
  gravada a partir de `dataOriginal + d`) é ocorrência da série gravada, sem o término. Se o
  término não corta *A\** e ela cai na janela, confere que ela aparece. A única dispensa é uma
  exclusão migrada que caiu exatamente nela quando *A\** ≠ *A*. A guarda pede mais de 40 âncoras
  conferidas na tela.

## Tabela de exemplos, medida (datas de 2026, usuário 3)

| Série | Pedido "todas" | Antes (fase 05) | Agora: regra | Agora: início | Ocorrências conferidas (com conclusão) |
|---|---|---|---|---|---|
| diária desde 01/10 | na de 06/10, anual | `YEARLY`, início 01/10 | `FREQ=YEARLY` | 06/10 | 06/10/2026, 06/10/2027 ✓ (03/10 some) |
| diária desde 01/10 | na de 06/10, mensal ordinal 1 | `BYDAY=1TH` | `BYDAY=1TU` | 06/10 | 06/10, 03/11 ✓, 01/12 |
| diária desde 01/10 | na de 06/10, dia do mês | `BYMONTHDAY=1` | `BYMONTHDAY=6` | 06/10 | 06/10, 06/11 ✓, 06/12 |
| diária desde 01/10 | na de 06/10, a cada 2 | `INTERVAL=2`, início 01/10 | `INTERVAL=2` | 02/10 | 02, 04 ✓, 06, 08, 10/10 (09/10 some) |
| diária desde 01/01 | na de 06/10, mensal ordinal 1 | `BYDAY=1TH` | `BYDAY=1TU` | 06/01 | 06/01, 03/02 ✓, 03/03 … 06/10, 03/11 ✓ |
| mensal dia 15 desde 15/10 | 15/11 → 05/12 | `BYMONTHDAY=4`, início 04/11 | `BYMONTHDAY=5` | 05/11 | 05/11, 05/12 ✓, 05/01 (15/10 e 15/12 somem) |
| 2ª terça desde 13/10 | 10/11 → 12/11 | `BYDAY=3TH`, início 15/10 | `BYDAY=2TH` | 12/11 | 12/11, 10/12 ✓, 14/01 (13/10 some) |
| dias úteis desde 05/10 | 07/10 → 09/10 com a regra | `BYDAY=SU,WE,TH,FR,SA` | `BYDAY=MO,TU,WE,TH,FR` | 07/10 | 07, 08 ✓, 09, 12 … 16/10 (08/10 → sáb some) |
| na primeira ocorrência | mensal 15/10 → 05/11; diária → "seg e qua" | iguais | `BYMONTHDAY=5`; `BYDAY=MO,WE` | 05/11; 07/10 | iguais a antes |

## Decisões que o contrato não fechava

1. **O `inicioAncorado` devolve a regra sem mudança.** O contrato pedia "a regra com o que vem
   da data já fixado". Como *S'* tem o mesmo dia do mês, dia da semana, dia e mês e fase que
   *A\**, a regra gravada com *S'* já fixa tudo isso, e a estrutura não precisa de ajuste. A
   RRULE continua sendo regravada pelo repositório a partir do início.
2. **"Esta" não muda com a data:** a igual à da série nunca conta lá, com qualquer *d*. Assim, o
   formulário que reenvia a regra sem mudar nada continua passando.
3. **A invariante nova vale também para "seguintes"**, e não só para "todas". É a mesma
   propriedade, porque "seguintes" já ancorava, e ela não custa nada a mais.
4. **A invariante dispensa um caso:** a exclusão de outra ocorrência que andou *d* dias e caiu
   exatamente em *A\** quando *A\** ≠ *A*. É o comportamento certo (as exclusões migram), mas
   deixaria *A\** invisível.
5. **`afterEach` no `describe("GestorTarefa")`** do `GestorTarefa.spec.ts`, que apaga as tarefas
   do usuário 3 depois de cada teste. Os exemplos usam as datas de 2026 do contrato. Com o
   usuário 1, entrariam nas listagens de outubro de 2026 da massa. O usuário 3 não tem tarefa na
   massa, mas o teste "conclui so a ocorrencia pedida…" (de `definirConclusao`) lista o
   usuário 3 em 06–07/10/2026 sem filtrar pela tarefa, e quebraria com as séries que sobrassem.
   O hook só toca no usuário 3, no banco de testes.
6. **O atalho de *d* = 0 sem regra nova ficou**, mesmo sendo equivalente (R3), para o item 6 do
   contrato ficar escrito no código.

## Pendências recebidas

- **"Mensagem com o campo errado" (fase 05):** não mexi no prefixo. Com a âncora, o 422 `a serie
  ficaria sem nenhuma ocorrencia visivel` **deixou de ser possível sem uma `repeticao` no
  corpo**, então o prefixo `repeticao:` passou a estar sempre certo.
  - Sem regra nova, *A* casa com *R'* (o `deslocar` o garante) e a ocorrência *O*, que não
    estava excluída, anda até *A*.
  - Se o término não corta *A*, *A* aparece. O `em` andou *d*, então só o COUNT corta.
  - Se o COUNT corta, *R'* tem *N* datas antes de *A* e a original tinha no máximo *N* − 1 antes
    de *O*. Ao menos uma dessas *N* não tem correspondente e não pode estar excluída.
  - Em "seguintes" sem regra nova, a série nova começa em *A*.

  O caso que sobra é a `repeticao` enviada (nova, ou igual com *d* ≠ 0), em que o prefixo
  aponta o campo enviado. A pendência pode sair do ESTADO.
- Semgrep: sem `PermissionError` nas rodadas desta fase.
- Nenhum arquivo novo, então não precisei de `git add` antes do Semgrep.

## O que ficou pendente

- Nada da fase.
- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores.

## Números medidos

- **Invariantes** (com `--reporter=verbose`):
  `{"aplicadas":389,"recusadas":11,"seguintes":94,"todas":95,"esta":57,"originalApagada":3,"migradas":103,"ancorasVisiveis":179}`.
  O arquivo roda em ~6 s.
- `MotorRepeticao.spec.ts`: 54 testes. A referência do `inicioAncorado` leva ~15 ms.
- `GestorTarefa.spec.ts`: 174 testes.
- Suíte da API: 569 testes. E2E: 161 testes em 9,1 min.

## Surpresas

- **Com COUNT, a ocorrência editada ou arrastada pode sumir.** É o que o contrato manda (o "após
  *N*" conta a partir de *S'*), e a invariante já o dispensa ("se o término não corta"). O
  subcoordenador decidiu que vira pendência. Os casos e os exemplos estão em "A ocorrência pode sumir
  depois de salvar", nos contratos.
- **O handoff afirmava, por engano, que mandar a regra já andada em "seguintes" dava o mesmo
  resultado do `deslocar`.** Com "após *N*", a contagem recomeça. O revisor pegou, e a seção da
  fase 19 foi corrigida.
- **O texto do design §3.1 tinha perdido a ressalva da semanal a cada *N* semanas que cruza o
  sábado.** O revisor pegou, e ela voltou. O §3.1 também ganhou, a pedido dele, a ressalva de
  que o "após *N*" pode terminar a série antes da ocorrência editada ou arrastada, em "Todas as
  tarefas" e em "Mover com Todas".
- O `sed` do primeiro M3 também pegou a linha igual do `gerar`. Refiz a mutação com um script
  que só troca dentro do `primeiraDesde`.
- O IDE marca erros no `openapi.yaml` (`const` e `type` em lista) porque valida contra o schema
  do OpenAPI 3.0, e o arquivo é 3.1. Os erros são de linhas que esta fase não tocou. Conferi
  com PyYAML que o arquivo faz parse e que o exemplo novo está lá.
- **O contrato bastou.** Fora dele, li só o trecho de "Mensagem com o campo errado" no
  `ESTADO.md` (para a pendência), a assinatura de `paraRrule` e uma busca no app por um
  tratamento do prefixo das mensagens, que não existe.
- Um `sed -i` deixou o `GestorTarefa.invariantes.spec.ts` em LF. O git avisa "LF will be
  replaced by CRLF", e o aviso é inofensivo, como no handoff 05.
- As sondas temporárias (`api/.mutacoes/`, `api/spec/sonda-18.spec.ts` e
  `.check-static-18.log` na raiz da vaga) foram apagadas.
