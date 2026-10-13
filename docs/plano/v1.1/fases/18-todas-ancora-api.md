# Fase 18 — "Todas" ancorado na ocorrência, na API

- **Depende de:** — (a v1 está na `main`)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** editar ou mover uma ocorrência com "Todas as tarefas" grava a
  regra ancorada nessa ocorrência. "Anual em 6 de outubro" pedida na de
  06/10 fica em 6 de outubro, e a ocorrência arrastada fica onde foi solta.

## Objetivo

A regra não guarda tudo o que a define. O dia do mês, o dia da semana da
mensal ordinal e o dia e o mês da anual vêm da data de início da série, e a
contagem do "a cada *N*" parte dela (handoff 03). Hoje, `editarTodas` calcula
a regra nova a partir do início da série:

- com uma repetição nova, `normalizarInicio(nova, início + d)`;
- sem ela, `deslocar(R, início, d)`.

A tela calcula tudo pela ocorrência aberta, e por isso grava outra regra: na
diária desde 01/10, "Anual em 6 de outubro" pedida na de 06/10 com "Todas"
vira "Anual em 1 de outubro". O usuário decidiu (escopo §2) que "Todas"
ancora na ocorrência, inclusive no arraste. Esta fase muda a regra na API. A
19 ajusta a tela.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md` e
  `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v1.1/escopo.md` §2 e `docs/plano/v1.1/decisoes.md` (montagem)
- `docs/plano/v1/handoffs/03-motor-repeticao.md`: as seções de
  `normalizarInicio`, `deslocar` e "Cuidado, fase 05"
- `docs/plano/v1/handoffs/05-repetidas-escopos.md`, seção "Contratos para a
  próxima fase" (o corpo do `PATCH`, o deslocamento *d*, a regra da série
  nova e a migração das exceções)
- `docs/design.md` §3 e §3.1
- O código que esta fase muda: `api/src/modulos/tarefa/GestorTarefa.ts`
  (`editarTodas`, `editarSeguintes`, `serieNova`, `repeticaoPedida`,
  `deslocarSerie`, `inicioDaSerie`) e
  `api/src/modulos/repeticao/MotorRepeticao.ts`

## Você possui

`api/src/modulos/repeticao/**`, `api/src/modulos/tarefa/**`,
`api/spec/modulos/repeticao/**`, `api/spec/modulos/tarefa/**`,
`api/docs/openapi.yaml`, a seção §3.1 do `docs/design.md`.

## A regra

Termos: a série tem regra *R* e início *S*. O pedido é sobre a ocorrência
*O* (`dataOriginal`), com deslocamento *d* = `data` − *O* (0 sem `data`). A
**âncora** é *A* = *O* + *d*, a data nova da ocorrência.

**"Todas", com a série continuando repetida** (`repeticao` ausente ou não
nula):

1. **A regra nova *R'*:**
   - com uma `repeticao` diferente da da série, ou enviada com *d* ≠ 0, ela
     vale como veio. O que ela não guarda e a contagem do intervalo saem de
     *A*;
   - sem `repeticao` (ou igual à da série com *d* = 0), *R'* é a regra da
     série andando a partir da ocorrência, `deslocar(R, O, d)`, e não mais a
     partir do início. É o que o "Esta e as seguintes" já faz.
2. **A âncora efetiva *A\**** é *A* se *A* casa com *R'*. Senão, é a
   primeira data depois de *A* que casa (design §3, como o
   `normalizarInicio`). Exemplo: semanal "seg e qua" pedida numa terça.
3. **O início novo *S'*** é a primeira ocorrência de *R'*, expandida com o
   início em *A\**, e estendida para trás, que não fica antes de *S* + *d*.
   Assim a série continua cobrindo o seu passado, andado *d* dias, e passa
   por *A\**.
4. **O término:** o `em` fica como veio (no `deslocar`, ele anda *d*); o
   "após *N*" conta a partir de *S'*. Sem ocorrência a partir de *S'*, 422,
   como hoje.
5. **As conclusões e exclusões não mudam de regra:** andam *d* e ficam onde
   a data existe em *R'* desde *S'* (`migrarExcecoes`). A série sem nenhuma
   ocorrência visível continua sendo recusada com 422.
6. **Com *d* = 0 e sem regra nova**, a série fica exatamente como está (*R*
   e *S*). Isso é uma edição de título, hora, peso ou descrição.

**"Esta e as seguintes":** já ancora na ocorrência. Muda um caso só: a
`repeticao` enviada igual à da série, com *d* ≠ 0, vale como veio,
ancorada em *A*, e não passa pelo `deslocar`. Na emenda da fase 05, "igual à
da série conta como não enviada" passa a valer só com *d* = 0.

**Sem mudança:** "Esta tarefa", excluir, a avulsa que vira série e a série
que vira avulsa (`repeticao: null`).

**Exemplos** (viram testes; datas de 2026):

| Série | Pedido "todas" | Regra gravada | Início |
|---|---|---|---|
| diária desde 01/10 | na de 06/10, `anual` | `FREQ=YEARLY` (6 de outubro) | 06/10 |
| diária desde 01/10 | na de 06/10 (ter), mensal ordinal 1 | `BYDAY=1TU` | 06/10 |
| diária desde 01/10 | na de 06/10, mensal no dia do mês | `BYMONTHDAY=6` | 06/10 |
| diária desde 01/10 | na de 06/10, diária a cada 2 | `INTERVAL=2` | 02/10 (a de 06/10 continua) |
| diária desde 01/01 | na de 06/10 (ter), mensal ordinal 1 | `BYDAY=1TU` | 06/01 (as conclusões das primeiras terças ficam) |
| mensal no dia 15 desde 15/10 | arrastar a de 15/11 para 05/12 (*d* = 20) | `BYMONTHDAY=5` | 05/11; a de 05/12 existe (hoje cai em 04/12) |
| mensal na 2ª terça desde 13/10 | a de 10/11 para 12/11 (qui) | `BYDAY=2TH` (hoje grava `3TH`) | 12/11 (a 2ª quinta de outubro, 08/10, fica antes de 15/10) |
| dias úteis desde 05/10 | a de 07/10 para 09/10 com a `repeticao` dos dias úteis enviada | `BYDAY=MO,TU,WE,TH,FR` (hoje vira qua a dom) | 07/10 |
| qualquer uma | na primeira ocorrência | igual a hoje | igual a hoje |

No exemplo do arraste da mensal, a conclusão de 15/11 vai para 05/12 e
fica. A de 15/10 vai para 04/11, que não existe na regra nova, e some. As
conclusões continuam andando *d* dias.

## Tarefas

1. **No motor** (`MotorRepeticao.ts`), uma função pura para o início ancorado,
   com o termo do item 3 acima. Um nome possível é
   `inicioAncorado(repeticao, ancora, limite)`.
   - Ela recebe a regra, a âncora e o limite inferior *S* + *d*.
   - Devolve *S'*, o *A\** e a regra com o que vem da data já fixado.
   - Testes de exemplo: os da tabela, o dia 31 (meses sem 31 ficam de fora),
     29/02 e o "a cada *N*" de cada frequência.
   - Um **teste de referência**, como o da fase 03. A implementação ingênua
     vale só nos testes: *S'* é a menor data *X* entre *S* + *d* e *A\** cuja
     série, começando em *X*, tem a mesma RRULE da que começa em *A\**, tem
     *X* como ocorrência e passa por *A\**. Compare com a real em casos aleatórios com semente
     fixa, nas quatro frequências, com intervalos de 1 a 4. Na falha,
     imprima a semente.
2. **No `GestorTarefa`:** o `editarTodas` passa a usar a âncora (*R'* do
   item 1 e *S'* do item 3). A `repeticaoPedida` trata a regra igual à da
   série como não enviada só com *d* = 0, nos dois escopos. O `serieNova` e
   o `migrarExcecoes` continuam como estão.
3. **Testes de exemplo** no `GestorTarefa.spec.ts`, um por linha da tabela,
   pela regra gravada (`regraGravada`), pelo início e pelas ocorrências
   listadas, com uma conclusão antes e outra depois da ocorrência editada.
4. **Invariante nova** em `GestorTarefa.invariantes.spec.ts`: depois de um
   "todas" com a série continuando repetida, se o término de *R'* não corta
   *A\**, *A\** é uma ocorrência visível da série. É a regra que o defeito
   violava. Confira que ela pega um erro plantado (o `editarTodas` antigo),
   e desfaça.
5. **Testes que já existem** continuam passando. Na primeira ocorrência e
   nas regras em que andar *d* é exato, o resultado é o mesmo. Um teste que
   afirme a âncora no início numa ocorrência que não é a primeira afirma o
   comportamento que o usuário mudou. Troque a expectativa com um comentário
   que cite esta fase, e liste o teste no handoff. Nenhum teste é apagado.
6. **`api/docs/openapi.yaml`:** a descrição do `PATCH /tarefas/:id` diz de
   onde sai a regra em "todas" e o que vale a `repeticao` enviada com a data
   mudada.
7. **Design §3.1**, reescrito com estas regras. Sugestão de texto:
   - **Todas as tarefas:** muda a série. A regra fica ancorada na ocorrência
     que você editou ou arrastou, na data nova dela. O dia do mês, o dia da
     semana da mensal, o dia e o mês da anual e a contagem do "a cada *N*"
     saem dela. A série continua desde o começo, na primeira data dessa
     regra a partir do início (andado *d* dias, se a ocorrência andou *d*).
     As edições individuais são descartadas. As conclusões e exclusões andam
     *d* e ficam onde a data continua existindo na regra.
   - **Mover com "Todas":** a série inteira anda o mesmo número de dias, e
     os dias da semana da regra andam junto. A hora nova vale para todas. A
     ocorrência arrastada fica onde foi solta: na mensal no dia 15, arrastar
     15/11 para 05/12 põe a série no dia 5. Na mensal e na anual, as outras
     não andam exatamente *d* dias, e uma conclusão cuja data andada não
     existe na regra nova some.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada. Os exemplos da tabela
  falham contra o código de hoje pela regra gravada ou pelo início, menos a
  última linha, que é a regressão protegida. Na anual e no "a cada 2", a
  RRULE é a mesma, e o que muda é o início.
- `pnpm -C api check:static` e `pnpm -C api test` passam, incluindo a
  referência e as invariantes. O teste de referência e a invariante nova
  pegam um erro plantado.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app. Se um E2E existente afirmar a âncora
  antiga, não o mude: descreva-o no handoff, para a fase 19.

## Fora de escopo

- O app (fase 19).
- A migração das conclusões, que continua andando *d* dias.
- A ocorrência movida com "Esta tarefa" que ganha regra nova: a âncora é
  `dataOriginal + d`, e não a data mostrada (pendências da fase 13).
- O diário do desfazer, que já captura as linhas que a edição toca.

## Handoff — registre

- A função do motor: assinatura, o que devolve e os casos de borda.
- A regra de "todas" e a de "seguintes" como ficaram, com a tabela de
  exemplos medida.
- Os testes cuja expectativa mudou.
- O que a fase 19 precisa mandar no `PATCH` para a tela e a API
  concordarem, em especial a `repeticao` enviada com *d* ≠ 0.
- O cálculo exato do `deslocar` a partir da ocorrência: a 19 mostra a regra
  própria andada com ele.
