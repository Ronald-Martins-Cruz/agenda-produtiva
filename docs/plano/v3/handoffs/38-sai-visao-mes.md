# Handoff 38 — Sai a visão Mês

Estado: **completa**. Verificação depois da última mudança no código: ver o fim.

## O que ficou pronto

A Agenda tem só o Dia e a Semana. `/mes/...` leva à semana da mesma data (ou à raiz); as Preferências
oferecem Dia ou Semana, a API recusa `mes` com 422 e a migração `010` passou quem tinha `mes` a `semana`.
A grade mensal, o page object `GradeMensal` e os cenários que só existiam pelo Mês saíram; os que passavam
pelo Mês afirmam o mesmo pelo Dia, pela Semana ou pela Análise do Mês.

## Contratos para a próxima fase

### API

- **Migração `010-sem-visao-mes.sql`:** `update preferencia set visao_inicial = 'semana' where
  visao_inicial = 'mes'`, depois `drop constraint` / `add constraint preferencia_visao_inicial_valida check
  (visao_inicial in ('dia', 'semana'))`. Sem guarda, sem `begin`/`commit` (o migrador abre a transação), sem
  mexer em mais nada (o `atualizado_em` fica).
- **`VISOES = ["dia", "semana"]`** em `api/src/modulos/preferencia/Preferencias.ts` (o `ehVisao` e o
  `z.enum` do validador vêm dela).
- **`PATCH /preferencias` com `{ visaoInicial: "mes" }`** (ou qualquer valor fora da lista) responde 422
  `{ codigo: "EntradaInvalidaException", errors: ["visaoInicial: visaoInicial deve ser dia ou semana"] }` e
  não grava nada. A mensagem mudou de "dia, semana ou mes" para "dia ou semana". `GET` e o resto do `PATCH`
  como estavam.
- **OpenAPI `0.12.0`:** o `enum` de `VisaoInicial` sem `mes`, os exemplos do `PATCH` com `dia`, a mensagem
  do exemplo `visaoForaDaLista` e a descrição da resposta `EntradaInvalidaPreferencias` (cita o `mes`). O
  `enum` do tipo de fatia da Análise (`dia`, `semana`, `mes`) não mudou.

### App

- **`@/entities/visao`:** `Visao = "dia" | "semana"`; `VISOES = ["dia", "semana"]`. `periodoDaVisao`,
  `deslocar` e `tituloDoPeriodo` sem o ramo do Mês. **`analiseDaAgenda(data)`** (assinatura nova, sem a
  visão): sempre `{ tipo: "semana", data }`. Em `model/periodo.ts`, ao lado de `periodoDoAno`, a Análise
  ganhou **`periodoDoMes(data): Periodo`** (dia 1 ao último) e **`deslocarMeses(data, passos)`** (o
  `somarMeses`, o dia se mantém ou vira o último). Nenhuma das duas sai na fachada: só
  `periodoDaAnalise.ts` as usa (`intervaloDaAnalise` do Mês e `deslocarAnalise` do Mês e do Ano).
  `TIPOS_COM_REFERENCIA` e `TIPOS_DE_FATIA` ficaram como estavam.
- **A rota `/mes/:ano?/:mes?/:dia?`** é `routes/agenda/RotaMes.tsx`, ligada no `router.tsx` depois das rotas
  que vêm de `VISOES`. Ela só desenha um `<Navigate replace>`:

  | Entrada | Vai para |
  |---|---|
  | `/mes/2026/10/6`, `/mes/2026/11/20` (E2E); `/mes/2026/10/06` | `/semana/2026/10/6`, `/semana/2026/11/20`; `/semana/2026/10/6` (a mesma data; a `RotaAgenda` põe na forma canônica) |
  | `/mes/2026/13/1`, `/mes/2026/2/30` (E2E); `/mes/abc/1/1`, `/mes/1/1/1` (fora do exibível) | `/` (e a raiz abre a visão das Preferências em hoje) |
  | `/mes` (E2E); `/mes/2026` | `/` |

  A data passa pelo mesmo `dataDosSegmentos` da agenda; as entradas sem "(E2E)" seguem dele, sem cenário
  próprio. O `replace` tira o `/mes` do histórico (o E2E volta e não cai nele). `/mes` fica sob a sessão e
  a casca, como as visões: sem sessão vai ao login, que volta a ele, que leva à semana.
- **`routes/agenda`:** o período carregado é sempre `periodoDaVisao(visao, data)`; a carga é sempre pedida.
  `ProvedorProdutividadeDaRota` ficou com uma prop só, `periodo` (o número, os % por dia e a carga usam o
  mesmo intervalo). `GradeDaVisao({ visao, data, encaixes, aoCriar })`: só a `GradeHorarios`, sem `hoje`.
- **`routes/casca/_destinosDaGaveta.ts`:** o link Análise usa `analiseDaAgenda(agenda.data)`.
- **`features/mover-tarefa`:** `TipoAlvo = "grade" | "faixa"`; `destinoDoArraste` sem o caso `"mes"`;
  `_alvoSob` só reconhece `data-alvo-arraste="grade"` e `"faixa"`.
- **`features/preferencias`:** o diálogo lista `VISOES` (`radio` "Dia" e "Semana"); `NOME_DA_VISAO` sem o
  Mês. O `Preferencias.deObjeto` do app já tratava valor desconhecido como o padrão, então um `mes` que
  ainda viesse vira `semana` sem mudança.
- **`shared`:** `SEMANAS_MINIMAS_MES` saiu de `constantes.ts`. `gradeDoMes(data, semanasMinimas)`, em
  `shared/lib/data-civil/DataCivil.ts`, perdeu o padrão (era essa constante): o único chamador, o seletor
  de data do Personalizado, já passava `SEMANAS_SELETOR_DATA`.
- **`entities/produtividade`:** `PercentualDoDia` perdeu a prop `doMes` (o esmaecido dos vizinhos, que só a
  célula do Mês usava).

### Para a fase 41: `_CabecalhoColunas.tsx` e `AreaDaAgenda.tsx` sem o Mês

- **`AreaDaAgenda`** desenha sempre o mesmo: a `section` (região com `NOME_DA_VISAO[visao]`, "Dia" ou
  "Semana", `data-visao`, `key={visao}`), o `div role="table"` "Colunas: Dia/Semana" com
  `overflow-hidden [scrollbar-gutter:stable]` fixo (era condicional ao Mês; o `cn` saiu do arquivo) e o
  corpo `min-h-0 flex-1 overflow-auto`.
- **`CabecalhoColunas`** tem um caminho só: `dias = visao === "dia" ? [data] : semanaDe(data)`, a calha
  `w-calha` à esquerda e um `columnheader` por dia (nome por extenso, `aria-current="date"` em hoje, o dia
  da semana abreviado, o botão "Abrir o dia …" e, no canto, `PercentualDoDia` antes de hoje e
  `PlanejadoDoDia` de hoje em diante). O `diaDaSemanaPorExtenso` saiu do import. O canto compacto da 41
  entra nesse único ramo.

### E2E (page objects e suporte)

- **Saíram** `suporte/GradeMensal.ts` e `grade-mensal.spec.ts`.
- **`Cabecalho`:** `NomeVisao = "Dia" | "Semana"`; novo `opcoesVisao` (os `menuitemradio` do seletor
  aberto).
- **`DialogoPreferencias`:** novo `opcoes` (os `radio` do "Abrir a agenda em", em ordem).
- **`GradeHorarios.doDia(dia)`:** a coluna de horários **e** a célula da faixa do dia (`coluna(d).or(
  diaInteiro(d))`). Só as jornadas o usam, para a lista de um dia inteiro, onde o nome de cada tarefa já
  diz onde ela está (a com hora traz a hora no nome, e só a coluna a desenha assim).
- **`conferir.ts`:** saiu `conferirNoMes`; `conferirNaSemana` olha só a coluna de horários, como antes da
  fase, e o `conferirTexto` abre os detalhes pela coluna da Semana: os dois são para a tarefa **com hora**.
  Não há a irmã da faixa, porque nenhum chamador confere uma tarefa sem hora (ver "Decisões");
  `caminho("dia" | "semana", data)`.
- **`Produtividade`:** saiu `opacidade` (só o vizinho esmaecido do Mês a usava).

## TDD (a etapa vermelha)

| Comportamento | Vermelho visto |
|---|---|
| A restrição recusa `mes` (`MigracaoPreferencia.spec.ts`, "recusa a visao mes, que saiu da agenda na 010") | `expected undefined to deeply equal ObjectContaining{…}`: o `insert` com `mes` passou (só a `009` aplicada) |
| `PATCH` com `mes` é 422 (controlador, "PATCH com a visao mes … responde 422 e nao grava") | `expected { status: 200, … } to deeply equal { status: 422, … }` |
| O mesmo no gestor ("recusa a visao mes, que saiu da agenda") | `promise resolved "Preferencias{ visaoInicial: 'mes' }" instead of rejecting` |
| A mensagem nova ("dia ou semana"), no gestor e no controlador | `expected [Function] to throw error including 'visaoInicial: visaoInicial deve ser d…'` e o envelope diferente |
| `/mes/2026/10/6` leva a `/semana/2026/10/6` | `Received: "http://localhost:4183/mes/2026/10/6"` |
| `/mes/2026/13/1` leva à raiz | `Received: "http://localhost:4183/mes/2026/10/6"` (ia a hoje no Mês) |
| O seletor de visão só tem Dia e Semana | `toHaveText` com `+ Received + 1` (o "Mês" a mais) |
| O diálogo das Preferências só tem Dia e Semana | `Expected: 2, Received: 3` |

O cenário "da Semana e do Dia, o link Análise abre a semana" passou já na primeira execução: o Dia e a
Semana já iam para a semana; ele guarda o comportamento que ficou (e o `gaveta.spec.ts` já o cobria por
outro caminho). Os cenários que só mudaram de caminho não têm etapa vermelha: são os mesmos comportamentos.

**Mutações** (cada uma desfeita, e o `RotaMes.tsx` conferido igual ao de antes com `git diff`):

| Mutação | O que falhou |
|---|---|
| `RotaMes` sem o `replace` | "/mes com uma data leva à semana…": o voltar caiu no `/mes/2026/11/20`, que levou de novo a `/semana/2026/11/20` (esperado `/semana/2026/10/6`) |
| `RotaMes` sempre para `/` | o mesmo cenário: `/mes/2026/11/20` foi a `/semana/2026/10/6` |
| `RotaMes` com a data que não vale indo à semana de hoje (e não à raiz) | `preferencias.spec.ts`, "escolher Dia e salvar…": com a visão inicial Dia, `/mes/2026/13/1` foi a `/semana/2026/10/6` (esperado `/dia/2026/10/6`). Com a Semana como padrão, o `navegacao.spec.ts` sozinho não separa a raiz da semana de hoje; por isso a linha a mais no cenário das Preferências |
| a restrição com `mes` (a `010` ainda não existia) e o validador com `mes` | a etapa vermelha da tabela acima |

Na revisão, para as afirmações que voltaram (cada mutação desfeita com `git checkout` do arquivo, que
voltou ao do índice):

| Mutação | O que falhou |
|---|---|
| `periodoDaVisao("dia", d)` devolvendo a semana de `d` | `jornada`, passo 8, no Dia de 05/10: `Expected: "100%"`, `Received: "61%"` (o da semana) |
| `periodoDoMes(d)` só com o dia 1 | `jornada-v2`, passo 4, no Mês da Análise: `Expected: "0%"`, `Received: "—"` |
| o `PATCH` com a repetição mandando também `hora: null` (a série perde a hora e vai para a faixa) | `repeticao-gravada`, `"Mensal na primeira terça-feira" na de 06/10…`: "Leitura em 2026-10-06", `Expected: 1`, `Received: 0`, no `conferirTexto`, que agora olha a coluna (com o "coluna ou faixa", ele a acharia na faixa) |

## A migração, conferida à mão

No banco de teste da vaga (o de `api/.env.test`), com a `009` como última migração aplicada (a `010` ainda
não existia quando a suíte rodou a etapa vermelha), por um script no scratchpad que lê o `.env.test` sem
exibi-lo:

1. Antes: restrição `CHECK ((visao_inicial = ANY (ARRAY['dia', 'semana', 'mes'])))`; gravei
   `(1, 'mes', 2026-10-01 12:00Z)`, `(2, 'dia', 2026-10-02 12:00Z)` e `(3, 'semana', 2026-10-03 12:00Z)`.
2. `pnpm -C api db:migrar:teste` → "Aplicada: 010-sem-visao-mes.sql".
3. Depois: `(1, 'semana', 2026-10-01 12:00Z)`, `(2, 'dia', …)`, `(3, 'semana', …)` (o `atualizado_em` não
   mudou), e a restrição `CHECK ((visao_inicial = ANY (ARRAY['dia', 'semana'])))`. A tabela `migracao`
   ganhou a `010`.

A suíte e o seed limpam a `preferencia` depois disso (o `001-limpar-tabelas.sql` a trunca).

## Cenários que saíram e os que mudaram de caminho

### Saíram (testavam o que o design tirou)

| Spec | Cenário (ou parte) | Motivo |
|---|---|---|
| `grade-mensal.spec.ts` (todo) | os 7: outubro com 5 semanas e vizinhos esmaecidos, agosto com 6, fevereiro com 5, tarefas no dia certo (sem hora antes, hora antes do título, riscadas), "+N mais" com o N certo e o popover, o N ao vivo com a janela, o número do dia leva ao Dia | a grade mensal saiu |
| `navegacao` | "no Mês, ‹ › andam um mês e Hoje volta"; "no Mês, › a partir do dia 31 cai no último dia do mês seguinte" | o ‹ › do Mês da agenda saiu (o do Mês da Análise segue no `analise.spec.ts`) |
| `alternador` | "no Mês, a sem hora tem o ícone na célula e no '+N mais', que continua aberto" | a célula e o "+N mais" do Mês |
| `arrastar-tarefa` | o `describe("Mês")`: "arrastar para outro dia muda o dia e mantém a hora" e "uma tarefa de dentro do '+N mais' também muda de dia, e o popover fecha" | o arraste no Mês |
| `carga-do-dia` | "o Mês continua com o % em hoje e não pede a carga" | o % na célula e o Mês sem carga |
| `cores-agenda` | "no Mês e no +N mais, a de dia inteiro tem o fundo da cor e a com hora, um ponto da cor antes da hora" (nos dois temas) | o ponto da cor |
| `cores-agenda` | parte de "a concluída fica riscada, com a cor esmaecida": a célula do Mês (o ponto esmaecido) | idem |
| `grade-horarios` | "duração: no Mês, a tarefa que atravessa a meia-noite aparece só no dia do início" | a célula do Mês |
| `nao-fiz` | "no Mês e no +N mais, a sem hora fica em contorno e a com hora troca o ponto cheio pelo vazado" (nos dois temas) | o ponto vazado e o "+N mais" |
| `nao-fiz` | parte de "a pendente de hoje … em contorno no Dia, na Semana e no Mês": a do Mês (o ponto vazado, o ✕ entre a hora e o título) | idem; o nome virou "no Dia e na Semana" |
| `nao-fiz` | parte do contraste "também na categoria amarela": a Zeta no popover do "+N mais" (superfície `--popover`) | o "+N mais" do Mês; a constante `NO_POPOVER` saiu |
| `produtividade` | "no Mês, os dias futuros não mostram nada…"; "no Mês, as células até hoje mostram o percentual, inclusive as dos vizinhos, esmaecidas"; "o percentual da célula não muda a altura da lista" | o % nas células. Sem o Mês, a tela não mostra o % de um dia futuro (o Dia e a Semana mostram a carga); o Vitest da produtividade por dia continua provando que a API os deixa fora |
| `virada-do-dia` | "no Mês, o destaque da célula passa para o dia novo"; "no Mês, o popover do +N mais aberto passa a marcar o número do dia novo" | a célula e o "+N mais" (a virada no Dia e na Semana tem os seus cenários) |
| `area-principal` | "o Mês tem um contêiner com os dias da semana nas colunas" | o contêiner do Mês |
| `gaveta` | "do Mês, a Análise abre o mês, e Agenda volta ao mesmo mês" | o link Análise não tem mais o caso do Mês |
| `analise` | parte de "do Dia, da Semana e do Mês, a Análise abre…": o Mês (agora "do Dia e da Semana") | idem |
| `detalhes-tarefa` | parte de "mostra a repetição em texto…, também no Mês e dentro do '+N mais'": o "Repetido" aberto no "+N mais" | o "+N mais" do Mês |
| `jornada-v2` | passo 4: "o Dormir não aparece na terça" | só o Mês escondia a manhã; na Semana ela aparece (design §5.3) |
| `pizza-da-gaveta` | o rótulo "Planejado · out. 2026" e as fatias de outubro | o Mês na gaveta |

### Mudaram de caminho (afirmam o mesmo)

| Spec | Cenário | Antes → agora |
|---|---|---|
| `navegacao` | trocar de visão mantém a data | Semana → Mês → Dia → Semana → Semana → Dia → Semana (com o seletor conferido nas duas) |
| `navegacao` | voltar e avançar do navegador | a troca para o Mês → para o Dia |
| `navegacao` | data inválida na URL leva a hoje na mesma visão | `/mes/2026/2/30` → `/semana/2026/2/30` |
| `preferencias` | os 10 que gravavam o Mês | gravam o Dia e afirmam o mesmo: a raiz, a gaveta sem agenda, o Cancelar (agora troca para Semana), a volta do login, outro usuário, a falha ao salvar, a raiz que espera, a carga que falha, a página de edição; "escolher e salvar não muda a tela" parte da Semana de 20/10 |
| `repeticao` | os 5 que conferiam pelo Mês | `conferirNoMes` → `conferirNaSemana` (a coluna: as tarefas desses cenários nascem pela página nova, com a hora padrão, 11:00); o texto pelos detalhes da coluna da Semana |
| `repeticao-gravada` | as regras mudadas com "Todas" | o campo `mes` virou `adiante`, conferido pela Semana |
| `repeticao-gravada` | "Fatura" de 06/11 a 08/11 | editada pela Semana; volta a `/semana/2026/11/8` |
| `repeticao-gravada` | arrastar com "Todas" | "mensal no dia 15, 15/11 → 05/12" (o Mês alcançava) → "mensal no dia 30, 30/11 → 05/12", na Semana de 29/11 a 05/12: a solta fica em 05/12, a série passa ao dia 5 (05/11, 05/12, 05/01; nada em 04/11, 30/11, 04/12 e 30/12), "Mensal no dia 5" |
| `carga-do-dia` | "ao voltar do Mês, a carga de antes não volta com a Semana" | "ao voltar do Dia": a consulta muda de chave (a do dia) e, de volta, a quinta fica sem carga até a resposta nova |
| `criar-tarefa` | "no Mês, o clique num dia abre a criação sem hora, com o fantasma na célula" | "na Semana, o clique na faixa de um dia…, com o fantasma na faixa" (15/10, a mesma data, o peso e os detalhes) |
| `detalhes-tarefa` | "Revisar as financas" (30/10) | pela faixa da Semana de 30/10 |
| `editar-tarefa` | volta à visão de onde veio na data nova | do Mês → do Dia (`/dia/2026/11/10`) |
| `editar-data-serie` | "Condomínio" movido de 03/11 para 06/11; "Fatura" de 27/10 | pela Semana (`/semana/2026/11/3`, `/semana/2026/10/27`) |
| `gaveta` | o estado recolhido ao trocar de tela, de visão e de data | a troca para o Mês → para o Dia; a Análise abre a semana |
| `gaveta` | de Categorias, Análise e Agenda seguem a última agenda | `/mes/2026/11/20` → `/dia/2026/11/20` |
| `jornada` | passo 8 | os nomes de dom 04, seg 05 e qua 07 e o % de dom 04 e ter 06 pela Semana; o "100%" de hoje (seg 05, só os Exercícios, 4 pontos, concluídos), que era o da célula, pelo Dia de 05/10 (o número do dia no cabeçalho abre `/dia/2026/10/5`: o indicador "100%" com o `title` "4 de 4 pontos" e o painel com "4 de 4 pontos"), e o voltar do navegador devolve a Semana; o dom 11 vazio e a sex 30 com os Exercícios (sáb 31 vazio) pelas semanas seguintes (› e ‹); "outubro tem os mesmos pontos da semana" pelo Mês da Análise (61%, o Total com "13 de 21 pontos") |
| `jornada` | passo 9 | o mês depois de entrar de novo pelo Mês da Análise (71%, "20 de 28 pontos") |
| `jornada-v2` | passo 4 | o "Almoço com a família" nasce pela faixa da Semana, no sábado 10/10; os nomes de sáb 10 e seg 05 pela Semana; a produtividade da semana ("0%", "0 de 12 pontos") e, como antes, a de outubro ("as mesmas que contam na semana"), agora pelo Mês da Análise (`/analise/mes/2026/10/5`: o indicador e o Total "0%", com "0 de 12 pontos"), e o link Agenda volta a `/semana/2026/10/5`. O "Dormir não aparece na terça" continua em "Saíram" |
| `nao-fiz` | "o % do dia atualiza na hora: a C … de 80% a 0%" e "concluir uma 'Não fiz' …" | do % na célula do Mês → do indicador do Dia (`/dia/2026/10/6`), que é o % do dia |
| `produtividade` | "outubro mostra o percentual do mês sem os vizinhos" | pelo Mês da Análise (o indicador e o Total: 66%, "34 de 51 pontos") |
| `pizza-da-gaveta` | a pizza acompanha a data e diz "Nenhuma tarefa neste período." | o mês seguinte → quatro semanas adiante (01 a 07/11) |
| `sessao` | a rota protegida volta depois de entrar | `/mes/2026/12/25` → `/dia/2026/12/25` |

### Novos

- `navegacao.spec.ts`: "o seletor de visão tem só Dia e Semana"; "`/mes` com uma data leva à semana dessa
  data, sem ficar no histórico" (10/6, 11/20 e o voltar); "`/mes` com uma data que não vale, ou sem data,
  leva à raiz" (13/1, 2/30 e `/mes`); "da Semana e do Dia, o link Análise da gaveta abre a semana da data
  exibida".
- `preferencias.spec.ts`: "o diálogo oferece só Dia e Semana"; e, no fim de "escolher Dia e salvar…", o
  `/mes/2026/13/1` que vai à raiz e abre o Dia (prova que é a raiz, e não a semana de hoje).

No total, saíram 25 testes (contando os dos dois temas) e entraram 5.

A massa SQL não mudou: nenhum arquivo de `api/sql/teste/` servia só ao Mês (o "Fechar o mes", de
31/10, está no `010-tarefas.sql`, que serve a tudo).

## Pendências que esta fase fechou ou encolheu

- **"+N mais" do Mês com o fantasma** (fase 12): fechada (o Mês saiu).
- **`nomeDaTarefa` duplicada** (fase 10): fechada (só fica a de `features/grade-horarios`).
- **"Arraste durante um movimento pendente, ordem otimista no Mês e na faixa…"** (fase 14): encolheu; a
  parte do Mês saiu, ficam a faixa, a recarga atropelada, a limpeza na desmontagem, o toque e a rolagem.
- **"Concluída esmaecida nos popovers"** (fase 28): encolheu; o "+N mais" do Mês saiu, ficam o dos detalhes
  e o da faixa.
- **"A aparência da 'Não fiz' está escrita em cinco lugares"** (fase 34): encolheu para três
  (`grade-horarios/ui/_contorno.ts`, `mover-tarefa/ui/_CaixaDoFantasma.tsx`,
  `detalhes-tarefa/ui/_QuadradinhoDaTarefa.tsx`); `_TarefaMes.tsx` e `_MarcadorDaLinha.tsx` saíram.

## Decisões que tomei

- **`analiseDaAgenda(data)`, sem a visão:** com um caso só, a visão não decidia mais nada, e um parâmetro
  sem uso reprovaria o lint.
- **`periodoDoMes` e `deslocarMeses` fora da fachada** de `entities/visao`: só `periodoDaAnalise.ts` as usa.
- **A rota `/mes` num arquivo próprio** (`routes/agenda/RotaMes.tsx`), e não dentro do `router.tsx`: um
  componente por arquivo (convenções §4). Ela não tem `RotaAgenda` nem casca própria: é só o `Navigate`.
- **`/mes` com data que não vale vai à raiz**, como o contrato pede, e não a hoje na Semana: a raiz respeita
  as Preferências.
- **`ProvedorProdutividadeDaRota` com uma prop só**: sem o Mês, o número, os % por dia e a carga têm o mesmo
  intervalo; três props iguais seriam ruído.
- **`PercentualDoDia` sem `doMes`** e **`gradeDoMes` sem o padrão**: as duas coisas só existiam para a
  grade mensal (ver "Fora do Você possui").
- **`conferirNaSemana` e `conferirTexto` olham só a coluna** (decisão da revisão, que tirou o "coluna ou
  faixa" da primeira rodada: com ele, os chamadores com hora deixavam de provar que a tarefa continua na
  coluna, com hora). Todos os chamadores (`repeticao.spec.ts` e `repeticao-gravada.spec.ts`) conferem
  tarefas com hora: as séries nascem pela página nova, com a hora padrão (11:00), e a Água nas plantas é
  às 08:00. Os dois specs passam com a coluna só (25 testes). Por isso não escrevi a conferência da faixa
  (o parâmetro ou a função irmã que a revisão deixou à escolha): ela não teria chamador. Quem precisar
  conferir uma série sem hora a escreve ao lado, com `grade.diaInteiro`.
- **O "100%" de hoje, na `jornada`, pelo Dia, e o voltar pelo navegador:** o número do dia abre o Dia
  (design §5.3), e o `page.goBack()` devolve a `/semana/2026/10/6` de onde o passo vinha, sem mudar a data
  que o resto do passo (› ‹, a Análise) e o passo 9 esperam. Escolher "Semana" no seletor deixaria a data
  em 05/10.
- **O arraste "mensal no dia 15, 15/11 → 05/12" virou "dia 30, 30/11 → 05/12"**: a Semana não alcança três
  semanas adiante; a de 29/11 a 05/12 é a que cruza o mês, que era o que o exemplo do design §3.1 mostrava
  (a regra anda para o dia da data nova, e a solta fica onde caiu).
- **O % do dia de hoje, nos cenários do "Não fiz", veio do indicador do Dia**: o Dia é o período de um dia,
  e o cabeçalho da coluna de hoje mostra a carga (fase 36).
- **Comentários e README que falavam do Mês** foram corrigidos onde a fase mexia (mover-tarefa,
  criar-tarefa, produtividade, preferências, page objects, `routes/agenda/RotaRaiz.tsx`). Na casca, só nos
  arquivos que o contrato dá (`AreaDaAgenda.tsx`, `_CabecalhoColunas.tsx`, `_textosDaVisao.ts`): o
  `_SeletorVisao.tsx`, o `ControlesDaAgenda.tsx` e o `features/casca/README.md` voltaram ao da `main`
  (a fase 39 reescreve a casca), e ainda dizem "Dia / Semana / Mês" em comentários e no README. Fica para
  a 39, ou para quem tocar nesses arquivos depois dela.
- **Design §4.2:** a linha "Análise, Semana e Mês" dizia "os mesmos da agenda"; virou "a Semana, a mesma da
  agenda; o Mês, do dia 1 ao último dia do mês", porque a agenda não tem mais o Mês. A decisão 6 da v1 ("Na
  visão Mês, só os dias do mês contam") ganhou, na revisão, a nota "*(v3: a visão Mês saiu; a regra vale
  para o Mês da Análise, §4.2)*".
- **Design §6 ("A cor na agenda" e "A 'Não fiz' em contorno"), na revisão:** saíram o §5.4 das referências e
  o popover do "+N mais" do Mês. Conferido no código: a "Não fiz" em contorno pinta o `--background`
  (`CLASSES_DO_CONTORNO` em `grade-horarios/ui/_contorno.ts`) no bloco, na faixa, no bloco agrupado e na
  linha do popover dele (`_TarefaDoGrupo.tsx`, sobre o `bg-popover` do `PopoverContent`), e o fantasma do
  arraste faz o mesmo à parte (`_CaixaDoFantasma.tsx`). A faixa não tem popover (o "+N mais" dela expande
  a faixa). Por isso o texto da "Não fiz" fica sempre sobre o `--background`, e o "11,2 (o popover)"
  saiu; o `--popover` continua só no quadradinho vazado dos detalhes, que não tem texto.

## Fora do "Você possui" (mudanças mínimas)

- `app/src/features/analise/ui/_textosDosGraficos.ts` (`periodoCurtoDaVisao` sem o `case "mes"`) e
  `_textosDaAnalise.ts` (`DA_VISAO` sem `mes`): é aí que mora o rótulo "out. 2026" e o "do mês" da pizza
  da gaveta, e o `Record<Visao, …>` e o `switch` não compilariam com o `Visao` novo. O
  `PlanejadoNaGaveta.tsx`, que o contrato citava, não precisou mudar. **O contrato estava incompleto aí.**
- `app/src/shared/lib/data-civil/DataCivil.ts`: o import e o padrão `SEMANAS_MINIMAS_MES` do `gradeDoMes`
  (sem isso o `grep` da tarefa 5 acharia a constante).
- `app/src/entities/produtividade/` (`PercentualDoDia.tsx` sem `doMes`; comentários do provedor, do
  `ValorProdutividade`, do `_useConsulta` e do README que citavam o Mês).
- `app/src/features/criar-tarefa/model/formulario.ts`: dois comentários.
- `docs/design.md` §6 (duas frases) e a nota na decisão 6 da v1 no §11, pedidos pela revisão (o contrato
  dava só a nota da decisão 5).
- Na casca, nada além do contrato: os comentários de `_SeletorVisao.tsx`, `ControlesDaAgenda.tsx` e do
  `features/casca/README.md` que a primeira rodada tinha mudado voltaram ao da `main` na revisão
  (`git diff --cached main` mostrou só comentário e texto nos três).

## Pendente

Nada da fase.

## Verificação (depois da última mudança no código)

Rodada da revisão, toda depois da última mudança no código (as correções dos itens 1 a 6 e as três
mutações, desfeitas com `git checkout` do arquivo, que voltou ao do índice; `git status` sem nada fora do
índice), com `git add -A` antes, em sequência, nunca as duas suítes juntas. Logs `vaga1-*.log` no
scratchpad.

| Comando | Quando | Resultado |
|---|---|---|
| `pnpm -C api check:static` | 15:45 a 15:47 | passou: typecheck, lint, type-coverage 100 % (11829/11829), depcruise sem violação (98 módulos), Semgrep 8/8 regras validadas e testadas, 0 achados em 85 arquivos |
| `pnpm -C api test` | 15:47 a 15:48 | 37 arquivos, 881 testes passaram (59 s) |
| `pnpm -C app typecheck` | 15:48 | passou |
| `pnpm -C app lint` | 15:49 | passou (0 avisos) |
| `pnpm -C app test:e2e` | 15:49 a 16:05 | 304 passaram (15,8 min), nenhum `flaky`, nenhum repetido |

Antes da suíte, os specs tocados, um a um, sem repetição: `jornada.spec.ts` (passou, 33 s),
`jornada-v2.spec.ts` (passou, 36 s), `repeticao.spec.ts` com `repeticao-gravada.spec.ts` (25 passaram,
3,1 min).

**Depois do rebase sobre a `main` com a fase 40 (`0df4632`)**, o subcoordenador resolveu o conflito do
`decisoes.md` (as duas seções, na ordem das fases), tirou do README a frase de abertura que ainda dizia "o
dia, a semana ou o mês", rodou `pnpm install --frozen-lockfile` em `api/` e `app/` e o
`db:recriar:teste`, e os cinco comandos de novo, um por vez: `check:static` passou (type-coverage 100 %,
Semgrep 0 achados); `api test`, 37 arquivos e 881 testes; `typecheck` e `lint` passaram; `test:e2e`, 306
passaram e 1 `flaky` em 14,1 min (`nao-fiz.spec.ts:348`, "numa repetida, o 'Não fiz' vale só para a
ocorrência": `locator.fill` estourou os 30 s na primeira tentativa e passou na repetição, em 3,3 s).

## Surpresas

- **O contrato não citava os textos da Análise** onde mora o rótulo do Mês da gaveta (ver acima).
- **O `escopo §11` não lista o `repeticao.spec.ts`**, que passava pelo Mês pelo `conferir.ts`; ele mudou de
  caminho junto.
- Nenhuma no código. A ordem da `010` (o `update` antes do `add constraint`) é a das decisões: o Postgres
  valida as linhas que existem ao criar um `check`, e a linha `mes` o faria falhar. Não rodei a ordem
  errada para ver; conferi só a certa (acima).
- **Na revisão:** o "coluna ou faixa" da primeira rodada partia de cenários de repetição sem hora que não
  existem; todos os chamadores do `conferir.ts` criam pela página nova, que começa no próximo horário
  cheio (11:00). E a "Não fiz" em contorno não tem o fundo vazio de verdade: ela pinta o `--background`,
  também dentro do popover do bloco agrupado, e o design §6 agora diz isso.
