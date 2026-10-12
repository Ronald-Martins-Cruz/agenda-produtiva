# Fase 06 — Produtividade na API

- **Depende de:** 04 (independe da 05 e roda ao lado dela)
- **Orçamento:** ~110k · **Modelo:** opus
- **Entrega:** a API responde a produtividade de qualquer período, e a de
  cada dia, pela regra do design §4

## Objetivo

O número que diferencia este projeto do Google. A conta é simples. O risco
está no que entra nela: a ocorrência movida, a excluída, a futura concluída,
o dia de hoje. Por isso a regra é uma função **pura** sobre as ocorrências,
que já vêm prontas da mesma consulta do `GET /ocorrencias`, sem uma segunda
expansão. Ela é comparada com uma implementação ingênua em dados aleatórios.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `api/.agents/skills/atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v1/handoffs/02-tarefas-avulsas.md` (massa do §4.1)
- `docs/plano/v1/handoffs/04-repetidas-basico.md` (consulta de ocorrências)
- `docs/design.md` seção **4**

## Você possui

`api/src/modulos/produtividade/**`, `api/spec/modulos/produtividade/**`,
`api/src/rotas/registrarRotas.ts` (rotas de produtividade),
`api/src/instanciador/Instanciador.ts`, `api/docs/openapi.yaml`

## Tarefas

1. **`calcular(ocorrencias, de, ate, hoje)`**, pura →
   `{ pontosConcluidos, pontosTotais, percentual }`. Contam as ocorrências de
   data ≤ hoje e as futuras concluídas. O `percentual` é
   `floor(100 × concluidos ÷ totais)`, ou `null` com total zero.
2. **`porDia(ocorrencias, de, ate, hoje)`**, pura → uma entrada por dia
   **até hoje** que tenha `pontosTotais > 0`, no mesmo formato, mais `data`.
3. **`GestorProdutividade`:** busca as ocorrências do usuário pelo mesmo
   caminho do `GET /ocorrencias` (reuse, não duplique) e chama as puras.
4. **Rotas** com o autenticador: `GET /produtividade?de&ate&hoje` e
   `GET /produtividade/dias?de&ate&hoje`. Os três parâmetros são
   obrigatórios e validados pelo `DataCivil`, com `de ≤ ate` e no máximo
   `PERIODO_MAXIMO_DIAS`. `hoje` pode estar fora do período.
   *(Emenda depois da fase 02.)* Reuse o schema de período do
   `GET /ocorrencias` (`ValidadorTarefa.ts`, handoff 02): o limite é
   `diasEntre(de, ate) ≤ PERIODO_MAXIMO_DIAS`. Entrada inválida responde
   **422**, como nas tarefas (`parsearEntrada(schema, brutos, 422)`), com o
   envelope `{ codigo, errors }`.
5. **Testes de exemplo:**
   - o exemplo do design §4.1, pela massa, dá 18 / 23 / 78;
   - período sem tarefas → `null`;
   - período todo futuro e pendente → `null`;
   - período futuro com uma concluída → 100;
   - atrasada concluída depois conta;
   - ocorrência excluída não conta;
   - ocorrência movida conta no dia novo, não no original;
   - 99,6% → 99;
   - o mês de outubro não conta 30/09 nem 01/11;
   - `porDia` não devolve dias futuros, nem dias sem nada que conte.
6. **Teste de referência:** com semente fixa, gere usuários com avulsas e
   séries com exceções aleatórias (conclusões, exclusões, movidas), grave-os
   no banco de testes e compare a rota com um cálculo ingênuo. O cálculo
   ingênuo expande dia a dia com a implementação de referência da fase 03,
   aplica as exceções e soma os pesos ao pé da letra do §4.1. Faça uns 50
   cenários. Na falha, imprima a semente e o cenário.
7. **Custo:** `GET /produtividade` de `PERIODO_MAXIMO_DIAS` com a massa e
   com 300 séries (a mistura da tarefa 11 da fase 03) responde em menos de
   300 ms, medidos no handler, com o banco. *(Emenda depois da fase 01.)* A
   soma é agregada: as ocorrências podem existir em memória, mas a lista não
   é serializada (o JSON de 3660 dias com 300 séries tem 16 MB). A expansão
   sozinha levou de 28 a 79 ms na fase 01, e os tempos variaram 3 vezes
   entre máquinas. Se o banco, e não a expansão, estourar o alvo, registre
   os números no handoff; não afrouxe o limite sem registrar.
8. **OpenAPI.**

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam.
- O teste de referência pega um erro plantado (por exemplo, a futura
  concluída fora da conta, ou o arredondamento normal). Teste isso e desfaça.
- Nenhuma leitura de relógio na regra: `hoje` só entra por parâmetro.

## Fora de escopo

Qualquer tela.

## Handoff — registre

O formato das duas respostas, os erros, os números do exemplo §4.1 na massa,
o custo medido e como o app deve montar `de`, `ate` e `hoje` para cada visão.
