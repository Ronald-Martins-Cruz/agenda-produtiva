# Fase 57 — API: o progresso das metas

- **Depende de:** 54 (as metas) e 55 (o tempo realizado; roda ao lado da 58)
- **Orçamento:** ~180k · **Modelo:** opus
- **Entrega:** a API calcula o progresso e o veredito de cada meta, nas três
  medidas, com a neutra da produtividade; o histórico das semanais; e as metas
  de uma semana, para o painel da gaveta. `GET /metas?hoje` e
  `GET /metas/semana?data&hoje`.

## Objetivo

Dizer, para cada meta, onde você está e se ela foi atingida (escopo §3.1 e
§3.2), com o histórico das semanais (§3.3) e o recorte que o painel "Metas da
semana" mostra (§4.2). Toda a regra fica aqui, testada com Vitest; a tela
(fases 59 e 60) só mostra.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.2/escopo.md` §2.1, §3, §4.1, §4.2 e §9 (decisões 7 a 15, 23 e
  24); `docs/plano/v3.2/decisoes.md` (o resultado que não se guarda, os
  milésimos, as horas sem teto)
- `docs/plano/v3.2/handoffs/54-api-metas-cadastro.md` e
  `55-api-tempo-realizado.md`
- `docs/plano/v2/handoffs/29-analise-api.md` (a `SomaDaAnalise`, a categoria
  que soma as subcategorias, a "geral")
- `docs/design.md` §4.1, §4.2, §4.4, §8.1 e §10
- O código: `api/src/modulos/meta/**`, `api/src/modulos/analise/**`,
  `api/src/modulos/produtividade/**`, `api/src/modulos/tarefa/MontagemOcorrencias.ts`
  e `RepositorioTarefa.ts`, `api/src/modulos/data-civil/DataCivil.ts`,
  `api/docs/openapi.yaml`

## Você possui

- `api/src/modulos/meta/**` (o progresso, o veredito, o histórico, as metas
  da semana; um arquivo puro para a regra, como `Analise.ts`)
- `api/src/modulos/analise/**` (só para expor ou reaproveitar a soma, sem
  mudar o que ela responde)
- `api/spec/modulos/meta/**`
- `api/src/rotas/registrarRotas.ts`, `api/src/instanciador/Instanciador.ts`
- `api/docs/openapi.yaml` (sobe a versão: `0.18.0`, ou a seguinte à da `main`)
- `docs/design.md` §4 (a regra das metas, numa subseção nova, §4.5) e §8.4
- `docs/plano/v3.2/handoffs/57-api-progresso-metas.md`

## A regra

1. **As ocorrências** de uma meta são as da Análise (design §4.4): sem as
   excluídas, na data efetiva, a que atravessa a meia-noite inteira no dia do
   início, só as do período exato. O alvo filtra: todas as tarefas; a
   categoria, com as subcategorias dela; ou só a subcategoria. A árvore é a
   atual (mover uma subcategoria leva o histórico, como na Análise).
2. **As medidas**, para um período `[de, ate]` e o `hoje`:
   - **produtividade:** o cumprimento em pontos do alvo (§4.1 e §4.4, com os
     milésimos da 55): percentual inteiro, para baixo, ou nulo quando nada
     conta;
   - **vezes:** quantas ocorrências do alvo estão concluídas (também a
     adiantada e a feita em menos tempo); a "Não fiz" não conta;
   - **horas:** a soma dos minutos concluídos do alvo, sem teto (a da 55).
   Reaproveite as somas da Análise: nada aqui decide de novo o que conta.
3. **O veredito** de um período, contra o valor que vale nele:
   - **acabou** (`ate < hoje`): `atingida` se o número chega ao valor;
     senão, `nao_atingida`. Na produtividade sem nada que conte, `neutra`;
   - **em andamento**: vezes e horas que já chegaram ao valor são `atingida`
     (só sobem); o resto é `em_andamento`. Na produtividade, sempre
     `em_andamento` (ou `neutra`, sem nada que conte) até o período acabar;
   - **futuro** (`de > hoje`): `futura`.
4. **`GET /metas?hoje`** (cresce o da 54): cada meta com a definição, as
   vigências, a situação (`em_andamento`, `futura` ou `encerrada`: a semanal
   com `ate`, ou a fixa com `ate < hoje`) e o **período atual** (`de`, `ate`,
   o valor que vale nele, o número e o veredito): na semanal em andamento, a
   semana de `hoje`; na fixa, o período dela; na encerrada, o último. A
   semanal traz também o **histórico**: uma entrada por semana, do domingo de
   `de` até a semana anterior à de `hoje` (ou até `ate`, na encerrada), da
   mais recente para a mais antiga, cada uma com o valor que valia nela (pela
   vigência), o número e o veredito.
5. **`GET /metas/semana?data&hoje`**, para o painel da gaveta: a semana de
   domingo a sábado que contém `data`. Entram:
   - as **semanais** que valiam nela (`de <= sábado` e `ate` nulo ou `>=
     domingo`), com o número e o veredito **daquela semana** e o valor que
     valia nela;
   - as **fixas** que cruzam a semana, com o número e o veredito do **período
     inteiro delas**, contados até `hoje` (o mesmo do `GET /metas`).
   Em ordem estável (proposta: as semanais primeiro, depois as fixas, cada
   grupo pela ordem de criação).
6. **Desempenho:** o histórico monta as ocorrências uma vez, do começo da
   meta ao fim do período consultado, e as reparte por semana; as metas de um
   mesmo usuário podem dividir a montagem. O limite de período é o de sempre,
   `PERIODO_MAXIMO_DIAS`.
7. **Teste de referência** (design §10): uma implementação ingênua, só nos
   testes, que soma dia a dia cada medida para um alvo, comparada com a real
   em dados sorteados com semente fixa.

## Cenários mínimos de teste (Vitest)

1. "Atividade física · 3 vezes · semanal": numa semana com seg Corrida e
   Alongamento concluídas, qua Corrida concluída em 20 de 40 min e sex
   Musculação "Não fiz", 3 vezes, `atingida` (escopo §3.1).
2. Produtividade em andamento acima do valor: `em_andamento`; a mesma semana
   depois de acabar: `atingida` ou `nao_atingida`.
3. Produtividade sem nada que conte: `neutra`, em andamento e depois.
4. Horas com uma tarefa feita em mais tempo que o planejado: soma o realizado.
5. Alvo categoria soma as subcategorias; alvo subcategoria, só ela; todas as
   tarefas, tudo.
6. Histórico com o valor mudado na terceira semana: as duas primeiras
   julgadas pelo valor antigo.
7. Concluir depois uma atrasada de uma semana passada muda o veredito dela.
8. `GET /metas/semana` numa semana anterior à criação (a semanal não entra),
   numa semana dentro de uma fixa (o número do período inteiro) e numa semana
   futura.
9. A fixa que ainda não começou: `futura`.

## Não faça

- Não guarde resultado no banco: tudo se calcula das tarefas.
- Não mude o que a Análise e a produtividade respondem.
- Não mexa no app (é da 59 e da 60).
