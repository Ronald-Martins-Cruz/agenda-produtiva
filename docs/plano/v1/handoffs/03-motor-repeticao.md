# Handoff 03 — Motor de repetição

Estado: **completa**, com a revisão aplicada. Antes da revisão, os cinco comandos de
verificação passavam (app: typecheck, lint e 2 testes E2E). Depois da revisão, sobre a
`main` com a fase 02 (`f24a76b`), rodei de novo só os da API, que passam: `check:static` e
331 testes em 15 arquivos.

## O que ficou pronto

O tipo `Repeticao` (design §8.3) tem um schema zod, vai para RRULE e volta sem perda, e
o motor responde, de forma pura, quando uma série acontece: normaliza o início, expande
num intervalo, diz se uma data é ocorrência, trunca, dá o restante e desloca. O motor anda
sobre o número do dia, e o `DataCivil` ganhou a aritmética de dia inteiro para isso. Uma
referência ingênua no spec confere tudo em 300 regras aleatórias.

## Contratos para a próxima fase

Tudo é puro e importa com `.js`. Datas são `DataCivil` (string `AAAA-MM-DD`).

### `api/src/modulos/repeticao/ValidadorRepeticao.ts`

- `esquemaRepeticao`: schema zod da repetição estruturada. A fase 04 pode compô-lo no
  schema da tarefa (por exemplo, `repeticao: esquemaRepeticao.nullable()`). É uma união
  discriminada por `frequencia`, feita de `strictObject`, então campo de outra frequência
  reprova.
- `type Repeticao = z.infer<typeof esquemaRepeticao>`:
  ```ts
  | { frequencia: "diaria";  intervalo: number; termino: Termino }
  | { frequencia: "semanal"; intervalo: number; diasSemana: number[]; termino: Termino }
  | { frequencia: "mensal";  intervalo: number;
      mensal: { tipo: "diaDoMes" } | { tipo: "diaDaSemana"; ordinal: 1 | 2 | 3 | 4 | -1 };
      termino: Termino }
  | { frequencia: "anual";   intervalo: number; termino: Termino }
  // Termino = { tipo: "nunca" } | { tipo: "em"; data: DataCivil } | { tipo: "apos"; ocorrencias: number }
  ```
  Regras: `intervalo` de 1 a `INTERVALO_REPETICAO_MAXIMO`; `diasSemana` não vazio, sem
  repetição, com valores de 0 (domingo) a 6; `ordinal` em 1..4 ou −1; `ocorrencias` de 1 a
  `OCORRENCIAS_MAXIMAS`; `em` só aceita uma data civil válida. O schema **não** sabe do
  início, então "`em` antes do início" é com a fase 04.
- `new ValidadorRepeticao().validar(brutos: unknown): Repeticao` lança
  `EntradaInvalidaException` (400) com uma mensagem por falha, por exemplo
  `intervalo: intervalo deve ser de 1 a 99` ou `campo nao permitido nesta frequencia`.
- **O que a estrutura não carrega vem do início da série:** o dia do mês da mensal
  `diaDoMes`, o dia da semana da mensal ordinal, o dia e o mês da anual, a semana (de
  domingo a sábado) a partir da qual a semanal conta o intervalo e o mês a partir do qual a
  mensal conta.

### `api/src/modulos/repeticao/Rrule.ts`

- `paraRrule(repeticao: Repeticao, inicio: DataCivil): string`. **Desvio:** o contrato
  dizia `paraRrule(repeticao)` (ver Decisões).
- `deRrule(texto: string): Repeticao`. Lança `RangeError` com a mensagem
  `RRULE fora do subconjunto: <motivo> ("<texto>")`.
- **Subconjunto exato.** Partes separadas por `;`, no formato `CHAVE=VALOR`, em maiúsculas
  e sem prefixo `RRULE:`:
  - `FREQ=DAILY|WEEKLY|MONTHLY|YEARLY` (obrigatória);
  - `INTERVAL=n` (1..99). `paraRrule` sempre escreve; `deRrule` aceita sem, e aí vale 1;
  - `BYDAY`: na semanal, uma lista sem ordinal de `SU,MO,TU,WE,TH,FR,SA`, obrigatória e sem
    repetição; na mensal, um só valor `1XX`..`4XX` ou `-1XX`;
  - `BYMONTHDAY=1..31`, só na mensal. A mensal tem exatamente um entre `BYDAY` e
    `BYMONTHDAY`;
  - `COUNT=n` (1..999) **ou** `UNTIL=AAAAMMDD` (data sem hora, inclusiva), nunca os dois;
  - `WKST=SU`, **obrigatória** (vem de `PRIMEIRO_DIA_SEMANA`).

  A diária e a anual não aceitam `BYDAY` nem `BYMONTHDAY`. Qualquer outra parte (`BYMONTH`,
  `BYSETPOS`…), valor ou repetição de parte reprova. As partes podem vir em qualquer
  ordem.
- **Forma canônica**, que é o que `paraRrule` escreve:
  `FREQ;INTERVAL;BYDAY|BYMONTHDAY;COUNT|UNTIL;WKST`, com os dias de domingo a sábado. Por
  exemplo: `FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR;WKST=SU` (dias úteis),
  `FREQ=MONTHLY;INTERVAL=1;BYDAY=-1TU;WKST=SU` e
  `FREQ=YEARLY;INTERVAL=1;UNTIL=20321231;WKST=SU`.
- Ida e volta: vale `deRrule(paraRrule(r, inicio))` igual a `r` quando os `diasSemana` estão
  em ordem crescente, que é a ordem que todo produtor deste módulo devolve. Vale também
  `paraRrule(deRrule(t), inicio) === t` para `t` canônico e coerente com o início. O
  `BYMONTHDAY` e o dia da semana do `BYDAY` mensal são redundantes com o início: `deRrule`
  confere só a faixa deles e não os guarda.

### `api/src/modulos/repeticao/MotorRepeticao.ts`

```ts
normalizarInicio(repeticao, data): DataCivil
expandir(repeticao, inicio, de, ate): DataCivil[]          // em ordem, dentro de [de, ate]
ocorrenciaExiste(repeticao, inicio, data): boolean
truncarAntes(repeticao, inicio, data): Repeticao | null    // null = nenhuma ocorrência sobra
restanteApos(repeticao, inicio, data): Repeticao | null    // null = nenhuma ocorrência sobra
deslocar(repeticao, inicio, dias): { repeticao: Repeticao; inicio: DataCivil }
```

- **Semântica:** `COUNT` conta a partir do início (nunca a partir de `de`), `UNTIL` é
  inclusivo, a mensal no dia 31 pula os meses curtos, o 29/02 anual só cai em ano bissexto,
  o −1 é o último daquele dia da semana no mês, e a semanal com intervalo conta as semanas
  a partir da semana do início.
- **`inicio` deve ser a primeira ocorrência** (já normalizada). Se não for, o motor não o
  trata como ocorrência: ele só ancora a contagem nele. É a mesma semântica da referência.
- **`normalizarInicio`** devolve a primeira data ≥ `data` que casa com a regra, contando
  a semana e o mês a partir da própria `data`, e **ignora o término**.
- **Avisos para as fases 04 e 05:**
  - **A 04 recusa um `em` anterior ao início normalizado.** Exemplo: segunda e quarta até
    06/10, salva numa terça 06/10, normaliza para 07/10 e fica sem nenhuma ocorrência.
  - **Regrave a `regra` sempre que a `data` da série mudar**, com
    `paraRrule(repeticao, novoInicio)`. Isso vale para normalização, `deslocar`, "esta e as
    seguintes" e qualquer outra mudança. A RRULE gravada repete o que vem do início (o
    `BYMONTHDAY` e o dia da semana do `BYDAY` mensal), mas o `deRrule` não guarda esses
    valores e o motor os ignora: quem manda é a `data`. Uma `regra` que não foi regravada
    fica com texto velho (por exemplo, `BYMONTHDAY=15` numa série que agora cai no dia 4).
    O motor não erra por isso, mas o texto gravado mente para quem o ler, como uma
    exportação futura.
- **`truncarAntes`**, a regra que termina na véspera de `data`:
  - com `nunca`, vira `em` na véspera;
  - com `em`, fica com o menor entre o `em` e a véspera, e não muda se o `em` já vem antes;
  - com `COUNT`, vira `em` na **última ocorrência antes de `data`** (e não na véspera,
    para não perder o limite). Exemplo: terça, 5 vezes desde 06/10, truncada em 27/10, vira
    `em 20/10`; truncada depois do fim (10/11), vira `em 03/11`;
  - devolve `null` quando nenhuma ocorrência vem antes de `data`, ou seja, quando `data` é
    o início ou vem antes dele.
- **`restanteApos`** dá a regra da série nova que começa em `data`, que **deve ser uma
  ocorrência** da original. Assim o alinhamento de semana e de mês da série nova coincide
  com o da original. Com `nunca`, a regra fica igual. Com `em`, também fica igual, ou é
  `null` se o `em` vem antes de `data`. Com `COUNT=N`, vira `COUNT=N − (ocorrências antes de
  data)`, ou `null` se não falta nenhuma. Exemplo: terça, 5 vezes desde 06/10, a partir de
  20/10, vira `apos 3`. Uma propriedade está provada contra a referência: a expansão de
  `truncarAntes` seguida da de `restanteApos`, começando no corte, dá a série original,
  sem perder nem repetir ocorrência.
- **`deslocar`**, frequência a frequência. O início anda `dias`, e o `em` também.
  - Diária: só o início muda.
  - Semanal: cada `diasSemana` vira `(d + dias) mod 7`, em ordem crescente. Por exemplo,
    (seg, qua) +2 dá (qua, sex), −1 dá (dom, ter), e (dom, qua) −1 dá (ter, sáb).
  - Mensal `diaDoMes`: a regra não muda, porque o dia vem do novo início.
  - Mensal ordinal: o dia da semana vem do novo início, e o ordinal é recalculado. Fica −1
    se a regra era −1 e o novo início ainda é o último do mês. Senão, toma o ordinal do
    novo início (1 a 4), e o 5º dia da semana vira −1. Exemplos: primeira terça +21 cai em
    27/10, que é a 4ª terça (e a última), e fica 4; última terça −7 vira 3; última sexta
    −3 cai em 27/10, a última terça, e fica −1.
  - Anual: a regra não muda, porque o dia e o mês vêm do novo início.

  O novo início sempre casa com a regra deslocada.

  **Cuidado, fase 05:** o `deslocar` só é um deslocamento exato da série na **diária**, na
  **semanal de intervalo 1** e na **semanal de intervalo maior cujos dias não cruzam o
  sábado**. Nos outros casos, a regra nova segue o contrato, mas
  as ocorrências dela não são as da original mais `dias`: a 05 perde ou ganha datas. Casos
  medidos com o motor (original deslocada contra a regra nova):
  - **Semanal com intervalo maior que 1 cruzando o sábado** (a semana começa no domingo,
    `WKST=SU`). Seg e sáb a cada 2 semanas, desde 05/10/2026, +1, vira dom e ter. A
    original deslocada dá 06, 11, 20 e 25/10; a regra nova dá 06, 18 e 20/10, e 01/11.
  - **Mensal no dia do mês cruzando o fim do mês.** Dia 15 desde 15/10/2026, +20, vira
    dia 4. A original deslocada dá 04/11, 05/12 e 04/01; a regra nova dá 04/11, 04/12 e
    04/01.
  - **Dia 31 levado ao dia 1.** Dia 31 desde 31/01/2026, +1. A original deslocada dá
    01/02, 01/04 e 01/06; a regra nova (dia 1) ganha 01/03, 01/05 e 01/07.
  - **Mensal ordinal.** Última terça desde 27/10/2026, −7, vira "3ª terça". A original
    deslocada dá 20/10, 17/11 e 22/12; a regra nova dá 20/10, 17/11 e 15/12.
  - **Anual em 29/02.** 29/02/2024, +1, vira "todo 01/03". A original deslocada dá só
    01/03/2024 e 01/03/2028; a regra nova ganha 2025, 2026 e 2027.

  O design já prevê isso: as conclusões e exclusões "ficam onde a data correspondente
  continua existindo". A 05 não pode supor que toda data da original deslocada existe na
  regra nova, nem que a regra nova não tem datas a mais.

### `api/src/modulos/data-civil/DataCivil.ts` (só acréscimos; nada existente mudou)

- `diaAbsoluto(data): number`: dias desde 01/01/1970 (dia 0), sem `Date`.
- `dataDoDiaAbsoluto(dia): DataCivil`: lança `RangeError` fora de 0001..9999 ou se o dia não
  for inteiro. Tem memo (ver Decisões).
- `diaAbsolutoDe(ano, mes, dia): number | null`: devolve `null` se o dia não existe no mês.
  O ano não é limitado.
- `partesDoDiaAbsoluto(dia)` devolve
  `{ ano, mes, diaDoMes, diaDaSemana, ordinalNoMes, ultimaNoMes, diasNoMes }`, sem string e
  sem `Date`.

Para a fase 06 (produtividade), se precisar só somar: o laço interno (`ocorrencias`, que
gera números de dia) é privado. Expor uma variante que devolva números, ou contagens, é uma
mudança pequena neste módulo, e evita a conversão para string, que era 85 % do custo antes
do memo.

## TDD (etapa vermelha)

- `DataCivil` (4 funções novas e a referência de 1890 a 2110): 7 testes falharam com os
  stubs (`nao implementado`). Mutação `1460 → 1461` no `civil_from_days`: 3 falharam.
- `ValidadorRepeticao.validar`: 27 falharam com o stub (erro que não era
  `EntradaInvalidaException`). Mutação que aceita dia repetido: 2 falharam.
- `paraRrule` e `deRrule`: 64 falharam com os stubs. Mutação sem a checagem do `WKST`: 2
  falharam.
- Motor (`normalizarInicio`, `expandir`, `ocorrenciaExiste`, `truncarAntes`,
  `restanteApos`, `deslocar`): 40 falharam com os stubs (`nao implementado`). Mutações
  derrubaram os testes certos:
  - `COUNT` virando véspera no `truncarAntes`: 1;
  - `COUNT` sem descontar no `restanteApos`: 3;
  - −1 sem recalcular no `deslocar`: 1;
  - semanal contando dias antes do início: 6;
  - busca curta no `normalizarInicio`: 4.
- `%` negativo no `deslocar` **sobreviveu** à primeira bateria. Acrescentei o teste
  "semanal que volta do domingo vai ao sábado", que falha com a mutação e passa sem ela.
- **Erros plantados contra o teste de referência.** O teste não para na primeira
  divergência: compara as 900 e falha com `N de 900 comparacoes divergem da referencia`,
  listando as 5 primeiras, cada uma com a regra, o início, o intervalo e onde as listas se
  separam. Depois da revisão, o gerador ficou mais forte (ver Números). Contagens com a
  semente do spec, só no teste de referência, sem contar os exemplos:

  | Erro plantado | Comparações que divergem | Com as sementes 1 a 4 | Testes que falharam |
  |---|---|---|---|
  | `UNTIL` exclusivo | **72 de 900** (antes da revisão: 2) | 73, 82, 88 e 80 | 5 |
  | `COUNT` contado a partir de `de` | **137 de 900** | 141, 153, 117 e 119 | 2 |
  | 29/02 vira 28/02 na anual | **35 de 900** (antes da revisão: 0) | 29, 24, 29 e 22 | 3 |

  Primeira divergência de cada um:
  - `UNTIL` exclusivo:
    `{"repeticao":{"frequencia":"anual","intervalo":28,"termino":{"tipo":"em","data":"2031-02-04"}},"inicio":"2031-02-04","de":"2030-11-15","ate":"2031-06-13"}: 1 esperadas, 0 obtidas; na posicao 0: esperado "2031-02-04", obtido null`;
  - `COUNT` a partir de `de`:
    `{"repeticao":{"frequencia":"semanal","intervalo":5,"diasSemana":[1,3],"termino":{"tipo":"apos","ocorrencias":3}},"inicio":"2009-04-24","de":"2014-12-16","ate":"2015-12-14"}: 0 esperadas, 3 obtidas; na posicao 0: esperado null, obtido "2014-12-17"`;
  - 29/02 vira 28/02:
    `{"repeticao":{"frequencia":"anual","intervalo":1,"termino":{"tipo":"apos","ocorrencias":186}},"inicio":"2032-02-29","de":"2037-09-05","ate":"2038-10-04"}: 0 esperadas, 1 obtidas; na posicao 0: esperado null, obtido "2038-02-28"`.

  Os três foram desfeitos.
- **Laço sobre strings (V1) no lugar do motor:** troquei o corpo do `expandir` por um laço
  dia a dia com `somarDias`, `diasEntre`, `diaDaSemana`, `ordinalNoMes` e `ehUltimaNoMes`.
  Depois da revisão, o teste de custo reprovou: aquecimento em 1975 ms, depois 2931, 2902 e
  2856 ms, com `expected 2856.11 to be less than 300`. Os outros 40 testes do arquivo
  passaram com o V1, inclusive a referência mais forte: ele está certo, só é lento.
  Desfeito.

Todas as mutações foram feitas sobre uma cópia guardada na raiz e restauradas dela,
conferindo depois que o código plantado tinha sumido.

## Decisões

- **`paraRrule(repeticao, inicio)`, e não `paraRrule(repeticao)`.** O contrato pede
  `BYMONTHDAY` na mensal e `BYDAY=1TU` na ordinal, mas a estrutura do design §8.3 não
  carrega nem o dia do mês nem o dia da semana: eles vêm do início. Sem o início não dá
  para escrever a RRULE. `deRrule(texto)` ficou como o contrato pede. A alternativa seria
  pôr o dia na estrutura, o que mudaria a forma HTTP do design.
- **O laço gera ocorrência por ocorrência, sobre inteiros, em vez de visitar cada dia com
  um predicado.** A diária soma o intervalo, a semanal anda de semana em semana e soma a
  posição de cada dia, a mensal anda de mês em mês e a anual de ano em ano. O custo fica
  proporcional ao número de ocorrências desde o início, e não pula direto para `de` (o
  contrato permite isso). Está dentro da emenda, porque o laço roda sobre o número do dia,
  e deixa a referência ingênua do spec com um algoritmo diferente do real. Se o real
  também fosse um predicado por dia, o teste seria quase uma cópia dele.
- **Memo em `dataDoDiaAbsoluto`.** Medido: a conversão de 256 mil dias para string levava
  de 80 a 95 ms, de um total de ~103 ms. Com um `Map` de dia para `DataCivil`, que esvazia
  ao passar de 100 mil entradas, o custo caiu para 12 a 23 ms. A revalidação com
  `dataCivil()` continua, porque não há cast (o type-coverage reprova `as`). É o único
  estado de módulo do `DataCivil`, e o resultado continua determinístico.
- **`diaAbsolutoDe(ano, mes, dia)`** é um acréscimo além do que a emenda lista (ida e volta
  e partes). A mensal e a anual precisam montar "dia 31 deste mês" sem string, e o `null`
  já resolve o dia que não existe.
- **A aritmética nova é o algoritmo de Hinnant, sem `Date`.** As funções antigas do
  `DataCivil` continuam com `Date.UTC`, intocadas, para não mudar o que existe. Ficam duas
  implementações da mesma conversão, cada uma conferida contra um calendário ingênuo: a
  antiga pelo teste de referência que já existia (2000 pares), a nova por um teste novo,
  dia a dia, de 1890 a 2110.
- **`null` significa "nenhuma ocorrência sobra"** em `truncarAntes` e `restanteApos`.
- **O `deRrule` é permissivo** com a ordem das partes e com o `INTERVAL` omitido, que é
  inofensivo. É **estrito** com a falta de `WKST`, que no RFC vale `MO` e mudaria a
  contagem da semanal com intervalo, com o prefixo `RRULE:` e com minúsculas.
- **O schema e o tipo ficam em `ValidadorRepeticao.ts`**, com a classe `ValidadorRepeticao`,
  seguindo a skill de arquitetura (schemas no topo do validador, sem arquivo só de schema).
  `esquemaRepeticao` é exportado para a composição na fase 04.
- No spec do motor, o teste de partição (`truncarAntes` mais `restanteApos`) ficou dentro
  de `describe("restanteApos")`, por causa da regra da skill de um `describe` por método.

## Pendente

- Nada da fase. Para as fases 04 e 05, os avisos junto do `normalizarInicio`: recusar um
  `em` anterior ao início normalizado e regravar a `regra` com `paraRrule` sempre que a
  `data` mudar. A 04 compõe o `esquemaRepeticao` no schema da tarefa.
- A pendência do parser de `date[]` (fase 00) não se aplica: esta fase não toca o banco.

## Números medidos

- **Custo**, no teste `expandir › 300 series misturadas…`, que imprime a linha `custo:`:
  300 séries (100 diárias; 100 semanais, com 1 a 5 dias e intervalo 1 ou 2; 100 mensais,
  metade no dia do mês e metade ordinais), com início até 365 dias antes do período.
  Términos: 60 % nunca, 20 % em data e 20 % após N. São 256 160 ocorrências em
  `PERIODO_MAXIMO_DIAS` = 3660 dias. O aquecimento levou de 21 a 22 ms, com o memo já
  em parte cheio pelos testes anteriores do arquivo, e as três rodadas seguintes, de
  **12 a 23 ms**. O teste afirma o melhor de três abaixo de 300 ms. Sem o memo: ~103 ms.
  Com o V1 plantado: de 2,0 a 3,0 s.
- **Referência ingênua:** semente 20261006, 300 regras e 900 intervalos comparados, com mais
  de 10 mil ocorrências no total. Também 300 regras para `ocorrenciaExiste` (semente +1) e
  300 partições `truncarAntes`/`restanteApos` (semente +2). O gerador, depois da revisão:
  - **Frequências:** diária 20 %, semanal 20 %, mensal no dia do mês 10 %, mensal ordinal
    30 % (40 % delas na "última", ou seja, ~12 % das regras) e anual 20 %.
  - **Início:** 40 % caem num dia de borda: 29/02 do próximo ano bissexto (40 % das
    bordas), dia 31 (30 %), dia 30 (15 %) e 28/02 (15 %). Metade das séries que começam em
    29/02 é anual, com intervalo de 1 a 3.
  - **Término:** nunca 30 %, em data 35 % e após N 35 %. Em 60 % dos "em", a data é uma
    ocorrência de verdade (uma das 200 primeiras da ingênua).
  - **Intervalos:** os dois primeiros de cada regra são aleatórios. O terceiro, quando a
    série tem fim (o `em` ou a N-ésima ocorrência), passa por cima dele, com até 400 dias
    de cada lado.

  O arquivo inteiro do motor roda em ~1,3 s.
- A referência do `DataCivil` cobre todos os dias de 1890 a 2110 (80 mil), e não uma
  amostra.

## Surpresas

- Um `expect` por dia nos 80 mil dias da referência do `DataCivil` estourou os 5 s do
  Vitest. Passei a acumular as divergências e afirmar a lista no fim.
- O zod 4 tipa o `error` do `discriminatedUnion` só como `invalid_union`, mas, em tempo de
  execução, também chega `invalid_type` (a entrada não é objeto). A mensagem decide pelo
  `input`.
- **Desvio de processo:** num laço que rodava os passos do `check:static` um a um,
  redirecionei a saída para `/tmp/null.txt`, fora da raiz, e apaguei o arquivo logo depois.
  Não tinha conteúdo do projeto. As outras sondas temporárias (`sonda-zod.mjs`,
  `sonda-custo.mts`, `sonda-deslocar.mts`, `mutar.py`, `*.bak`) ficaram dentro de `api/` e
  foram apagadas.
- Uma vez, `pnpm check:static > /dev/null` saiu com código 2 sem erro visível. Rodando de
  novo, com a saída num arquivo, e passo a passo, todos os passos deram 0. Não reproduzi.
  Na revisão, uma rodada (com código 0) imprimiu do semgrep "The following config files
  produced errors" e um traceback de `io.open`; nas duas rodadas seguintes, não apareceu.
  Parece intermitente do semgrep, sem ligação com o código.
- **O contrato estava incompleto na seção "Leia".** Li também:
  - `spikes/expansao/medir.mts`, citado pela tarefa 11;
  - a skill `testes-automatizados-backend`;
  - `src/validacao/entrada.ts`, `ValidadorUsuario.ts` e `ExcecaoHttp.ts` (convenção do zod
    e das exceções);
  - `api/eslint.config.mjs` e o começo do `dependency-cruiser.config.mjs`;
  - a seção 9 do design.
