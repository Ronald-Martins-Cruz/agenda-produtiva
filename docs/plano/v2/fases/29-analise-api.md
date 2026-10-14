# Fase 29 — Análise na API

- **Depende de:** 22 (a categoria nas ocorrências; a 21 vem junto)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** a API responde, para um período e o dia de hoje, o planejado,
  o concluído e o cumprimento por categoria e por subcategoria, em pontos e
  em horas, e o concluído fatiado pelo período, para as barras.

## Objetivo

A Análise mostra no que você tem se empenhado mais (escopo §2). A conta é a
da produtividade, separada por categoria, com mais um número: o planejado, que
inclui as futuras pendentes. Como a produtividade, a regra mora na API, é
pura, e é comparada com uma implementação ingênua em dados aleatórios
(design §10). E as categorias somam exatamente o "N de M pontos" do painel.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2/escopo.md` §2 e §5; `docs/plano/v2/decisoes.md` (a fatia, as
  horas em minutos)
- `docs/plano/v1/handoffs/06-produtividade-api.md` (a soma, a referência, o
  custo e a pendência "Regra duplicada na soma")
- `docs/plano/v2/handoffs/20-categorias-api.md`, `21-termino-api.md` e
  `22-categoria-na-tarefa-api.md`
- `docs/design.md` §4 e §8.4
- O código: `api/src/modulos/produtividade/**` e
  `api/src/modulos/tarefa/MontagemOcorrencias.ts` (`percorrerPesos`)

## Você possui

`api/src/modulos/analise/**` (novo), `api/spec/modulos/analise/**` (novo),
`api/src/modulos/produtividade/**` e `api/src/modulos/tarefa/MontagemOcorrencias.ts`
(só para reaproveitar o percurso), `api/src/rotas/registrarRotas.ts`,
`api/src/instanciador/Instanciador.ts`, `api/src/config/constantes.ts`,
`api/docs/openapi.yaml`, e no `docs/design.md` uma subseção nova do §4 e os
§8.4 e §9.

## A regra

Para o período `[de, ate]` e `hoje`, as ocorrências do período são as da
produtividade (design §4.1, 1): sem as excluídas, na data efetiva. A da
véspera que atravessa a meia-noite **não** entra: a tarefa pertence ao dia do
início.

| Número | Pontos | Horas |
|---|---|---|
| **planejado** | soma dos pesos de todas | soma das durações das que têm hora |
| **concluído** | soma dos pesos das concluídas | soma das durações das concluídas com hora |
| **contam** | soma dos pesos das que contam (design §4.1, 2) | o mesmo, em duração |
| **cumprimento** | `floor(100 × concluído ÷ contam)`, ou nulo com contam zero | o mesmo, em duração |

- A duração é a do término (fase 21), em minutos inteiros, inteira no dia do
  início. A tarefa de dia inteiro conta nos pontos e fica fora das horas; a
  resposta diz quantas ficaram fora.
- **Por categoria e por subcategoria**, na árvore atual (escopo §1: mover uma
  subcategoria leva o histórico junto). A categoria soma o que está nela e
  nas subcategorias. O que está direto nela é a linha "geral" do detalhe.
  Arquivadas com tarefas no período aparecem normalmente; categorias sem
  nenhuma ocorrência no período não aparecem.
- **Igualdade com o painel:** a soma do concluído das categorias é o
  `pontosConcluidos` do `GET /produtividade` do mesmo período, e a soma do
  contam é o `pontosTotais`.
- **Fatias** (para as barras): o concluído, em pontos e em minutos, de cada
  categoria em cada fatia do período. A API escolhe a fatia pelo tamanho do
  período: até `FATIA_DIARIA_MAXIMA_DIAS` (14) dias, por dia; até
  `FATIA_SEMANAL_MAXIMA_DIAS` (92), por semana de domingo a sábado; acima,
  por mês. A primeira e a última fatia são cortadas nas bordas do período.
  Com uma categoria pedida, as fatias vêm por subcategoria dela, com a
  "geral".

## Tarefas

1. **A regra pura**, sobre as ocorrências já montadas e a árvore, com `hoje`
   por parâmetro: os números por categoria e subcategoria, e as fatias.
   Reaproveite o percurso da produtividade (`percorrerPesos` ou o que o
   handoff 06 indicar), estendido para levar a categoria e a duração, sem uma
   terceira cópia do "o que conta" (pendência "Regra duplicada na soma"). Se
   precisar mexer nas cópias que já existem, mexa nas duas.
2. **Rotas**, com o autenticador e a validação de período da produtividade
   (`de ≤ ate`, `PERIODO_MAXIMO_DIAS`, 422):
   - `GET /analise?de&ate&hoje`: as categorias, cada uma com o nome, a cor,
     se está arquivada, os quatro números em pontos e em minutos, e as
     subcategorias (com a "geral" quando há algo direto nela); o total; e a
     contagem das de dia inteiro;
   - `GET /analise/fatias?de&ate[&categoria]`: o tipo de fatia, e cada fatia
     com `de`, `ate` e o concluído por categoria (ou por subcategoria da
     pedida), em pontos e em minutos.

   O formato exato é seu; registre-o no handoff, porque as fases 30 e 31 o
   consomem.
3. **Testes de exemplo:**
   - o exemplo do escopo §2: na semana de 04 a 10/10/2026, hoje terça,
     Carreira com 100 pontos, 80 até hoje e 50 concluídos dá planejado 100,
     concluído 50 e cumprimento 62;
   - num período passado, os dois denominadores são iguais;
   - horas: uma de dia inteiro fora, e a contagem; a que atravessa a meia-noite
     conta inteira no dia do início, mesmo com a manhã na semana seguinte;
   - "geral" e subcategorias; mover uma subcategoria muda a análise de um
     período passado; a arquivada aparece;
   - as fatias de uma Semana (7 por dia), de um Mês (as semanas cortadas nas
     bordas) e de um Ano (12 por mês); um Personalizado de 14, de 15 e de 93
     dias; com uma categoria pedida.
4. **Teste de referência:** com semente fixa, cenários aleatórios de
   categorias, subcategorias, avulsas e séries com exceções e términos,
   gravados no banco de testes, comparados pela rota com um cálculo ingênuo dia
   a dia, ao pé da letra do escopo §2 (reuse a referência ingênua da fase 06).
   Na falha, imprima a semente. Ele pega um erro plantado (a futura pendente
   fora do planejado, ou a véspera contada); teste e desfaça.
5. **A igualdade com o painel** como teste em todos os cenários da referência.
6. **Custo:** `GET /analise` de `PERIODO_MAXIMO_DIAS` com 300 séries, como o
   da produtividade (fase 06), dentro do mesmo alvo. Registre os números; não
   afrouxe o limite sem registrar.
7. **Constantes** `FATIA_DIARIA_MAXIMA_DIAS` e `FATIA_SEMANAL_MAXIMA_DIAS`, na
   API e no design §9.
8. **OpenAPI** das duas rotas.
9. **Design:** um §4.4 "Por categoria" com os números, as horas, as fatias e
   a igualdade com o painel (o conteúdo do escopo §2); as rotas no §8.4.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, com a referência e
  a igualdade com o painel.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app.
- Nenhuma leitura de relógio: `hoje` só entra por parâmetro.

## Fora de escopo

Qualquer tela (fases 30 e 31).

## Handoff — registre

- O formato das duas respostas, os erros e a regra da fatia, com exemplos.
- Como o app monta `de`, `ate` e `hoje` para Semana, Mês, Ano e
  Personalizado.
- O custo medido e o que mudou no percurso da produtividade.
