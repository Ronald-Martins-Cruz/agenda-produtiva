# Fase 35 — Carga planejada na API

- **Depende de:** — (a v2 está na `main`; roda ao lado da 33 e da 37)
- **Orçamento:** ~110k · **Modelo:** opus
- **Entrega:** `GET /analise/dias?de&ate` responde, para cada dia do
  intervalo com alguma tarefa, o planejado em pontos e em minutos e quantas
  tarefas de dia inteiro ficaram fora das horas.

## Objetivo

Na hora de montar a semana, o cabeçalho de hoje e dos dias futuros vai dizer
quanto já está planejado neles (escopo §2; a tela é a fase 36). O número é o
planejado da Análise (design §4.4), dia a dia, e por isso mora na API (design
§8.1).

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2.1/escopo.md` §2; `docs/plano/v2.1/decisoes.md` (a rota, a
  carga soma também as concluídas e as "Não fiz", o formato)
- `docs/plano/v2/handoffs/29-analise-api.md` (o percurso, a referência, o
  custo e a igualdade com o painel)
- `docs/design.md` §4.4 e §8.4
- O código: `api/src/modulos/analise/**`

## Você possui

`api/src/modulos/analise/**` (menos o que conta em `Analise.ts`, que é da
fase 33), `api/spec/modulos/analise/**`, `api/src/rotas/registrarRotas.ts`,
`api/src/instanciador/Instanciador.ts`, `api/docs/openapi.yaml`. No
`docs/design.md`, os §4.4 e §8.4.

## A regra

Para o intervalo `[de, ate]`, as ocorrências de cada dia são as do planejado
da Análise: todas as do dia, sem as excluídas, na data efetiva, inclusive as
concluídas e as "Não fiz".

| Número | Regra |
|---|---|
| pontos | soma dos pesos das ocorrências do dia |
| minutos | soma das durações das que têm hora, inteiras no dia do início |
| dia inteiro | quantas ocorrências do dia não têm hora |

- A tarefa que atravessa a meia-noite conta inteira no dia do início. A da
  véspera de `de` não entra.
- Só vêm os dias com alguma ocorrência, em ordem de data.
- A rota não recebe `hoje`: o planejado não depende dele.
- A validação de período é a da Análise (`de ≤ ate`, `PERIODO_MAXIMO_DIAS`,
  422).
- **Igualdade com a Análise:** no mesmo intervalo, a soma dos pontos dos dias
  é o planejado em pontos do total de `GET /analise`. O mesmo vale para os
  minutos e para a contagem de dia inteiro.

## Tarefas

1. **A regra pura**, sobre as ocorrências já montadas, pelo percurso da
   Análise. Não crie outra cópia do que entra no período.
2. **A rota** `GET /analise/dias?de&ate`, com o autenticador e a validação
   da Análise. O formato exato é seu; registre-o no handoff, porque a fase 36
   o consome.
3. **Testes de exemplo:**
   - uma semana com tarefas com hora, de dia inteiro e as duas num mesmo dia;
   - a que atravessa a meia-noite conta no dia do início, também no último
     dia do intervalo, e a da véspera fica fora;
   - a excluída fica fora; a movida conta na data nova; a concluída conta;
   - um dia sem nada não vem.
4. **A igualdade com a Análise** como teste nos cenários aleatórios da
   referência da Análise.
5. **Custo:** sem teste de custo próprio, porque o percurso é o da Análise,
   já medido. Se medir, não copie o teste de custo uma terceira vez
   (pendência "Teste de custo da Análise copiado"): extraia o que for comum.
6. **OpenAPI** da rota.
7. **Design:** no §4.4, a carga por dia, com a regra e a igualdade; no §8.4,
   a rota.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, com a igualdade.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app.
- Nenhuma leitura de relógio.

## Fora de escopo

- A tela (fase 36).
- O "Não fiz" (fase 33). A carga não depende dele: o planejado soma todas as
  ocorrências, de qualquer estado.

## Handoff — registre

- O formato da resposta e os erros, com um exemplo de uma semana.
- Como o app monta `de` e `ate` para o Dia e para a Semana.
