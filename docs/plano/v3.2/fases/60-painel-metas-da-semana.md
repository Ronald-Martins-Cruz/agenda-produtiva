# Fase 60 — App: o painel "Metas da semana" e a Produtividade inteira

- **Depende de:** 57 (roda ao lado da 59)
- **Orçamento:** ~130k · **Modelo:** opus
- **Entrega:** na gaveta da Agenda, abaixo da Produtividade, a seção
  recolhível "Metas da semana", com as metas da semana exibida. E recolher a
  Produtividade passa a recolher também o planejado e a pizza. No largo e no
  compacto.

## Objetivo

Deixar as metas à vista enquanto você planeja a semana (escopo §4.2), e
consertar o recolher da Produtividade, que hoje deixa a pizza aberta (§4.3).

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.2/escopo.md` §4.2, §4.3, §5 e §9 (decisões 9, 12, 13, 15, 16,
  26 e 27)
- `docs/plano/v3.2/handoffs/57-api-progresso-metas.md` (o
  `GET /metas/semana`)
- `docs/plano/v2/handoffs/23-gaveta.md` (a gaveta e o painel Produtividade);
  `docs/plano/v2.1/handoffs/36-carga-tela.md` (o que se consulta de novo
  depois de cada mudança)
- `docs/design.md` §4.3, §5.2 e §5.11 (a pizza da gaveta)
- O código: `app/src/routes/agenda/**` (sobretudo `RotaAgenda.tsx` e
  `_ProvedorProdutividadeDaRota.tsx`), `app/src/features/produtividade/**`,
  `app/src/features/analise/ui/PlanejadoNaGaveta.tsx`,
  `app/src/features/casca/ui/NaGaveta.tsx`, `app/src/entities/produtividade/**`,
  a `entities/meta` da 59 se já estiver na `main` (senão, crie o que precisar
  e avise no handoff), e os page objects `Gaveta.ts` e `Produtividade.ts`

## Você possui

- `app/src/features/produtividade/**` e `app/src/routes/agenda/RotaAgenda.tsx`
  (o recolher inteiro)
- `app/src/features/metas-da-semana/**` (nova; o nome final é seu)
- `app/src/entities/meta/**` (só o que o painel precisar: o tipo e a consulta
  de `GET /metas/semana`; a 59 é dona do resto e pode vir antes ou depois)
- `app/spec/e2e/metas-da-semana.spec.ts` (novo), os specs da gaveta e da pizza
  que o recolher muda (`produtividade.spec.ts`, `pizza-da-gaveta.spec.ts`,
  `gaveta.spec.ts`) e os page objects `Gaveta.ts` e `Produtividade.ts`
- `docs/design.md` §4.3 e §5.2
- `docs/plano/v3.2/handoffs/60-painel-metas-da-semana.md`

## A regra

1. **Recolher a Produtividade inteira:** o "Planejado" e a pizza
   (`PlanejadoNaGaveta`) passam para dentro do conteúdo recolhível do painel
   Produtividade. Recolher esconde o percentual, a barra, os pontos, o
   "Planejado", a pizza e a legenda; mostrar devolve tudo. O resto do
   comportamento do painel não muda.
2. **"Metas da semana"**, abaixo da Produtividade, só na gaveta da Agenda: uma
   seção recolhível própria, com o mesmo cabeçalho e a mesma seta, começando
   aberta, que recolhe sozinha.
3. **A semana:** a da visão exibida (no Dia, a semana do dia), pelo
   `GET /metas/semana?data&hoje`. Cada meta numa linha: o alvo, com o
   quadradinho da cor (ou "Todas as tarefas"), a barrinha e o número, como a
   API dá: as semanais com o número daquela semana e o valor que valia nela
   ("2 de 3 vezes"); as fixas com o número do período inteiro e o fim ("76% de
   80% · até 31/12"). O veredito como na tela Metas (✓ na atingida, ✗ na não
   atingida, "Sem tarefas" na neutra).
4. **Sem metas na semana:** "Nenhuma meta nesta semana.".
5. **Atualiza na hora,** como a Produtividade (§4.3): depois de criar,
   concluir, corrigir o tempo, editar, mover, excluir e desfazer, e na virada
   do dia; trocar de semana consulta a semana nova.
6. **Se a carga falha:** "Não foi possível carregar as metas.", na seção, sem
   os números de outra semana.
7. **No compacto,** a seção fica na folha da gaveta, abaixo da Produtividade,
   como no largo.

## Cenários mínimos de teste (Playwright E2E)

Crie as metas no próprio spec, pela API (`POST /metas`), num usuário da
massa, com `restaurarMassa()` antes de cada cenário e depois do arquivo. Não
dependa da massa da 59, que roda ao mesmo tempo.

1. Recolher a Produtividade esconde o percentual e a pizza; mostrar devolve
   os dois.
2. Uma semanal de vezes: a linha com "N de 3 vezes"; concluir uma tarefa da
   subcategoria aumenta o número na hora; desfazer o devolve.
3. Uma fixa que cruza a semana: o número do período inteiro e o "até".
4. Ir para a semana anterior à criação: a semanal some; voltar: ela volta.
5. Mudar o valor da semanal (pela API) e voltar a uma semana antiga: o valor
   antigo.
6. Sem metas: "Nenhuma meta nesta semana."; recolher a seção.
7. Celular: a seção na folha da gaveta, sem rolagem horizontal.

## Não faça

- Não calcule progresso nem veredito: tudo vem da API.
- Não ponha a seção fora da gaveta da Agenda, nem o histórico nela.
- Não mexa na tela Metas (é da 59).
