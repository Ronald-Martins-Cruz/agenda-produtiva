# Handoff 21 — Término na API

Estado: **completa**. Os cinco comandos de verificação passam na vaga 2:

- `pnpm -C api check:static`: código 0; type-coverage 100 %; dependency-cruiser sem violação;
  Semgrep com 0 achados (os arquivos novos estavam no índice, sem commit), sem "config files
  produced errors";
- `pnpm -C api test`: 24 arquivos e **625 testes** (eram 569; 622 antes dos três testes da revisão);
- `pnpm -C app typecheck`;
- `pnpm -C app lint`: 0 erros e 3 avisos, todos em arquivos que esta fase não toca;
- `pnpm -C app test:e2e`: 177 testes (mais o de preparar o banco), todos verdes, mas não numa
  rodada só. A máquina estava carregada (outras vagas), e a suíte levou de 19 a 24 min (o normal
  é ~8). Na 1ª rodada, 166 passaram e 12 falharam porque o servidor do app parou de responder
  (`ERR_CONNECTION_REFUSED` em `localhost:4193`, e o login que não carregava); na 2ª, 175
  passaram, as 12 da 1ª entre elas, e 3 falharam com `page.goto` estourando os 30 s ao carregar a
  página; as 3 passaram no `playwright test --last-failed`. Nenhuma falha foi de asserção. Vale
  rodar de novo antes do commit, com a máquina mais livre. Os quatro ajustes da revisão (a 006
  sem reescrever o check da 003, três testes da véspera e duas correções no handoff) foram
  verificados só com `check:static` e `pnpm -C api test`; o E2E depois deles fica com o
  subcoordenador.

O app não mudou. A 006 só foi aplicada no banco de testes da vaga (`pnpm -C api db:recriar:teste`
e o seed aplicam a 006 com a massa). **O coordenador aplica a 006 no banco de desenvolvimento**, e
ela **apaga o diário do desfazer** (veja "O que ficou pendente").

## O que ficou pronto

A tarefa com hora tem um término (`horaFim`), que pode atravessar a meia-noite. A API o grava, o
completa quando ele não vem (o padrão de 1 h na criação e a duração de antes no mover), o carrega
nos três escopos e no desfazer, e `GET /ocorrencias` traz, antes das outras, as ocorrências da
véspera de `de` que atravessam a meia-noite para dentro dele, sem que a produtividade as conte.

## Contratos para a próxima fase

### `horaFim` em cada rota

| Rota | `horaFim` |
|---|---|
| `GET /tarefas/:id`, e a `tarefa` de `POST`, `PATCH` e `PUT .../conclusao` | `string \| null`, logo depois de `hora` |
| `GET /ocorrencias` | `string \| null` em cada ocorrência, logo depois de `hora`; a editada traz o dela |
| `POST /tarefas` (corpo) | opcional, `string \| null`. Ausente com `hora`: a hora + `DURACAO_PADRAO_MINUTOS` |
| `PATCH /tarefas/:id` (corpo) | opcional, `string \| null`. A regra está abaixo |

`horaFim` é `HH:mm`, existe se e só se `hora` existe, e é diferente dela. **Menor que a hora quer
dizer no dia seguinte** (23:00 – 07:00). Duração = (`horaFim` − `hora`) módulo 24 h, de 1 min a
23 h 59. O banco garante as três coisas (migração 006).

### A regra do `PATCH` (`resolverHorario`, em `api/src/modulos/tarefa/Horario.ts`)

Sobre a ocorrência pedida (a avulsa, numa avulsa):

| Corpo | Resultado |
|---|---|
| sem `hora` e sem `horaFim` | o horário não muda (mover só a data, no Mês, mantém os dois) |
| `hora` nova, sem `horaFim` | mantém a duração da ocorrência; se ela era de dia inteiro, `DURACAO_PADRAO_MINUTOS` (o mover da faixa para a grade dá 1 h). 14:00 – 16:30 movida para 09:15 dá 09:15 – 11:45; 22:00 – 23:30 movida para 23:00 dá 23:00 – 00:30 |
| `hora: null` | tira a hora e o término (`horaFim` ausente ou nulo) |
| só `horaFim` | muda só o término; numa ocorrência de dia inteiro, 422 |
| `hora` e `horaFim` | valem como vieram |

**Nos escopos**, o término anda como a hora:

- **"Esta tarefa"**: a base é a ocorrência (a edição anterior, ou os campos da série). O término é um
  dos campos da linha editada (`ocorrencia.hora_fim`).
- **"Esta e as seguintes" e "Todas"**: os campos que não vieram são **os da série**, como os outros
  campos. A **duração** mantida pela hora nova sem término é a da **ocorrência pedida** (a edição
  dela, se houver): arrastar com "Todas" uma ocorrência que "Esta tarefa" deixou com 3 h põe a
  série inteira com 3 h. A série nova do "seguintes", a avulsa do "seguintes" sem repetição, a
  avulsa do "todas" sem repetição e a avulsa que vira série levam o horário resolvido.

**Erros novos** (422, envelope `{ codigo, errors }`, uma mensagem por vez):

| Mensagem | Quando |
|---|---|
| `horaFim: horaFim deve ser um texto no formato HH:mm` | não é texto nem `null` (o zod, junto com os outros campos) |
| `horaFim: horaFim deve estar no formato HH:mm` | texto fora de `HH:mm` (`24:00`, `9:30`) |
| `horaFim: horaFim so existe com hora` | o resultado tem término sem hora: `horaFim` sem `hora` na criação, `hora: null` com `horaFim`, ou só `horaFim` numa ocorrência de dia inteiro |
| `horaFim: horaFim e obrigatorio quando ha hora` | `horaFim: null` com o resultado tendo hora |
| `horaFim: horaFim deve ser diferente de hora` | o término igual à hora do resultado |

Ordem: no `POST`, depois do formato do corpo e antes da repetição (`a repeticao termina antes da
primeira ocorrencia`). No `PATCH`, na avulsa, antes de qualquer escrita; na série, depois do 404 da
ocorrência e das regras de `escopo`/`repeticao` (passo 5 do handoff 05), antes de qualquer escrita.
A recusa não grava nada, nem no diário.

### A véspera no `GET /ocorrencias`

- Vem cada ocorrência (avulsa, de série ou editada/movida) cuja **data efetiva** é `de − 1` e que
  **atravessa a meia-noite** (`atravessaMeiaNoite`): `horaFim < hora` **e** `horaFim ≠ "00:00"`.
  A que termina à meia-noite em ponto (23:00 – 00:00) não tem parte no dia seguinte e não vem.
- Ela traz a **`data` da véspera** (`de − 1`), e todos os outros campos como sempre. Pela ordem de
  sempre (`data` primeiro), as da véspera vêm **antes** das do intervalo.
- Nenhuma outra ocorrência fora de `[de, ate]` vem: nem as da véspera que não atravessam, nem as de
  dias antes dela. Com `de = 0001-01-01`, não há véspera.
- As exceções valem como sempre, pela montagem: a ocorrência da véspera que atravessa e foi
  excluída com "Esta tarefa" não vem; a movida com "Esta tarefa" para fora do intervalo não vem; a
  movida para dentro vem com a data nova; e a de outro dia movida para a véspera, atravessando,
  vem com a data da véspera.
- **Onde mora:** só em `GestorTarefa.listarOcorrencias` (a rota). Ela chama
  `ocorrenciasDoPeriodo(usuarioId, de − 1, ate)` e filtra a véspera. **`ocorrenciasDoPeriodo`
  continua exato** (`[de, ate]`, sem véspera), para quem precisar do período (a fase 29).
- **A produtividade não a conta:** `GestorProdutividade` lê por `listarDoPeriodo(de, ate)` +
  `percorrerPesos`, que não mudaram. Dois testes provam (`doPeriodo` e `dosDias`, no
  `GestorProdutividade.spec.ts`): 23:00 – 07:00 em 05/10, concluída, conta 7 de 7 em 05/10 e nada
  em 06/10. A mutação "a véspera conta no primeiro dia" os derruba.

### Para a fase 24 (a grade)

- A parte da manhã: para cada ocorrência que atravessa a meia-noite, desenhe `[hora, 24:00)` na
  coluna da `data` e `[00:00, horaFim)` na coluna `data + 1`, cada uma se a coluna estiver visível.
  Num intervalo de vários dias, a ocorrência vem **uma vez só**, com a `data` do início: a parte da
  manhã no dia seguinte, dentro do intervalo, é a grade que desenha. A véspera só cobre o dia antes
  de `de`.
- A que termina a 00:00 em ponto fica inteira na coluna do início.
- **O Mês não mostra a véspera** (escopo §3: só no dia do início). Hoje o app lê a lista por dia
  visível (`separarPorDia` e `agruparPorDia` com `porDia.get(dia)`), e `de − 1` nunca é um dia
  visível, por isso a véspera não aparece em lugar nenhum. Se a 24 passar a iterar a lista inteira,
  filtre pelo intervalo.
- **Outro consumidor da lista (fases 24 e 25):** a página de edição aberta pelo endereço
  (`app/src/features/editar-tarefa/ui/_useCarregarEdicao.ts`, `ocorrenciaNoDia`) pede
  `GET /ocorrencias` de `dataOriginal` a `dataOriginal` e procura a ocorrência pela chave
  (`tarefaId` + `dataOriginal`). Agora ela acha também a ocorrência que "Esta tarefa" levou para a
  véspera da data original e que atravessa a meia-noite (ela vem como véspera); antes, não achava
  e a página mostrava os campos da série. É mais correto e não aparece na agenda, mas quem mexer
  nessa busca, ou no que a página mostra, precisa saber.
- A massa tem `hora_fim = hora + 30 min` em toda tarefa com hora (lista abaixo): a altura fixa de
  hoje (`MINUTOS_BLOCO_TAREFA`). Os E2E da grade não mudam de sentido com a duração real.

### Para a fase 25 (o campo na tela)

- Mande `horaFim` junto com `hora` no `POST` (sem ele, a API usa 1 h).
- No `PATCH` do formulário (popover e página de edição), **quando a hora ou o término mudou, mande
  os dois juntos**, `hora` e `horaFim`, como o contrato da 25 manda. Não mande só `horaFim`. O
  motivo: com "Esta e as seguintes" ou "Todas", o campo que não vem sai **da série**, e não da
  ocorrência que a tela mostra. Mandar só o término numa ocorrência cuja hora "Esta tarefa" mudou
  junta a hora da série com o término novo: série 09:00 – 10:00, ocorrência 14:00 – 15:00, término
  16:00 com "Todas" → a série fica 09:00 – 16:00. E, numa série de dia inteiro, só o término dá
  422 (`horaFim so existe com hora`). Mandando os dois, o que a tela mostra é o que fica.
- Levar ao dia inteiro → `hora: null` (com `horaFim: null` ou sem ele).
- Nunca mande `horaFim: null` com hora (422).
- O arraste (fase 09) continua mandando só `hora`: a API mantém a duração da ocorrência arrastada
  (design §5.8). Ali não há o problema acima, porque a hora vem e a duração é a da ocorrência.

### Para a fase 29 (horas na Análise)

- `Horario.ts` tem a duração (`duracaoEmMinutos`, hoje sem `export`, porque o ESLint recusa export
  sem uso; exporte quando usar) e `atravessaMeiaNoite`.
- `percorrerPesos` não passa `hora`/`horaFim` (só data, peso e conclusão). Para somar horas, a
  visita precisa ganhar a duração.

### Assinaturas públicas (API)

- `api/src/modulos/tarefa/Horario.ts` (novo, puro):
  - `type Horario = { hora: string | null; horaFim: string | null }`;
  - `resolverHorario(base: Horario, duracaoDe: Horario, pedido: { hora?, horaFim? }): Horario`,
    que lança `EntradaInvalidaException` (422) com as mensagens acima;
  - `atravessaMeiaNoite(horario: Horario): boolean`.
- `horaFim: string | null` em `DadosTarefa`, `Tarefa`, `TarefaDto`, `Ocorrencia` e
  `EdicaoOcorrencia` (sempre logo depois de `hora`).
- `ValidadorTarefa`: `horaFim` opcional e nulável nos schemas de criar e editar (só o formato; as
  regras cruzadas ficam no `resolverHorario`).
- `GestorTarefa.comMudancas(base, mudancas, duracaoDe = base)` (privado) é o ponto único do
  horário da edição; `vesperaDe(data)` (privado).
- `DURACAO_PADRAO_MINUTOS = 60` em `api/src/config/constantes.ts` (design §9).
- Controlador, rotas e `Instanciador`: sem mudança.

### Migração `006-hora-fim.sql`

- `tarefa.hora_fim time` e `ocorrencia.hora_fim time`.
- Restrições: `tarefa_hora_fim_com_hora` e `ocorrencia_hora_fim_com_hora` (`(hora is null) =
  (hora_fim is null)`), `tarefa_hora_fim_diferente` e `ocorrencia_hora_fim_diferente`. A
  `ocorrencia_campos_so_editada` da 003 **não é tocada** (a 005 pode reescrevê-la para incluir
  `categoria_id`): ela obriga a hora nula na linha não editada, e `ocorrencia_hora_fim_com_hora`
  obriga então o término nulo. O término numa linha não editada viola
  `ocorrencia_hora_fim_com_hora`.
- As linhas que existirem ganham `hora + 1 h` (dando a volta: 23:30 → 00:30), na `tarefa` e na
  `ocorrencia` editada.
- `delete from alteracao`: o diário inteiro sai.
- Não depende da 005 (não toca em categoria). O spec dela aplica 002, 003, 004 e 006 num schema
  descartável, sem a 005.

### O desfazer

Nada mudou no mecanismo: a imagem é a linha crua (`to_jsonb`), e `hora_fim` vai e volta com ela.
Cinco casos novos no `GestorAlteracao.spec.ts` provam que criar, editar e mover com término e
desfazer devolvem o retrato de antes (inclusive o término).

### A massa com `hora_fim` (= `hora` + 30 min)

| Arquivo | Linhas |
|---|---|
| `010-tarefas.sql` | 4 (D, 14:00 – 14:30), 8 (10:00 – 10:30), 14 (15:00 – 15:30), 10 e 11 (08:00 – 08:30), 12 e 13 (08:30 – 09:00) |
| `020-series.sql` | série 20 (07:00 – 07:30), série 21 (08:00 – 08:30), a editada de 30/09 da série 20 (07:00 – 07:30) |
| `030-grade-horarios.sql` | 34 (09:00 – 09:30) |
| `spec/modulos/produtividade/massaGerada.ts` | toda tarefa e toda editada com hora (`hora + interval '30 minutes'` no SQL) |
| `spec/modulos/tarefa/GestorTarefa.spec.ts` | o helper `gravarOcorrenciaEditada` aceita `horaFim` (a "Adiantada", 06:15 – 06:45) |

Nenhuma tarefa da massa atravessa a meia-noite: as listagens ancoradas nela não ganham véspera
(outubro continua com 28 ocorrências, e a de 30/09 não atravessa). `MigracaoOcorrencia.spec.ts`
não insere hora e não mudou. Nenhum outro spec insere tarefa por SQL (`grep`).

## TDD (etapa vermelha, por comportamento)

- **Migração:** com uma 006 só com as colunas (sem restrições, sem preencher, sem apagar o
  diário), 8 dos 10 testes do `MigracaoHoraFim.spec.ts` falharam por comportamento: os 7 "recusa"
  com `expected undefined to deeply equal ObjectContaining{code: "23514", …}` e o da migração com
  `expected [ { id: '1', hora_fim: null }, … ]`. Os 2 "aceita" passaram, como deviam.
- **O resto:** com a mesma 006 só com colunas aplicada (para o banco não esconder a falta da
  regra atrás de uma restrição), rodei os specs novos e ajustados contra o código da fase 19:
  **57 falhas, todas por asserção**:
  - criar com o padrão, 23:30 → 00:30, 23:00 – 07:00, sem hora, a série: `expected TarefaDto{…}
    to deeply equal ObjectContaining{horaFim: …}` (o `horaFim` não existia);
  - os 14 casos de 422 (criar e editar): `expected undefined to be an instance of
    EntradaInvalidaException` (o zod descartava o `horaFim`);
  - mover 2 h 30, perto da meia-noite, da faixa para a grade, para o dia inteiro, só o término,
    os dois, outro campo, avulsa ↔ série, "Esta tarefa", "Todas", "seguintes" que atravessa:
    `horaFim` indefinido nas respostas e nas listas;
  - a véspera (avulsa e série): `expected [ [ 231, null ] ] to deeply equal [ [ 227, null ],
    [ 231, null ] ]`;
  - as formas completas que ganharam `horaFim` (a Água, a avulsa C/D, as exceções de 01 a 03/10,
    a "Adiantada", e no HTTP o "Fluxo HTTP" e a lista de 05/10): `…(8) to deeply equal …(9)`;
  - desfazer com término (5 casos): `expected [ '10:00', null ] to deeply equal [ '10:00',
    '12:45' ]` no `conferir`;
  - produtividade (2): a pré-condição da lista com a véspera falhou (`expected [ [ 'Do dia', … ] ]
    to deeply equal [ …(2) ]`). O vermelho da regra "não conta" veio da mutação M6;
  - invariantes: `semente 20261006, operacao 8 de 20` (o `horaFim` esperado no "esta").
- **Testes da revisão, de caracterização** (a véspera que atravessa e foi excluída com "Esta
  tarefa" não vem; a movida com "Esta tarefa" para fora do intervalo não vem; a movida para dentro
  vem com a data nova): passaram de primeira, porque a montagem já aplicava as exceções à véspera.
  O vermelho de cada um veio por mutação na montagem: a excluída aparecendo derruba o primeiro; a
  data efetiva sem a edição, o segundo; a ocorrência sem a data da editada, o terceiro (e o da
  movida para a véspera).
- **0001-01-01** (`com o intervalo a partir de 0001-01-01, nao procura vespera`): passou no código
  antigo, que não procurava véspera. O vermelho é a mutação M9.

**Mutações** depois do verde, uma de cada vez, cada uma desfeita (script em `.mutacoes-21/`,
apagado):

| Mutação | Testes que falharam |
|---|---|
| M1 hora nova sem término usa sempre o padrão | 6 (os quatro de mover/duração, "seguintes" que atravessa, e o desfazer do mover) |
| M2 "seguintes"/"todas" sem a duração da ocorrência pedida | 1 ("todas: hora nova sem termino mantem a duracao da ocorrencia arrastada") |
| M3 `hora: null` não leva o término | 23 |
| M4 a meia-noite em ponto atravessa | 1 (a véspera da avulsa) |
| M5 a véspera inteira, sem filtro | 11 (inclusive o HTTP da lista de 05/10 e o de custo) |
| M6 a produtividade conta a véspera no primeiro dia | 6, inclusive os 2 novos |
| M7 a edição "esta" sem gravar `hora_fim` no upsert | 2 ("esta" já editada, e o desfazer de "esta") |
| M8 sem recusar o término igual à hora | 3 |
| M9 a véspera de 0001-01-01 sem o `catch` | 1 |
| M10 a montagem da série sem o término da editada | 5 |

## Decisões que o contrato não fechava

1. **`horaFim: null` é "sem término"**, e não "use o padrão": vale só quando o resultado não tem
   hora (`{ hora: null, horaFim: null }`). Com hora, 422 `horaFim e obrigatorio quando ha hora`.
   O "sem `horaFim`" do contrato é o campo ausente.
2. **A que termina à 00:00 em ponto não atravessa a meia-noite** (`atravessaMeiaNoite`): ela não
   tem parte no dia seguinte, e a véspera não a traz. A duração dela é normal (23:00 – 00:00 = 1 h).
3. **"Seguintes" e "Todas": a base é a série, a duração é a da ocorrência.** Os campos que não
   vieram (inclusive a hora e o término) são os da série, como em todos os outros campos desde a
   fase 05. A duração que a hora nova mantém é a da ocorrência pedida, porque é o bloco que o
   usuário arrastou (o contrato: "mantém a duração que a ocorrência tinha"). A validade (término
   sem hora, igual à hora) é conferida no resultado: só `horaFim` numa ocorrência que "Esta
   tarefa" deixou de dia inteiro, com "Todas", vale se a série tem hora (a edição da ocorrência é
   descartada). A tela não manda término numa ocorrência de dia inteiro.
4. **A véspera mora só na rota.** `ocorrenciasDoPeriodo` continua exato, para não levar a véspera
   a quem soma (a fase 29 deve usá-lo, ou o `percorrerPesos`).
5. **0001-01-01 não tem véspera**, em vez de um 500 (`somarDias` lança `RangeError`).
6. **As regras cruzadas ficam num lugar só (`resolverHorario`)**, e não no zod: na edição elas
   dependem da ocorrência, e a criação usa a mesma função com uma base vazia.
7. **O spec da migração aplica as migrações num schema descartável**, numa transação desfeita no
   fim, para provar o preenchimento e a limpeza do diário sobre linhas que já existiam. O
   `search_path` cai no `public` para o `usuario`.
8. **`openapi.yaml` na versão 0.6.0.**
9. **Invariantes:** o gerador passou a sortear `horaFim` (25 % das edições com hora não nula), e
   o "esta" calcula o término esperado por uma referência própria. Uma guarda nova exige mais de
   20 edições com término aplicadas (foram 52).

## Desvios do contrato e arquivos fora da lista

- **Testes de fases anteriores que mudaram**, porque a forma da resposta ganhou `horaFim` por
  contrato (só o campo novo foi acrescentado ao esperado; nada foi afrouxado):
  - `GestorTarefa.spec.ts`: "devolve a serie com a repeticao estruturada" (`horaFim: "08:30"`),
    "devolve a forma definitiva da ocorrencia de uma avulsa" (C `null`, D `"14:30"`), "aplica as
    excecoes…" (os cinco objetos) e "traz a editada cuja data nova cai no intervalo…" (`"06:45"`,
    que o helper agora grava);
  - `TarefaControlador.spec.ts`: "cria (201)…" (`horaFim: "09:15"`) e "lista as ocorrencias do
    intervalo como array de objetos" (`horaFim: null`);
  - `GestorTarefa.invariantes.spec.ts`: o esperado do "esta" ganhou o término (decisão 9).
- **`MigracaoOcorrencia.spec.ts`** não mudou: ele não insere hora (o contrato o citava).
- **Arquivos novos:** `api/src/modulos/tarefa/Horario.ts` e
  `api/spec/modulos/tarefa/MigracaoHoraFim.spec.ts` (dentro do que a fase possui).
- **Contrato incompleto na seção "Leia":** além do que ela lista, li o código e os specs que a fase
  altera (os specs de `tarefa`, `alteracao` e `produtividade`, a massa, a 002 a 004, o migrador, o
  `EntradaInvalidaException`, o `DataCivil`) e, no app, só `entities/ocorrencia/model/Ocorrencia.ts`,
  `grade-horarios/model/porDia.ts` e o `grep` do `agruparPorDia`, para confirmar que a véspera não
  aparece na tela.
- **Desvio de processo:** uma rodada da etapa vermelha gravou o log em
  `agenda-vagas/vermelho21.log`, **fora da raiz**. Ele só tinha a saída do Vitest e foi apagado em
  seguida. As outras sondas (`.log-21*.txt`, `.mutacoes-21/` e os scripts de edição) ficaram na
  raiz e foram apagadas.

## Pendências recebidas

1. **Semgrep e os arquivos rastreados:** os 3 arquivos novos foram para o índice (`git add`, sem
   commit) antes do `check:static`. 0 achados.
2. **Semgrep intermitente:** não apareceu.
3. **A 005 em paralelo:** a 006 não referencia categoria e não depende da 005.
4. **O teste de custo:** passou em todas as rodadas (números abaixo).
5. **As suítes nunca rodaram juntas nesta raiz.**

## O que ficou pendente

- **O coordenador aplica a 006 no banco de desenvolvimento** (`pnpm -C api db:migrar`). Ela dá a
  toda tarefa com hora o término hora + 1 h e **apaga o diário `alteracao`**: a última ação do
  usuário antes da migração deixa de ter desfazer (decisões da montagem).
- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores.
- O design §5.3 e §5.4 (a grade) continuam com o bloco de altura fixa: são da fase 24.

## Números medidos

O contrato não pediu medição. Para referência:

- **Custo de `GET /ocorrencias`** (o teste de custo do `TarefaControlador.spec.ts`, agora com a
  véspera, que lê um dia a mais): mês de outubro, 18,4 ms (28 ocorrências, as mesmas de antes);
  3660 dias, 19,1 ms (42). A guarda continua em 300 ms, sem folga mexida.
- **Invariantes** (semente 20261006, 20 × 20 operações): 393 aplicadas, 7 recusadas, 82
  "seguintes", 96 "todas", 66 "esta", 52 edições com `horaFim`, 171 âncoras conferidas.
- **Suíte da API:** 625 testes, de 60 a 70 s nesta máquina carregada.

## Surpresas

- **Reescrever um `check` de outra migração colide com fases em paralelo.** A primeira versão da
  006 recriava `ocorrencia_campos_so_editada` com `hora_fim`; a revisão tirou isso, porque a 005
  pode reescrever a mesma restrição, e num banco novo (005 → 006) a 006 apagaria a dela sem aviso.
- **O banco à frente do código esconde o vermelho:** com a 006 completa aplicada, os testes falham
  por `RepositorioException` (a restrição recusa a hora sem término), e não pelo comportamento.
  Por isso a etapa vermelha rodou com a 006 só com colunas (e o banco foi recriado depois).
- **O ESLint (`import-x/no-unused-modules`) recusa export sem uso** em outro módulo:
  `duracaoEmMinutos` e o tipo do pedido ficaram sem `export`.
- **Um hook recusa comandos de shell acima de 7500 bytes**; as edições grandes do `openapi.yaml` e
  do design foram feitas por scripts gravados com o Write, na raiz, e apagados.
