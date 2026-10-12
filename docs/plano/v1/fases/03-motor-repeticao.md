# Fase 03 — Motor de repetição

- **Depende de:** 01 (seção D do handoff; independe da 02 e roda ao lado
  dela)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** dada uma regra e uma data de início, a API sabe todas as
  datas de ocorrência num intervalo, sem banco

## Objetivo

O motor de datas. As fases 04, 05 e 06 perguntam a ele quando uma série
acontece. É a parte com mais armadilhas de borda deste sistema: dia 31, 29/02,
"última terça", intervalo de semanas com vários dias, término por contagem
começando antes do intervalo consultado. Por isso recebe o teste mais forte do
plano: uma implementação ingênua de referência, comparada com a real em
regras aleatórias.

Tudo aqui é **puro**: sem banco, sem relógio, sem HTTP.

## Leia

- `CLAUDE.md`
- `docs/plano/v1/handoffs/00-fundacao.md` (API do `DataCivil`)
- `docs/plano/v1/handoffs/01-riscos.md` seção **D** (custo e período máximo)
- `docs/design.md` seções **3** e **8.3**

## Você possui

`api/src/modulos/repeticao/**`, `api/spec/modulos/repeticao/**` ·
**acrescenta:** `api/src/modulos/data-civil/**` e
`api/spec/modulos/data-civil/**`, só para a aritmética de dia inteiro da
tarefa 4, sem mudar o comportamento do que já existe *(Emenda depois da fase
01.)*

## Tarefas

1. **Tipo `Repeticao`** (estruturado, design §8.3) e o schema zod dele:
   - intervalo de 1 a `INTERVALO_REPETICAO_MAXIMO`;
   - `diasSemana` não vazio e sem repetição na semanal, e ausente nas outras;
   - `mensal` presente só na mensal, com ordinal de 1 a 4 ou −1;
   - `apos` de 1 a `OCORRENCIAS_MAXIMAS`;
   - `em` com data válida.
2. **RRULE, nos dois sentidos.** `paraRrule(repeticao)` e
   `deRrule(texto)`, com ida e volta sem perda. Use o subconjunto `FREQ`,
   `INTERVAL`, `BYDAY` (sem ordinal na semanal; `1TU` … `4TU` e `-1TU` na
   mensal), `BYMONTHDAY` (mensal), `COUNT`, `UNTIL` (data) e `WKST=SU`
   explícito. Os dias úteis são `FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR`. Na anual,
   o dia e o mês vêm do início. Texto fora do subconjunto lança erro.
3. **`normalizarInicio(repeticao, data)`** → a primeira data ≥ `data` que
   casa com a regra (design §3).
4. **`expandir(repeticao, inicio, de, ate)`** → as datas em ordem, dentro de
   `[de, ate]`.
   - O `COUNT` conta a partir do início, não a partir de `de`.
   - `UNTIL` é inclusivo.
   - A mensal no dia 31 pula os meses curtos. A anual em 29/02 só cai em ano
     bissexto. O ordinal −1 é a última ocorrência do dia da semana no mês.
   - A semanal com intervalo conta as semanas a partir da semana (domingo a
     sábado) do início.
   - **O laço roda sobre o número do dia (inteiro), não sobre strings.**
     *(Emenda depois da fase 01.)* Com uma conversão de string por dia, a
     expansão de 300 séries em `PERIODO_MAXIMO_DIAS` levou de 1,5 a 5,3 s;
     sobre inteiros, de 28 a 79 ms (handoff 01, seção D, variantes V1 e V2
     de `spikes/expansao/medir.mts`). O `DataCivil` ganha funções públicas
     para ir de data a dia absoluto e voltar, e para tirar de um dia
     absoluto, sem revalidar string, as partes de que a regra precisa: dia
     da semana, dia do mês, mês, ano, ordinal do dia da semana no mês e se é
     o último. Pode ser uma tabela por dia calculada uma vez, como a do V2.
     As strings `AAAA-MM-DD` ficam só nas bordas (entrada e saída de
     `expandir`), e `Date` só dentro do `DataCivil`.
   - Pular direto para o início do intervalo quando o término não é "após
     N" é permitido, não obrigatório: o V2 anda desde o início de cada série
     e cabe no alvo.
5. **`ocorrenciaExiste(repeticao, inicio, data)`**.
6. **`truncarAntes(repeticao, inicio, data)`** → a regra que termina na
   véspera de `data` (para "esta e as seguintes" e para excluir as
   seguintes). Uma regra com `COUNT` vira `em`, com a última data válida
   antes de `data`. Devolve "nenhuma ocorrência sobra" quando `data` é o
   início.
7. **`restanteApos(repeticao, inicio, data)`** → a regra da série nova que
   começa em `data`. O `COUNT` vira as ocorrências que ainda faltavam, e o
   `em` se mantém.
8. **`deslocar(repeticao, inicio, dias)`** → a regra e o início andando
   `dias` (mover com "todas", design §3.1). Os `diasSemana` andam `dias` mod
   7. A mensal no dia do mês passa ao dia do novo início. A mensal ordinal
   recalcula o ordinal e o dia da semana do novo início. A anual segue o
   início. O `em` anda `dias`.
9. **Testes de exemplo:** cada atalho do design §3 a partir de 06/10/2026;
   mensal no dia 31 de janeiro a dezembro; anual em 29/02/2024 até 2032;
   "última sexta" em meses de 4 e de 5 sextas; a cada 2 semanas às segundas e
   quartas, começando numa quarta; `COUNT=5` consultado a partir da 3ª
   ocorrência; `UNTIL` igual a uma ocorrência; início que não casa (é
   normalizado); `truncarAntes` com `COUNT`; `deslocar` de semanal (seg, qua)
   por +2 e por −1; a ida e a volta pelo RRULE de cada exemplo.
10. **Teste de referência:** uma implementação ingênua, só no spec, que
    percorre dia a dia e decide se cada data casa, contando a partir do
    início. Gere ~300 regras aleatórias com semente fixa (PRNG próprio, sem
    dependência) e compare `expandir` com a ingênua em intervalos aleatórios.
    Quando falhar, a mensagem imprime a regra, o início e o intervalo.
11. **Custo:** ~300 regras misturadas (100 diárias, 100 semanais e 100
    mensais, com início até 365 dias antes do intervalo e términos
    variados, como em `spikes/expansao/medir.mts`, ou as regras aleatórias
    da tarefa 10) expandidas em `PERIODO_MAXIMO_DIAS` levam, somadas, menos
    de 300 ms. O teste tem de reprovar o laço sobre strings (V1, 1,5 s ou
    mais). Uma regra só não serve: a versão lenta passa com folga.
    *(Emenda depois da fase 01.)*

## Critério de aceite

- `pnpm -C api check:static` e `pnpm -C api test` passam, incluindo o teste
  de referência.
- O teste de referência pega um erro plantado (`UNTIL` exclusivo, ou o
  `COUNT` contado a partir de `de`). Teste isso e desfaça.
- Nenhum `Date` local e nenhuma leitura de relógio: só o `DataCivil`
  (`Date` só dentro dele).

## Fora de escopo

Banco, rotas, escopos aplicados a tarefas (fases 04 e 05).

## Handoff — registre

As assinaturas públicas, o subconjunto exato de RRULE aceito, o
comportamento de `truncarAntes` e de `restanteApos` com `COUNT`, a regra do
`deslocar` para cada frequência e o custo medido.
