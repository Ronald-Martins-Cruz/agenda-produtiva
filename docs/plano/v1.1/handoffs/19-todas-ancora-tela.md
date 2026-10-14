# Handoff 19 — A página de edição mostra a regra que grava

Estado: **completa**. Os cinco comandos de verificação passam na vaga 2:
- `pnpm -C api check:static`: código 0, Semgrep com 0 achados (com os arquivos novos no índice);
- `pnpm -C api test`: 23 arquivos e 569 testes (a API não mudou);
- `pnpm -C app typecheck`;
- `pnpm -C app lint`: 0 erros e os mesmos 3 avisos de antes, todos em `shared/shadcn/`;
- `pnpm -C app test:e2e`: **171 testes** passaram (eram 161, mais os 10 novos), em 9,1 min, na primeira rodada.

Sem migração, e sem mudança na API nem na massa.

## O que ficou pronto

Na página de edição, a regra própria da série (a que não é atalho) anda com a data como a API a
anda, a partir da data original da ocorrência, e o texto mostrado é o que "Esta e as seguintes" e
"Todas" gravam. O `PATCH` não leva essa regra quando a data muda (a API a anda sozinha), e passa a
levar sempre o atalho ou a regra do "Personalizar…" com a data mudada, mesmo com a estrutura da
série ("Todos os dias úteis"). Os E2E conferem, depois de salvar, os detalhes e a grade.

## Contratos para a próxima fase

### Onde mora o cálculo da regra andada

`app/src/features/editar-tarefa/model/regraAndada.ts`:

```ts
regraAndada(repeticao: Repeticao, original: DataCivil, data: DataCivil): Repeticao
```

É o `deslocar(R, O, d)` da API (`MotorRepeticao.ts`, handoff 18), com *d* = `data` − `original`.
O ordinal da mensal sai de `ordinalNaData(continuaUltima, data)`, em `model/atalhos.ts`, que é o
mesmo cálculo do atalho "na primeira"/"na última" que acompanha a data (o `regraDoAtalhoNaData`
passou a usá-lo). O texto parte da data nova (`descreverRepeticao(regra, data)`).

| Frequência | Regra andada (app) | `deslocar` (API, handoff 18) |
|---|---|---|
| diária | igual | igual |
| semanal | cada dia `(dia + d) mod 7`, em ordem crescente | idem |
| mensal no dia do mês | igual; o dia vem da data nova (o texto parte dela) | idem |
| mensal ordinal | −1 se era −1 e a data nova é a última do dia da semana no mês; senão o ordinal da data nova, e o 5º vira −1 | idem |
| anual | igual; o dia e o mês vêm da data nova | idem |
| término | `em` + *d* (no máximo 31/12/9999, ver Decisões); `apos` e `nunca` iguais | `em` + *d*; `apos` e `nunca` iguais |

Tabela de entrada → texto (as marcadas com E2E estão provadas pelos detalhes depois de salvar; as
outras saem da mesma função e foram conferidas à mão contra a tabela da API):

| Regra com que a página abriu | Data original → nova | Texto mostrado |
|---|---|---|
| Mensal no dia 6, 3 vezes | 06/11 → 08/11 | Mensal no dia 8, 3 vezes (E2E, "Todas") |
| Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026 | 14/10 → 15/10 | Semanal: cada terça-feira, quinta-feira e sábado, até 31 de outubro de 2026 (E2E, "seguintes") |
| Mensal na primeira terça-feira (a de 03/11, movida para 06/11 com "Esta") | 03/11 → 13/11 | Mensal na segunda sexta-feira (E2E, só a tela) |
| idem, com a data de volta a 06/11 | — (sem `data` no `PATCH`) | Mensal na primeira terça-feira |
| Mensal na última sexta-feira, 2 vezes (30/10) | 30/10 → 23/10 | Mensal na quarta sexta-feira, 2 vezes |
| idem | 30/10 → 31/10 | Mensal no último sábado, 2 vezes |
| Mensal na segunda quinta-feira, 3 vezes (08/10) | 08/10 → 29/10 (a 5ª) | Mensal na última quinta-feira, 3 vezes |
| A cada 2 semanas: cada segunda-feira e quarta-feira, 5 vezes (05/10) | 05/10 → 03/10 | A cada 2 semanas: cada segunda-feira e sábado, 5 vezes |
| A cada 2 anos em 6 de outubro | 06/10 → 08/10 | A cada 2 anos em 8 de outubro |
| Diariamente, 4 vezes | qualquer | Diariamente, 4 vezes |

### A escolha fixa (`model/escolha.ts`)

`EscolhaRepeticao` `fixa` ganhou `aberta`: `{ tipo: "fixa"; repeticao; ancora; aberta }`.
- `ancora` é a data original da ocorrência (`dataOriginal`, ou o início na avulsa); `aberta` é a
  data com que a página abriu (a mostrada, que numa ocorrência movida é outra).
- Na data `aberta`, a regra é a da série, e o texto parte da `ancora` (o `PATCH` não leva `data`,
  então *d* = 0 na API). Em outra data, a regra é `regraAndada(repeticao, ancora, data)` e o texto
  parte da data. A regra sai só da data: voltar à `aberta` devolve o texto de antes.
- `semRepeticao(data)` ("Não se repete") preenche `ancora` e `aberta` com a data. O
  `_opcoesDeRepeticao.ts` passou a usá-la.
- `repeticaoDaEscolha`, `ancoraDaEscolha` e `escolhaInicial` mudaram por dentro; as assinaturas são
  as mesmas.

### O que o `PATCH` leva (`model/mudancas.ts` e `model/formulario.ts`)

- `mudancasEntre(inicial, atual, regraDaSerie: boolean)`: o terceiro parâmetro é novo.
- `repeticaoAoSalvar(inicial: FormularioEdicao, atual: FormularioEdicao): RepeticaoAoSalvar`, com
  `RepeticaoAoSalvar = { repeticaoMudou: boolean; regraDaSerie: boolean }`. `regraDaSerie` é "a
  escolha é a fixa com regra" (a regra própria da série, andada ou não).
- `useSalvarEdicao().salvar(dados, repeticao: RepeticaoAoSalvar)` (era `salvar(dados,
  repeticaoMudou: boolean)`). O `_EdicaoTarefa.tsx` chama `salvar(dados, repeticaoAoSalvar(base,
  formulario))`.

A `repeticao` no corpo, por escolha mostrada e data mudada (`data` só vai quando mudou). Com
"Esta tarefa", ela nunca vai (`semARepeticao`, como antes):

| Escolha mostrada | Data igual ("seguintes"/"todas") | Data mudada ("seguintes"/"todas") |
|---|---|---|
| a regra própria da série (a `fixa` com regra), andada ou não | não vai | **não vai**: a API a anda com o `deslocar`, e mandá-la recomeçaria o "após *N*" em "seguintes" |
| um atalho (`atalho`) ou uma regra do "Personalizar…" (`regra`), inclusive o atalho com que a página abriu e que só acompanhou a data | vai só se difere da regra da série (`mesmaRepeticao`), como antes | **vai sempre**, na data nova, mesmo com a estrutura da série ("Todos os dias úteis"), que a API grava como veio |
| "Não se repete" | vai `null` se a tarefa tinha repetição | idem |

Os escopos não mudaram: "Esta tarefa" some só quando o usuário mudou a repetição
(`repeticaoMudou`). A regra própria andada e o atalho que acompanhou a data não contam.

### Depois de salvar

A página sai para a visão de `voltar` na data do formulário (`destinoAoSalvar`), como antes, e a
agenda carrega `/ocorrencias` de novo. Nada na página reabre a ocorrência editada nem supõe que
ela continua existindo. Ela pode sumir com "Todas" (handoff 18), e a visão simplesmente não a
mostra.

### Page objects e suporte dos E2E

- **`suporte/conferir.ts`** (novo): `porExtenso(data)`, `caminho("mes" | "semana", data)`,
  `conferirNoMes(page, titulo, presentes, ausentes)`, `conferirNaSemana(page, titulo, presentes,
  ausentes)` e `conferirTexto(page, titulo, data, texto)`. As datas entram como `AAAA-MM-DD`. O
  `conferirNoMes`, o `conferirTexto` e o `porExtenso` vieram de `repeticao.spec.ts`, que agora os
  importa. O `conferirTexto` confere, antes de clicar, que a tarefa está no dia. O
  `conferirNaSemana` existe porque o Mês esconde no "+N mais" o que passa da célula (12/10 da
  massa).

## TDD (etapa vermelha, por comportamento)

Contra o código da fase 18:
- **"Mensal no dia 6, 3 vezes" de 06/11 a 08/11, com "Todas" e com "Esta"**: `Expected: "Mensal no
  dia 8, 3 vezes"` / `Received: "Mensal no dia 6, 3 vezes"` (o texto na página).
- **Semanal +1 com "seguintes"** e **ir e voltar**: `Expected: "Semanal: cada terça-feira,
  quinta-feira e sábado, até 31 de outubro de 2026"` / `Received: "Semanal: cada segunda-feira,
  quarta-feira e sexta-feira, até 30 de outubro de 2026"`.
- **A regra própria não vai no `PATCH`**: com a regra já andando na tela e o `mudancasEntre`
  antigo, o corpo da "seguintes" da Água trouxe `+ "repeticao": { diasSemana: [2, 4, 6], termino:
  { tipo: "em", data: "2026-10-31" } … }`.
- **Condomínio, a ocorrência movida (expectativa trocada)**: `Expected: "Mensal na segunda
  sexta-feira"` / `Received: "Mensal na primeira terça-feira"`.
- **Condomínio, o Personalizar concluído sem mudar nada na data de abertura** (acrescentado na
  revisão; já passava): mutação no `escolhaAoConcluir` para sempre devolver `escolhaDe(repeticao,
  data)`. Falhou em `editar-data-serie.spec.ts:256` com `Expected: "Mensal na primeira
  terça-feira"` / `Received: "Mensal na primeira sexta-feira"`. Mutação desfeita de uma cópia no
  scratchpad. Rodei o spec duas vezes com ela (antes e depois do helper), e o resultado foi o mesmo.
- **"Todos os dias úteis" com a data mudada e "Todas"**: pela série gravada. Os detalhes não
  mostram "Todos os dias úteis (segunda a sexta-feira)" (`toBeVisible` falhou: a API andou os dias
  da semana).
- **A regra mudada com "Todas" (os quatro casos) e o arraste da mensal**: já passavam com a 18.
  Mutação: o `api/src/modulos/tarefa/GestorTarefa.ts` trocado pelo de `90876e1` (o `editarTodas`
  antigo), com cópia no scratchpad e restaurado depois (o `git diff` da `api/` ficou vazio). Os
  cinco falharam: os quatro por não achar a ocorrência em 06/10 (o clique dos detalhes esperou até
  o timeout; depois disso pus no `conferirTexto` a conferência de presença, que dá a mensagem
  direta), e o arraste com `Expected: 1` / `Received: 0` em 05/12.

## Os cenários

Novos, em `app/spec/e2e/repeticao-gravada.spec.ts` (10):
- "a regra mudada com 'Todas' numa ocorrência que não é a primeira", numa diária desde 01/10,
  editada na de 06/10: "Anual em 6 de outubro", "Mensal na primeira terça-feira" (06/10 e 03/11),
  o Personalizar "Mensal no dia 6" e o Personalizar "A cada 2 dias" (02, 04, 06 e 08/10, com a de
  06/10 na grade). Cada um confere o texto nos detalhes e os dias na Semana (e no Mês, quando cabe).
- 'a regra própria "Mensal no dia 6, 3 vezes" anda com a data': com "Todas" (corpo sem
  `repeticao`; detalhes "Mensal no dia 8, 3 vezes"; 08/10, 08/11 e 08/12, e não 08/01) e com "Esta"
  (só a de 06/11 vai a 08/11; os detalhes da de 06/12 continuam "Mensal no dia 6, 3 vezes").
- "a regra própria semanal anda com a data": a Água da massa, de 14/10 a 15/10, com "Esta e as
  seguintes" (corpo sem `repeticao`; ter, qui e sáb até 31/10); e ir e voltar na data devolve o
  texto de antes, sem `PATCH`.
- '"Todos os dias úteis" com a data mudada': 07/10 → 09/10 com "Todas"; a grade e os detalhes
  primeiro, depois o corpo com `diasSemana: [1, 2, 3, 4, 5]`.
- 'arrastar com "Todas"': mensal no dia 15 desde 15/10, a de 15/11 arrastada para 05/12 no Mês de
  novembro fica em 05/12 (e 05/11 e 05/01; nada em 04/12, 15/11 e 15/12); detalhes "Mensal no dia 5".

Com a expectativa trocada (comentário que cita a fase 19 no próprio cenário):
- `editar-data-serie.spec.ts` › "a repetição mostrada sai da escolha e da data, não do caminho" ›
  "uma ocorrência movida para outro dia da semana abre com a regra da série, **que anda com a data
  a partir da original**" (o título era "…, que não acompanha a data"). Em 13/11, a página mostrava
  "Mensal na primeira terça-feira" e agora mostra "Mensal na segunda sexta-feira" (03/11 + 10 dias),
  também depois de concluir o Personalizar sem mudar nada. Troquei o título junto, porque o antigo
  afirmava o contrário, como a fase 18 fez no dela.
  - **Conferência acrescentada na revisão:** em 13/11, a regra andada e o atalho "mensal" de 13/11
    têm o mesmo texto ("Mensal na segunda sexta-feira"), e a conferência do Personalizar concluído
    sem mudar nada deixou de distinguir se a escolha continuou `fixa`. Por isso o cenário também
    conclui o Personalizar sem mudar nada **na data de abertura (06/11)**, antes de mudar a data, e
    afirma que a página continua com "Mensal na primeira terça-feira" (e não o atalho "na primeira
    sexta-feira" de 06/11) e que "Esta tarefa" continua oferecida (muda o título, "Salvar" mostra
    os três escopos, "Cancelar" volta ao formulário sem `PATCH`). A conferência em 13/11 ficou.
  - Para o `describe` não passar do limite de linhas do lint, a montagem (criar o Condomínio, mover
    a de 03/11 para 06/11 com "Esta" e reabrir) foi para o helper `abrirCondominioMovido`, no molde
    do `moverAcademiaDe13Para15` do mesmo arquivo. As conferências são as mesmas.

Nenhum cenário foi apagado. O handoff 18 não apontou E2E a trocar.

## Decisões que o contrato não fechava

1. **A fixa guarda a data com que a página abriu (`aberta`)**, e não só a âncora. É o que dá *d* = 0
   na data mostrada de uma ocorrência movida (o `PATCH` não leva `data`) e *d* = data − original
   nas outras, como a API mede.
2. **Um "Personalizar…" escolhido também vai sempre com a data mudada**, e não só o atalho. É o que
   o handoff 18 pede ("um atalho ou um 'Personalizar' que o usuário escolheu"). Na prática, só a
   escolha `fixa` com regra fica de fora.
3. **O `em` andado não passa de 31/12/9999.** `somarDias` lança `RangeError` fora das datas
   suportadas, e isso quebraria a página enquanto o usuário digita um ano distante. Nesse caso o
   texto mostra o `em` em 31/12/9999, e quem recusa é a API (422 `data: a serie sairia das datas
   suportadas`). Para baixo não há risco: o `em` não vem antes da ocorrência, então o `em` andado
   não vem antes da data nova.
4. **`regraAndada` em arquivo próprio**, e o ordinal (`ordinalNaData`) extraído de
   `regraDoAtalhoNaData`, para o atalho e a regra própria andarem pelo mesmo cálculo.
5. **O que salvar precisa saber da repetição virou `repeticaoAoSalvar`** no `model/`, para a decisão
   ficar pura e o `_EdicaoTarefa` não passar do limite de linhas do lint.
6. **O arraste da mensal ficou no spec novo**, e não em `arrastar-tarefa.spec.ts`: ele cria a série
   pela página (o Personalizar), como os outros cenários do arquivo, e a massa não tem mensal no
   dia (pôr uma lá mudaria outubro, novembro e dezembro de outros specs).
7. **Os helpers de conferência foram para `suporte/conferir.ts`** e o `repeticao.spec.ts` passou a
   importá-los. É uma mudança mecânica num spec existente, sem mudar o que ele confere (o
   `conferirTexto` ficou mais estrito: confere a presença antes do clique).

## O que ficou pendente

- Nada da fase.
- **Conclusões que somem nos dias úteis com "Todas" e a data mudada** (anotação do revisor; vai
  junto da pendência "Ocorrência que some com Todas"). Agora a regra vai no corpo, e a série
  continua de segunda a sexta, mas as conclusões e exclusões andam *d* dias (`migrarExcecoes`,
  design §3.1, tabela do handoff 18), e as que caem em sábado ou domingo somem. Exemplo: uma
  conclusão em qui 08/10, com a data levada +2, cai em sáb 10/10 e some, o que muda a
  produtividade de uma semana passada. Antes desta fase, sem a regra no corpo, a API andava os
  dias da semana junto, e essa conclusão sobrevivia. É o comportamento decidido, e não foi mexido.
- As pendências da página de edição que o contrato deixa de fora continuam como estavam ("Atalho
  enganoso numa ocorrência movida", "Ocorrência movida aberta pelo endereço", "Página de edição
  duplica a criação", "Volta depois de criar pela página completa", "Ocorrência que some com
  Todas").
- Não usei `hoje()` em nada novo. Os E2E usam datas fixas da massa.

## Números medidos

- E2E: 171 testes em 9,1 min (com o `preparar-banco`, contado como no handoff 18).
- O spec novo roda em ~2 min (10 cenários, cada um criando a série pela página).

## Surpresas

- **O contrato não listava** o `_EdicaoTarefa.tsx`, o `_opcoesDeRepeticao.ts`, o
  `PaginaEditarTarefa.tsx`, o README da feature, os page objects que o spec usa e o
  `descreverRepeticao` (para os textos), e precisei deles. Também li o `deslocar` do
  `MotorRepeticao.ts` (linhas 302 a 342) para conferir a tabela do handoff 18; ela bate.
- **Com "Todas" nos dias úteis, 05/10 e 06/10 somem.** A série de segunda a sexta desde 05/10, com a
  de 07/10 levada a 09/10, passa a começar em 07/10 (o início andado 2 dias), como a tabela do
  handoff 18 diz. É o comportamento decidido, mas o usuário pode estranhar. O E2E não afirma isso,
  só que a série fica de segunda a sexta.
- O `-g` do Playwright conta o projeto `preparar-banco` como "1 passed" nas rodadas filtradas.
- Os arquivos novos estão em LF; o git avisa que vai trocá-los por CRLF, e o aviso é inofensivo.
- No ajuste da revisão, uma rodada do `editar-data-serie.spec.ts` teve a página de login em branco
  num cenário que não mudou (o intermitente conhecido). A rodada seguinte passou com os 6 cenários.
  Depois do ajuste, rodei só esse spec, não a suíte inteira.
