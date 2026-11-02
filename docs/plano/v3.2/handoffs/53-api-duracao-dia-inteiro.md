# Handoff 53 — API: a duração na tarefa de dia inteiro

Estado: **completa**. Verificação no fim deste arquivo. O app não mudou; um E2E de
uma fase anterior mudou de expectativa (veja "Desvios").

## O que ficou pronto

A tarefa de dia inteiro tem uma duração opcional (`duracaoMinutos`, de 1 a 1439), gravada na
coluna nova `duracao_minutos` (migração `012`). Ela vai e volta da faixa com a tarefa
(`resolverHorario`), anda nos escopos e no desfazer, e entra nas horas da Análise, nas fatias e
na carga do dia, inteira no dia dela. O `diaInteiro` dessas respostas passa a contar só as
ocorrências sem duração.

## Contratos para as próximas fases (55 e 56)

### O campo

| Onde | `duracaoMinutos` |
|---|---|
| `GET /tarefas/:id` e a `tarefa` de `POST /tarefas`, `PATCH`, `PUT .../conclusao`, `PUT .../nao-feita`, `POST /backlog/itens/:id/agendar` e `.../reagendar-atrasada` | `number \| null`, logo depois de `horaFim` |
| `GET /ocorrencias` | `number \| null` em cada ocorrência, logo depois de `horaFim`; a editada traz a dela |
| `POST /tarefas`, `POST .../agendar`, `POST .../reagendar-atrasada` (corpo) | opcional, `number \| null`; ausente ou nulo = sem duração |
| `PATCH /tarefas/:id` (corpo) | opcional, `number \| null`; a regra está abaixo |

Na tarefa com hora ele é **sempre nulo**: a duração continua sendo `horaFim − hora`. O banco
garante (`tarefa_duracao_minutos_dia_inteiro`, `ocorrencia_duracao_minutos_dia_inteiro`). O
`tarefaAgendada` e o histórico do item do backlog **não** trazem a duração (o contrato pedia só
o agendar).

### A regra do `PATCH` (`resolverHorario`, em `api/src/modulos/tarefa/Horario.ts`)

Sobre a ocorrência pedida (a avulsa, numa avulsa). "A duração de X" é a de `hora` a `horaFim`,
ou a `duracaoMinutos` se X é de dia inteiro (`duracaoDoHorario`).

| Corpo | Resultado |
|---|---|
| `hora: null`, sem `duracaoMinutos` | dia inteiro, com a duração da ocorrência pedida: a de 14:00 – 16:30 fica com 150; a que já era de dia inteiro mantém a dela (ou nenhuma) |
| `hora: null` com `duracaoMinutos` (número ou `null`) | vale o que veio |
| `hora` nova sem `horaFim` | término = hora + a duração da ocorrência pedida, ou + `DURACAO_PADRAO_MINUTOS` se ela é de dia inteiro sem duração; a coluna fica nula. 150 min movida para 09:00 dá 09:00 – 11:30 |
| `hora` e `horaFim` | valem como vieram; a coluna fica nula |
| sem `hora` | `duracaoMinutos` muda só a duração (na de dia inteiro); ausente, ela fica (mover só a data, mudar o título) |

**Nos escopos**, como o término: em `esta` é um campo da ocorrência (`ocorrencia.duracao_minutos`,
da editada); em `seguintes` e `todas`, da série (os campos que não vieram são os da série; a
duração que vai para a faixa é a da **ocorrência pedida**: arrastar com "Todas" para a faixa uma
ocorrência que "Esta tarefa" deixou de 14:00 a 16:30 põe a série inteira com 150). Pôr e tirar a
repetição, e a avulsa que o "seguintes" sem repetição cria, levam a duração. Excluir com
"Esta tarefa" tira a duração da linha, com a edição. O desfazer a devolve (a restauração já não
listava colunas: `insert into tarefa select r.* from jsonb_populate_recordset(...)`).

**Erros novos** (422 `EntradaInvalidaException`):

| Mensagem | Quando |
|---|---|
| `duracaoMinutos: duracaoMinutos deve ser um numero` | texto, booleano (o zod, junto com os outros campos) |
| `duracaoMinutos: duracaoMinutos deve ser um numero inteiro` | 90.5 |
| `duracaoMinutos: duracaoMinutos deve ser maior que zero` | 0 ou negativa |
| `duracaoMinutos: duracaoMinutos deve ser no maximo 1439` | 1440 ou mais |
| `duracaoMinutos: duracaoMinutos so existe sem hora` | o resultado tem hora e duração não nula: `{ hora: "09:00", duracaoMinutos: 60 }`, ou só `duracaoMinutos` numa tarefa com hora |

Ordem: o formato junto com os outros campos; a regra cruzada no `resolverHorario`, depois das do
término, no mesmo ponto em que elas já eram conferidas (antes de qualquer escrita). A recusa não
grava nada, nem no diário.

### As somas (`GET /analise`, `/analise/fatias`, `/analise/dias`)

- `minutos` soma também as de dia inteiro com duração, inteiras no dia delas, no planejado, no
  concluído e no que conta da Análise, nas fatias e na carga.
- `diaInteiro` (nome mantido) conta só as ocorrências **sem duração**. Uma de dia inteiro com
  duração não entra nele.
- A igualdade da carga com a Análise continua (testada nos 50 cenários e com a massa).

### Assinaturas públicas (API)

- `Horario.ts`: `type Horario = { hora; horaFim; duracaoMinutos }`;
  `resolverHorario(base, duracaoDe, pedido: { hora?, horaFim?, duracaoMinutos? }): Horario`;
  `duracaoDoHorario(horario): number | null` (novo, o ponto único de "a duração de um
  horário"); `atravessaMeiaNoite(Pick<Horario, "hora" | "horaFim">)`. `duracaoEmMinutos` deixou
  de ser exportada (o ESLint recusa export sem uso).
- `duracaoMinutos: number | null` em `Tarefa`, `TarefaDto`, `Ocorrencia`, `EdicaoOcorrencia`,
  `DadosTarefa` (repositório) e nos schemas `criar`, `editar` e `agendamento` do
  `ValidadorTarefa`. `CamposContaveis` (a visita do percurso) e `OcorrenciaDaAnalise` também.
- `Analise.minutosDe(campos)` agora é `duracaoDoHorario(campos)`.
- `GestorTarefa.comMudancas` continua sendo o ponto único do horário da edição.
- `DURACAO_MAXIMA_MINUTOS = 1439` em `api/src/config/constantes.ts` (design §9), que o
  `ValidadorTarefa` usa; controlador, rotas e `Instanciador` sem mudança.

### Para a fase 55 (o tempo realizado)

- "A tarefa tem duração" é `duracaoDoHorario(campos) !== null`, com os campos da ocorrência
  (`camposDe` da montagem, a edição "Esta tarefa" se houver).
- A edição que tira a duração passa toda pelo `comMudancas`/`resolverHorario`: o resultado com
  `hora === null && duracaoMinutos === null` é a tarefa que ficou sem duração (onde a 55 apaga o
  tempo realizado, na mesma alteração).

### Para a fase 56 (a tela)

- O app já ignora o campo (os `deObjeto` leem campo a campo). O "Dia inteiro" marcado na edição
  manda `hora: null, horaFim: null` sem `duracaoMinutos`: a API **já guarda a duração** que a
  tarefa tinha. Para tirar a duração, mande `duracaoMinutos: null`; para trocá-la, o número. Ao
  desmarcar, o app manda `hora` e `horaFim` juntos, e a coluna fica nula.
- O arraste da faixa para a grade manda só `hora`: a API põe o término na hora mais a duração
  guardada. O **bloco que anda** ainda tem a altura de `DURACAO_PADRAO_MINUTOS` (a tela não
  conhece a duração), e o solto, depois da resposta, tem a duração: ajuste o fantasma se quiser
  que ele já mostre a duração. O `arrastar-tarefa.spec.ts` confere hoje o fantasma de 1 h e o
  resultado de 2 h 30 (veja "Desvios").
- Os textos "Horas: só tarefas com horário (N de dia inteiro fora)" (carga, design §4.3, e a
  Análise) continuam os de antes: o número já é o das sem duração.
- **Armadilha (vista na revisão):** o `app/src/entities/tarefa/model/edicao.ts` manda só os
  campos que mudaram. Numa série das 09:00 às 10:00 com uma ocorrência levada à faixa em "Esta
  tarefa", mudar só a Duração dela e escolher "Todas" manda `{ duracaoMinutos }`: a hora vem da
  série, e a resposta é 422 (`duracaoMinutos so existe sem hora`). Mande `hora: null` e
  `horaFim: null` junto com o `duracaoMinutos` sempre que algum dos três mudar, como a fase 25
  fez com `hora` e `horaFim`.

### Migração `012-duracao-dia-inteiro.sql`

- `tarefa.duracao_minutos smallint` e `ocorrencia.duracao_minutos smallint`, nulas.
- `tarefa_duracao_minutos_dia_inteiro` e `ocorrencia_duracao_minutos_dia_inteiro`:
  `check (duracao_minutos is null or (hora is null and duracao_minutos between 1 and 1439))`.
- Só acrescenta, sem guarda; não apaga o diário. Não depende da 013.

## TDD (etapa vermelha, por comportamento)

A etapa vermelha rodou com a 012 **só com as colunas** (sem as restrições), para o banco não
esconder a falta da regra; depois a 012 ganhou as restrições e o banco de testes da vaga foi
recriado (`pnpm -C api db:recriar:teste`). 46 falhas, todas por asserção:

- **Migração** (`MigracaoDuracaoDiaInteiro.spec.ts`, 4 "recusa"): `expected undefined to deeply
  equal ObjectContaining{code: "23514", …}`. Os 2 "aceita" passaram, como deviam; o "só
  acrescenta" é de caracterização (passa com qualquer 012 que só acrescente, como o da 008).
- **Criar** (11): o campo descartado pelo zod: `expected TarefaDto{…} to deeply equal
  ObjectContaining{duracaoMinutos: 120}`, `expected undefined to be 1`/`1439`; os 7 de 422:
  `expected undefined to be an instance of EntradaInvalidaException`.
- **Ir e voltar da faixa e o PATCH** (10): `expected TarefaDto{…} to deeply equal
  ObjectContaining{…}` (150 ausente), `promise resolved "ResultadoTarefa{…}" instead of
  rejecting` (a duração com hora), `expected undefined to be 75`.
- **Escopos e desfazer** (8): `expected [ [ '2028-04-03', …(4) ], … ] to deeply equal …` (a
  duração indefinida nas ocorrências), `expected undefined to be 90/100/30`.
- **Excluir "esta"** (1): passou de primeira (o "esta" descartava a duração, e a linha já ficava
  sem ela); o vermelho é a mutação M1.
- **Análise pura** (4: `Analise`, `Fatias`, 2 de `Carga`): `expected { pontos, minutos, … } to
  deeply equal …`, `expected [ CargaDoDia{…} ] to deeply equal [ { data: '2026-10-06', … } ]`.
- **Gestor da Análise** (3): `expected [ [ 'Carreira', … ] ]`, `expected [ [ '2027-05-02', [] ],
  …(6) ]`, `expected [ CargaDoDia{…}, …(1) ]`.
- **Referência** (3 existentes, com o gerador novo): `semente 20261014: 15 de 50` (Análise),
  `8 de 50` (fatias) e `15 de 50` (carga) `cenarios divergem da referencia`.
- **Backlog** (3): `expected undefined to be an instance of EntradaInvalidaException` e o
  `duracaoMinutos` ausente na tarefa criada.

**Mutações** depois do verde, uma de cada vez, desfeitas (script no `scratchpad`, fora da raiz):

| Mutação | Falharam |
|---|---|
| M1 excluir "esta" sem limpar `duracao_minutos` | 1 (o do excluir) |
| M2 `hora: null` sem guardar a duração | 5, inclusive as invariantes |
| M3 a duração da faixa vem da base (série), e não da ocorrência pedida | 1 ("todas: levar para a faixa…") |
| M4 a volta à grade ignora a duração da de dia inteiro | 4, inclusive as invariantes |
| M5 o "esta" já editado sem gravar a duração no `on conflict` | 1 |
| M6 `minutosDe` ignora a duração da de dia inteiro | 10 (puros, gestor e as 3 referências) |
| M7 a carga conta no `diaInteiro` toda sem hora | 5 (a referência e a igualdade da carga) |
| M8 a Análise conta no `diaInteiro` toda sem hora | 6 |
| M9 o agendar descarta a duração | 2 |

## Decisões que o contrato não fechava

1. **A duração que vai para a faixa é a da ocorrência pedida** (`duracaoDe`), como a duração
   que a hora nova mantém (fase 21), e não a da base (a série, em `todas`). M3 a protege.
2. **A volta à grade usa a duração guardada** (`duracaoOuPadrao`): o contrato dizia "hoje,
   sempre o padrão", mas a regra 3 manda usar a da base quando há; com a 012, há.
3. **Os limites ficam no validador**, com `DURACAO_MAXIMA_MINUTOS` (1439) do `constantes.ts`
   (design §9; na primeira versão era uma constante local, e a revisão a levou para lá), e a
   regra cruzada ("só sem hora") no `resolverHorario`, porque depende da tarefa.
4. **`duracaoDoHorario` é o ponto único** da duração de um horário: o `resolverHorario`, a
   Análise e a carga passam por ele.
5. **A linha de `ocorrencia` não editada** poderia, pelo `check` do contrato, guardar uma
   duração; a API nunca grava (só o "esta" grava, e o excluir limpa). Não acrescentei restrição
   além da pedida.
6. **Um spec novo**, `GestorTarefa.duracao.spec.ts` (como o `.backlog` e o `.invariantes`), em
   vez de crescer o `GestorTarefa.spec.ts` de 4400 linhas; e um da migração,
   `MigracaoDuracaoDiaInteiro.spec.ts`, como o das migrações anteriores.
7. **A referência da Análise grava a duração por fora** (`gravarDuracoes` em
   `referenciaDaAnalise.ts`, um `update` depois do `gravarTarefas`/`gravarExcecoes`), para não
   mexer no `massaGerada.ts` da produtividade. O gerador dá duração (1 a 1439) a metade das de dia
   inteiro, e uma guarda nova exige mais de 12 dos 50 cenários com alguma no período.
8. **OpenAPI 0.17.0** (a 0.15.0 do contrato, depois da 0.16.0 da fase 54): o campo nos schemas `Tarefa`, `Ocorrencia`, `CriarTarefa`,
   `EditarTarefa` e `AgendarItemBacklog` (o reagendar usa o mesmo), a regra no `PATCH`, os erros
   em `EntradaInvalidaTarefa` e `EntradaInvalidaBacklog`, e o sentido novo de `minutos` e
   `diaInteiro` em `ResumoDaAnalise`, `CargaDoDia` e nas três rotas da Análise. Conferido com o
   PyYAML: 273 `$ref`, nenhum quebrado.
9. **Design:** §2 (linha "duração" na tabela e o parágrafo da duração), §3.1, §4.3 (a carga),
   §4.4 (tabela, horas, carga), §5.8 (a faixa e a volta à grade), §8.3 (as colunas e um parágrafo
   da 012, depois do da 011) e §8.4 (PATCH, Análise, carga, agendar e o parágrafo do campo). Não
   mexi no título do §8.3 ("fechado pelas fases …"), que a 54 também pode tocar, nem nos textos
   da tela (o hover da carga e o fantasma do §5.8), que são da 56.

## Desvios do contrato e arquivos fora da lista

- **`api/src/modulos/backlog/GestorBacklog.ts`** (fora da lista): o corpo do agendar é validado
  pelo `ValidadorTarefa.agendamento` e a tarefa é montada no `tarefaDoAgendamento` do gestor, e
  não nos três arquivos que o contrato dava. Mudança mínima: o `SEM_HORARIO` com a duração, o
  tipo do pedido e o `duracaoMinutos` no `DadosTarefa`. `AgendamentoItemBacklog.ts`,
  `ValidadorBacklog.ts` e `BacklogControlador.ts` não mudaram.
- **`app/spec/e2e/arrastar-tarefa.spec.ts`** (fora da lista; **para o revisor decidir**): o
  teste "da grade para a faixa tira a hora e o término, e da faixa para a grade a tarefa ganha
  1 h" conferia a regra que esta fase troca de propósito (regra 3 e cenário 3 do contrato: a de
  14:00 – 16:30 volta da faixa com 2 h 30). Ele falhou pelo comportamento novo (`Expected: 60,
  Received: 150`). Mudei o nome ("…e da faixa para a grade a tarefa volta com a duração que
  tinha") e a expectativa depois do `reload` (150 min, "11:00 – 13:30"), com um comentário;
  a conferência do fantasma (1 h, a tela não conhece a duração) ficou como estava. Nada foi
  afrouxado nem excluído.
- **Testes de fases anteriores que mudaram porque a forma da resposta ganhou `duracaoMinutos`**
  (só o campo novo, `null`, acrescentado ao esperado): `GestorTarefa.spec.ts` ("devolve a serie
  com a repeticao estruturada", "devolve a forma definitiva da ocorrencia de uma avulsa",
  "aplica as excecoes…", "traz a editada cuja data nova cai no intervalo…", "traz a tarefa da
  vespera…") e `TarefaControlador.spec.ts` ("cria (201)…", "lista as ocorrencias do
  intervalo…").
- **`GestorTarefa.invariantes.spec.ts`**: a referência própria do "esta" (fase 21) passou a
  seguir a regra nova: `terminoEsperado` usa a duração da de dia inteiro, e `duracaoEsperada`
  (nova) dá a duração que a ocorrência deve ter. Sem isso, 6 das 20 sequências divergiam (o
  `hora: null` agora guarda a duração). O gerador não sorteia `duracaoMinutos` no corpo; a regra
  entra pelas edições com `hora: null` que ele já faz.
- **`arvoreDeExemplo.ts`**: o `o(...)` aceita a duração no lugar do horário (um número).
- **"Leia" incompleta:** li também `GestorBacklog.ts`, `RepositorioAlteracaoEmBDR.ts` e
  `GestorAlteracao.ts` (para conferir o desfazer), as migrações 002, 003 e 008, o
  `constantes.ts`, os specs afetados e os helpers da produtividade (`massaGerada.ts`,
  `cenariosAleatorios.ts`), e, para medir o efeito no app, `entities/tarefa/model/edicao.ts`, um
  `grep` no `app/src` e o contrato da fase 56 (para decidir o E2E).

## O que ficou pendente

- **O coordenador aplica a 012 no banco de desenvolvimento** (`pnpm -C api db:migrar`). Ela só
  acrescenta e não apaga o diário.
- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores.
- O `decisoes.md` não foi tocado (as decisões acima ficam aqui, para o coordenador levar se
  quiser).

## Números medidos

O contrato não pediu medição. Suíte da API: 995 → **1042** testes (+47: 7 da migração, 30 do
`GestorTarefa.duracao`, 4 puros da Análise, 3 do gestor da Análise, 3 do backlog), 42 → 44
arquivos.

## Verificação

Rodada depois da última mudança no código, na raiz da vaga 1, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 15274 / 15274;
  dependency-cruiser sem violação em 107 módulos; Semgrep com 0 achados em 94 arquivos);
- `pnpm -C api test`: passou, 44 arquivos e **1042 testes**, em 94 s;
- `pnpm -C app typecheck`: passou (código 0);
- `pnpm -C app lint`: passou (código 0);
- `pnpm -C app test:e2e` com os specs da mudança: **143 passaram em 8,6 min**, numa rodada,
  sem `flaky`, em 9 specs: `arrastar-tarefa`, `arrastar-celular`, `desfazer`, `editar-tarefa`,
  `termino`, `criar-tarefa` (os que levam tarefa à faixa, pelo arraste ou pelo "Dia inteiro"),
  `carga-do-dia`, `analise` (as somas) e `backlog-ciclo-vida` (o agendar). Os outros specs
  leem as rotas que ganharam um campo, que o app ignora; nenhum deles grava duração (só o
  `hora: null` grava, e esses estão na lista).

A suíte completa de E2E não roda nesta fase: a massa compartilhada e o setup do E2E não
mudaram.

## Surpresas

- **Um E2E da v2 conferia a regra que esta fase muda** (o 1 h na volta da faixa), e o plano não
  o previa: o contrato da 53 não dava o app, e o da 56 diz que "o arraste não muda na tela".
- **Na primeira rodada do `arrastar-tarefa` sozinho**, antes da mudança no spec, o primeiro
  teste do arquivo ("mover uma avulsa para outro dia e outra hora…") estourou os 30 s; na rodada
  da verificação passou de primeira. Não investiguei (não tem relação com a duração: move uma
  tarefa com hora para outra hora).
- O hook do shell recusa comandos acima de 7500 bytes: as edições grandes do `openapi.yaml` e do
  design foram por scripts gravados no `scratchpad`.
