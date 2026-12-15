# Peso decimal e sem limite superior

> **Feita (ajuste pós-v3.2, 14/12/2026)**, fora do plano de fases, conforme
> descrito em [design.md](../../design.md#2-a-tarefa) (§2 e §9) e no contrato
> [openapi.yaml](../../../api/docs/openapi.yaml).

Antes, o peso da tarefa (e do item do backlog) era um inteiro de 1 a 10
(`smallint`), escolhido num seletor fechado. Isso impedia tanto pesos menores
que 1 ou fracionários (`0,5`, `2,5`) quanto escalas maiores (`100`, `1000`).

## O que mudou

- **Banco de dados:** migração `015-peso-decimal.sql` altera `peso` em
  `tarefa`, `ocorrencia` e `item_backlog` de `smallint` (1..10) para
  `double precision` positivo e finito (`> 0` e `< Infinity`), sem teto.
- **API:** validadores de tarefa e backlog passam a aceitar qualquer número
  positivo com até 3 casas decimais (`PESO_CASAS_DECIMAIS = 3`, padrão `5`),
  sem `PESO_MAXIMO`. Produtividade, carga do dia e soma de pesos do backlog
  somam em milésimos inteiros para evitar erro de ponto flutuante.
- **App:** campo compartilhado `CampoPeso` (`inputMode="decimal"`, aceitando
  vírgula ou ponto, validação inline) na criação, edição e detalhes do backlog;
  exibição em pt-BR (com vírgula e sem zeros à direita) nos detalhes, na carga
  do dia, na produtividade e no backlog.
