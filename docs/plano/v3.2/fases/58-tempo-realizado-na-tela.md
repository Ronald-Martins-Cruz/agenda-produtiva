# Fase 58 — App: o tempo realizado na tela

- **Depende de:** 55 (a API do tempo) e 56 (o campo de duração; roda ao lado
  da 57)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** os detalhes da concluída com duração mostram "Feito em 5 h de
  5 h", e o clique no tempo o corrige, com desfazer; a página de edição tem o
  mesmo campo. Os pontos concluídos aparecem com uma casa decimal, para baixo,
  em toda a tela. No largo e no compacto.

## Objetivo

Levar à tela o tempo realizado que a fase 55 pôs na API (escopo §2). Concluir
continua igual, com um clique; corrigir o tempo custa mais um, nos detalhes.
Com o concluído proporcional, os pontos deixam de ser inteiros, e a tela
passa a mostrá-los com uma casa.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.2/escopo.md` §2, §5 e §9 (decisões 3 a 6, 20 a 22);
  `docs/plano/v3.2/decisoes.md` (os milésimos, o campo de duração, o aviso
  "Tempo alterado", a massa)
- `docs/plano/v3.2/handoffs/55-api-tempo-realizado.md` e
  `56-duracao-na-tela.md`
- `docs/plano/v2.1/handoffs/34-nao-fiz-tela.md` (o molde: uma ação nos
  detalhes, por ocorrência, com o aviso de desfazer)
- `docs/design.md` §4.3, §5.6, §5.7, §5.9 e §5.11
- O código: `app/src/features/detalhes-tarefa/**`, `app/src/features/editar-tarefa/**`,
  `app/src/features/desfazer-tarefa/**`, `app/src/entities/ocorrencia/**`,
  `app/src/entities/tarefa/**`, `app/src/entities/produtividade/**`,
  `app/src/entities/analise/**`, `app/src/features/analise/**`,
  `app/src/features/produtividade/**`, o campo de duração da 56 e os page
  objects `PopoverDetalhes.ts`, `PaginaEdicao.ts`, `AvisoDesfazer.ts`,
  `Produtividade.ts` e `PaginaAnalise.ts`

## Você possui

- `app/src/features/detalhes-tarefa/**` (a linha "Feito em")
- `app/src/features/editar-tarefa/**` (o campo na concluída)
- `app/src/entities/ocorrencia/**`, `app/src/entities/tarefa/**` (o
  `minutosRealizados` e o serviço do `PUT .../tempo-realizado`)
- `app/src/features/desfazer-tarefa/**` (o aviso "Tempo alterado")
- `app/src/shared/lib/` (um formatador de pontos, novo) e quem mostra pontos
  concluídos: `app/src/entities/produtividade/**`, `app/src/entities/analise/**`,
  `app/src/features/analise/**`, `app/src/features/produtividade/**`
- `app/spec/e2e/tempo-realizado.spec.ts` (novo) e os page objects que precisar
- `docs/design.md` §4.1, §4.3, §5.6, §5.7, §5.9 e §5.11 (a parte da tela)
- `docs/plano/v3.2/handoffs/58-tempo-realizado-na-tela.md`

## A regra

1. **"Feito em"** (§5.6): nos detalhes da concluída com duração (com hora, ou
   de dia inteiro com duração), uma linha "Feito em 5 h de 5 h", com o
   realizado (ou o planejado, sem tempo informado) e o planejado no formato do
   `shared/lib/duracao.ts`. O clique no tempo o troca pelo campo de duração da
   56, com Salvar e Cancelar; Salvar manda `PUT /tarefas/:id/tempo-realizado`
   (com `dataOriginal` na repetida, sem perguntar o escopo) e mostra o aviso
   "Tempo alterado · Desfazer" (§5.9). A pendente, a "Não fiz" e a sem
   duração não têm a linha. No compacto, a mesma linha, na folha.
2. **Na edição** (§5.7), a concluída com duração tem o mesmo campo, "Feito
   em". Mudá-lo conta como mudança; salvar o manda pela rota do tempo, além
   do `PATCH` dos outros campos, se houver.
3. **Atualiza na hora** (§4.3): depois de corrigir e de desfazer, a
   produtividade, o % do dia, a pizza do planejado e a Análise se consultam de
   novo, como depois de concluir.
4. **Os pontos com uma casa** (escopo §2.1): um formatador só, em
   `shared/lib`, que recebe os pontos da API (até três casas) e devolve uma
   casa, arredondada para baixo, sem o ",0", com vírgula: `17.65` → "17,6",
   `4` → "4", `4.999` → "4,9". Faça a conta em inteiros (os milésimos,
   `Math.round(v × 1000)`), para não errar pelo ponto flutuante (`0.3 × 10`).
   Vale em todo concluído em pontos: "17,6 de 23 pontos" (o singular continua
   pelo total), o hover do % do dia, a tabela, as pizzas, a legenda, os
   segmentos e o tooltip da Análise. O percentual continua como a API dá.
5. **Horas acima de 100%:** o cumprimento em Horas da Análise pode passar de
   100% ("120%"): confira que a tela o mostra como vem, e que a barra e o
   detalhe ("11 h 30 de 9 h") não quebram.

## Cenários mínimos de teste (Playwright E2E)

Crie os dados no próprio spec, com `restaurarMassa()` antes de cada cenário
e depois do arquivo, sem mexer na massa compartilhada (`decisoes.md`).

1. Concluir uma tarefa de 5 h e peso 5: "Feito em 5 h de 5 h"; corrigir para
   4 h: o painel passa a "4 de 5 pontos", 80%.
2. Desfazer a correção pelo aviso: volta a 5 de 5.
3. Uma tarefa de 60 min e peso 5 feita em 50: "4,1 de 5 pontos".
4. Corrigir numa ocorrência de repetida: sem diálogo de escopo, só ela muda.
5. A pendente, a "Não fiz" e a de dia inteiro sem duração não têm "Feito em";
   a de dia inteiro com duração tem.
6. Desmarcar a conclusão e concluir de novo: volta ao planejado.
7. A Análise em Horas com uma tarefa feita em mais tempo: o concluído soma o
   realizado, e o cumprimento passa de 100%.
8. A edição com o campo na concluída.
9. No celular (`test.use(CELULAR)`): corrigir pela folha dos detalhes, sem
   rolagem horizontal.

## Não faça

- Não calcule pontos nem horas na tela: só formate o que a API dá.
- Não ponha a linha "Feito em" na grade: o bloco é o plano (escopo §6).
- Não acrescente linhas à massa compartilhada (`api/sql/teste/`).
