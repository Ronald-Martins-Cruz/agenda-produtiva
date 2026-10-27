# Fase 38 — Sai a visão Mês

- **Depende de:** — (a v2.1 e os ajustes estão na `main`; roda ao lado da 39
  e da 40)
- **Orçamento:** ~180k · **Modelo:** opus
- **Migração:** `010`
- **Entrega:** a Agenda tem Dia e Semana. `/mes/...` leva à semana da data;
  as Preferências oferecem Dia ou Semana, e a API recusa `mes`. A grade
  mensal, o page object e os cenários que só existiam pelo Mês saem; os que
  passavam pelo Mês afirmam o mesmo pelo Dia ou pela Semana.

## Objetivo

A v3 leva a Agenda ao celular, e a grade de cinco semanas por sete dias não
serve lá; no PC, a Semana com a carga dos dias e a Análise do Mês cobrem o
que o Mês dava (escopo §8). Esta fase tira a visão Mês inteira, API e app,
antes de o compacto chegar à grade (fase 41), para a 41 não ter que tornar
compacta uma visão que vai sair. A Análise **não muda**: o período Mês dela
fica.

É uma fase grande em quantidade, não em dificuldade: muita remoção e muito
E2E que muda de caminho. Se o contexto apertar, pare com os cinco comandos
passando, escreva o handoff parcial e marque a fase como parcial.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3/escopo.md` §8, §11 ("O que quebra de propósito") e §12;
  `docs/plano/v3/decisoes.md` (a migração `010`, o período do mês, a rota
  `/mes`, a versão do `openapi.yaml`)
- `docs/plano/v1/handoffs/10-visao-mes.md` (o que a grade mensal tem),
  `14-arrastar.md` (o alvo do Mês no arraste);
  `docs/plano/v2/handoffs/23-gaveta.md` (as rotas e os links da gaveta);
  `docs/plano/v2.1/handoffs/37-preferencias.md` (a API, a migração `009`
  e o diálogo)
- `docs/design.md` §4.2, §4.3, §5.2, §5.4, §5.5, §5.8, §5.12, §8.3, §8.4 e §9
- O código: `app/src/entities/visao/**`, `app/src/app/router.tsx`,
  `app/src/routes/agenda/**`, `app/src/routes/casca/_destinosDaGaveta.ts`,
  `app/src/features/grade-mensal/**` (para apagar),
  `api/src/modulos/preferencia/**`, `api/sql/migracoes/009-preferencia.sql`,
  e tudo o que `grep -rn '"mes"' app/src api/src` achar fora da Análise

## Você possui

Na API: `api/sql/migracoes/010-sem-visao-mes.sql` (nova),
`api/src/modulos/preferencia/**`, `api/spec/modulos/preferencia/**`,
`api/docs/openapi.yaml`. No app: `app/src/entities/visao/**`,
`app/src/app/router.tsx`, `app/src/routes/agenda/**`,
`app/src/routes/casca/**`, `app/src/features/grade-mensal/**` (apagar),
`app/src/features/casca/ui/AreaDaAgenda.tsx`, `_CabecalhoColunas.tsx` (só o
ramo do Mês) e `_textosDaVisao.ts`, `app/src/features/mover-tarefa/**` (só o
alvo `"mes"`), `app/src/features/editar-tarefa/model/saida.ts`,
`app/src/features/analise/ui/PlanejadoNaGaveta.tsx` (só o rótulo do Mês),
`app/src/features/preferencias/**`, `app/src/shared/config/constantes.ts`
(`SEMANAS_MINIMAS_MES`), `app/spec/e2e/**`, `api/sql/teste/**` (só o que
servia só ao Mês). Nos documentos: `docs/design.md` §1, §4.2, §4.3, §5.2,
§5.3 (só as frases que citam o Mês), §5.4, §5.5, §5.6, §5.8, §5.12, §8.3,
§8.4, §9, §10 e a nota na decisão 5 da v1 no §11; `CLAUDE.md` ("O que é
esse projeto", a frase das visões); `README.md` (o que fala do Mês).

A fase 39 roda ao mesmo tempo e mexe em `features/casca/**` (a moldura, o
cabeçalho, a gaveta) e no `design.md` §5.2. Aqui, toque na casca só o que o
Mês deixa (o ramo em `AreaDaAgenda` e em `_CabecalhoColunas`, os textos), e
no §5.2 só as frases do Mês, para o rebase ser pequeno.

## A regra

- **`Visao` é `"dia" | "semana"`**, na API (`Preferencias.ts`) e no app
  (`entities/visao`). `PATCH /preferencias` com `mes` é 422, como qualquer
  valor fora da lista. `VISAO_INICIAL_PADRAO` continua `semana`.
- **`/mes/:ano?/:mes?/:dia?`** leva a `/semana/...` da mesma data
  (`replace`); sem data, ou com data que não vale, à raiz.
- **O link "Análise" da gaveta** abre a semana do dia ou da semana exibida
  (`analiseDaAgenda` só tem um caso).
- **A Análise não muda:** Semana, Mês, Ano e Personalizado, as fatias por
  mês, os títulos. A aritmética do mês que ela usa continua em
  `entities/visao/model/periodo.ts`, com nome próprio (`periodoDoMes`,
  `deslocarMeses`), ao lado de `periodoDoAno`.
- **A grade mensal sai inteira**: a feature, o "+N mais" do Mês, o arraste
  no Mês (o alvo `"mes"` de `mover-tarefa`), o % nas células, o ponto da cor,
  `SEMANAS_MINIMAS_MES`. `SEMANAS_SELETOR_DATA` fica (é o seletor de data da
  Análise).

## Tarefas

1. **Migração `010-sem-visao-mes.sql`:** primeiro o `update` de `mes` para
   `semana` em `preferencia`, depois a restrição
   `preferencia_visao_inicial_valida` refeita com `('dia', 'semana')`. Sem
   guarda: roda no banco de uso real, que pode ter a linha com `mes`. Um
   teste em `MigracaoPreferencia.spec.ts` prova que inserir `mes` é recusado
   pela restrição. A conversão, que a suíte não consegue observar (a `010`
   já está aplicada quando ela roda), você confere à mão no banco de teste:
   com a `009` aplicada, grave uma linha `mes`, aplique a `010`, leia
   `semana`; registre no handoff o que fez e o que viu.
2. **A API:** `VISOES` sem `mes`; o validador recusa `mes` (422, a mensagem
   dos valores fora da lista); `GET` e `PATCH` como estão. Testes: o 422 do
   `mes` no controlador; os que gravavam `mes` passam a gravar `dia`. OpenAPI:
   o `enum` e a versão, que sobe para `0.12.0`.
3. **`entities/visao`:** `VISOES` sem `mes`; `periodoDaVisao` e `deslocar`
   sem o ramo; `periodoDoMes` e `deslocarMeses` para a Análise
   (`periodoDaAnalise.ts`, `tituloDaAnalise.ts`); `tituloDoPeriodo` sem o
   ramo; `analiseDaAgenda` com um caso só.
4. **O roteador:** a rota `/mes/:ano?/:mes?/:dia?` vira um redirecionamento
   para a semana (ou a raiz); as rotas das visões continuam vindo de
   `VISOES`.
5. **A grade mensal sai:** apague `features/grade-mensal/**`;
   `_GradeDaVisao.tsx` só com a grade de horários; `RotaAgenda.tsx` sem
   `periodoDaGrade` (o período carregado é sempre o da visão, e a carga é
   sempre pedida); `AreaDaAgenda.tsx` e `_CabecalhoColunas.tsx` sem o ramo do
   Mês; `_textosDaVisao.ts` sem o Mês; `mover-tarefa` sem o alvo `"mes"`
   (`TipoAlvo`, `destino.ts`, `_alvoSob.ts`); `editar-tarefa/model/saida.ts`
   sem o ramo; `PlanejadoNaGaveta.tsx` sem o rótulo "out. 2026";
   `SEMANAS_MINIMAS_MES` sai das constantes. Depois, `grep -rn '"mes"'
   app/src` só pode achar a Análise (`periodoDaAnalise`, `tituloDaAnalise`,
   `FatiasDaAnalise`, `features/analise`), e `grep -rn "grade-mensal\|
   GradeMensal\|SEMANAS_MINIMAS_MES" app` nada.
6. **As Preferências:** o diálogo lista `VISOES` (Dia e Semana); confira os
   textos e o cenário de `preferencias.spec.ts` que gravava Mês (passa a
   gravar Dia e afirma o mesmo: a raiz abre nela).
7. **E2E:**
   - saem `grade-mensal.spec.ts` e `suporte/GradeMensal.ts`; `conferir.ts`
     perde o que era do Mês;
   - novos, em `navegacao.spec.ts`: `/mes/2026/10/6` leva a
     `/semana/2026/10/6`; `/mes/2026/13/1` leva à raiz; o seletor de visão
     só tem Dia e Semana; da Semana e do Dia, "Análise" abre a semana;
   - os specs que o escopo §11 lista: **um cenário que testa o que o design
     tirou** (a grade mensal, o "+N mais" do Mês, o arraste no Mês, o % na
     célula, o ponto vazado) **sai**, listado no handoff com o motivo; **um
     cenário que só usava o Mês como caminho** (ir ao Mês para conferir o %
     de hoje, criar "pelo Mês", abrir a Análise do Mês) passa a usar o Dia ou
     a Semana (criar "pelo Mês" vira criar pela faixa "dia inteiro" da
     Semana, na mesma data) e **continua afirmando o mesmo**. Nas jornadas,
     o "Almoço com a família" e o que mais nascia pelo Mês nascem pela faixa.
   - a massa SQL só muda se um arquivo de `api/sql/teste/` servia só ao Mês.
8. **Design, `CLAUDE.md` e README:** §1 (Dia e Semana); §4.2 sem a linha do
   Mês da agenda (a da Análise fica); §4.3 sem o parágrafo do Mês; §5.2 (o
   seletor Dia / Semana, `/mes` leva à semana, o link "Análise"); §5.3 sem
   as frases do Mês; §5.4 vira uma linha ("removida na v3; a Análise continua
   com o período Mês"); §5.5 e §5.6 sem o Mês; §5.8 sem "Mês: muda o dia";
   §5.12 (Dia ou Semana); §8.3 (a restrição e a `010`); §8.4 (o 422); §9 sem
   `SEMANAS_MINIMAS_MES`; §10 se a massa mudou; no §11, a decisão 5 da v1
   ganha "*(v3: o Mês saiu; escopo §8)*". No `CLAUDE.md`, "Dia, Semana ou
   Mês" vira "Dia ou Semana". No README, o que fala do Mês.
9. **Pendências que esta fase fecha**, para o handoff: "'+N mais' do Mês com
   o fantasma" (fase 12), "`nomeDaTarefa` duplicada" (fase 10), a parte do
   Mês de "ordem otimista no Mês e na faixa" (fase 14) e a parte do "+N mais"
   de "Concluída esmaecida nos popovers" (fase 28).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada (na API, pelo 422 e
  pela restrição; no app, pelo redirecionamento e pelo seletor).
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- `pnpm -C api db:recriar:teste` aplica a `010` com a massa.
- Os `grep` da tarefa 5 dão o que ela diz.
- Todo cenário que saiu está no handoff, com o motivo; nenhum cenário que só
  mudou de caminho perdeu a afirmação.

## Fora de escopo

- Qualquer mudança de layout: o compacto é das fases 39 a 43.
- A Análise.
- `SEMANAS_SELETOR_DATA`.

## Handoff — registre

- A migração, a conversão conferida à mão e o 422.
- O que saiu do app (os arquivos) e o que a Análise ganhou em `periodo.ts`.
- A rota `/mes` e o que ela faz com cada entrada.
- Os cenários que saíram e os que mudaram de caminho, numa tabela, e as
  pendências fechadas.
- O que a fase 41 precisa saber do `_CabecalhoColunas.tsx` e do
  `AreaDaAgenda.tsx` sem o ramo do Mês.
