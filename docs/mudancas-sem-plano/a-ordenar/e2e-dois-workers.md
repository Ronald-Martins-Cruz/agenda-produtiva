# E2E: dois workers, um banco por worker

> **Ideia, ainda não decidida** (27/10/2026). Mudança só nos testes E2E do
> app e nos scripts de teste da API, fora do plano de fases. Os números são
> de 27/10/2026, medidos com as três vagas da v3 rodando a suíte ao mesmo
> tempo.

## O problema

A suíte roda com um worker (`workers: 1` em
[playwright.config.ts](../../../app/playwright.config.ts)) e leva de 22 a
27 minutos para 327 a 336 testes, umas 4 s por teste. Cada fase roda a suíte
completa duas ou três vezes: a validação, a revisão e as repetições por
instabilidade.

É um worker só porque os specs dividem um banco. Cerca de 100 vezes por
rodada um spec chama `restaurarMassa()`
([suporte/massa.ts](../../../app/spec/e2e/suporte/massa.ts)), que apaga e
recria a massa inteira, e os specs seguintes leem a massa intacta. Dois
workers no mesmo banco se atropelariam. Reaproveitar a sessão
([02](../02-e2e-sessao-reaproveitada.md)) não resolve isso: o login custa de
0,2 a 0,6 s por teste, 5 a 8 % da rodada.

## Por que funciona

- **O processamento sobra.** Com as três vagas rodando a suíte ao mesmo
  tempo (três Chromium headless, três APIs e três Vites, mais o `pnpm dev`
  da principal e o Chrome aberto): CPU entre 60 e 88 % dos 12 núcleos e
  17,4 GB de 23,7 GB de RAM em uso. Cada worker a mais custa um Chromium
  headless (~0,55 GB), uma API (~0,15 GB) e um Vite (~0,15 GB); três vagas
  com dois workers ficam em uns 20 GB. A evidência mais forte: uma vaga
  sozinha leva de 16 a 28 min, e três ao mesmo tempo levaram de 22 a 27.
  Três suítes juntas quase não se atrapalham, porque o tempo de cada teste é
  espera, não CPU.
- **O Playwright sem `fullyParallel` distribui por arquivo.** Cada spec roda
  inteiro num worker, na ordem de hoje. O que um spec deixa no banco só é
  visto pelos specs do mesmo worker, e eles já restauram a massa ao fim do
  arquivo.
- **O isolamento é por banco, e tudo o que escolhe o banco está num arquivo
  de env.** A API lê o arquivo de `ENV_FILE` e só ele
  ([config/env.ts](../../../api/src/config/env.ts), `override: true`, valida o
  `parsed`); o migrador recebe o arquivo (`migrar(arquivoEnv)`); o seed
  ([popular-dados-teste.cjs](../../../api/scripts/popular-dados-teste.cjs))
  hoje fixa `.env.test`. Um arquivo de env por worker resolve API, migração e
  massa de uma vez, sem mexer no código da API.
- **O cookie da sessão é por contexto do navegador**, e cada teste tem o
  seu. O `localhost` ignora a porta nos cookies, mas dois workers nunca
  dividem um contexto.
- **As portas das vagas estão a 10 de distância** (API `4001 + 10N`, app
  `4173 + 10N`): o worker `w` usa a porta base `+ w`, sem colidir com as
  outras vagas, até 9 workers.

## O que muda

1. **`WORKERS_E2E`** no `api/.env.test` e no `.env.test.example`, padrão 1.
   Com 1, nada muda.
2. **Um arquivo de env por worker.** O `api/.env.test` é o do worker 0. O
   `api/.env.test.w1` nasce dele com `DB_NAME=<DB_NAME>_w1`, `PORT=<PORT>+1`,
   `PORTA_APP_TESTE=<PORTA_APP_TESTE>+1` e
   `ORIGIN=http://localhost:<PORTA_APP_TESTE+1>`. Quem gera é o
   `pnpm db:recriar:teste`, que passa a recriar os N bancos e a gravar os
   N−1 arquivos, pela mesma receita de `sed` das vagas (handoff 01b). O
   `.gitignore` já cobre isso (`.env.*`).
3. **[playwright.config.ts](../../../app/playwright.config.ts)** lê
   `WORKERS_E2E`, põe `workers: N`, e sobe um `webServer` de API por worker
   (`cross-env ENV_FILE=.env.test.w1 tsx src/index.ts`) e um Vite por
   worker (porta `+ w`, com a URL da API dele). O projeto `prints` fica como
   está.
4. **`baseURL` por worker.** Um `app/spec/e2e/suporte/teste.ts` exporta
   `test` e `expect` com o `baseURL` igual à porta base mais
   `test.info().parallelIndex`; os 31 specs trocam `from "@playwright/test"`
   por `from "./suporte/teste"`. (`parallelIndex` vai de 0 a N−1 e é
   estável durante a rodada; `workerIndex` não, porque um worker que cai é
   substituído por outro com índice novo.)
5. **`restaurarMassa()` escolhe o banco do worker.** O seed recebe o arquivo
   de env por argumento (`argv[2]`, padrão `.env.test`), e o helper passa o
   do `test.info().parallelIndex`. Como `test.info()` funciona dentro de
   testes e hooks, os 20 specs que chamam `restaurarMassa()` não mudam.
6. **[preparar-banco.setup.ts](../../../app/spec/setup/preparar-banco.setup.ts)**
   restaura os N bancos, em sequência.
7. **As vagas:** `WORKERS_E2E=2` no `.env.test` de cada uma e
   `db:recriar:teste` de novo. A receita do handoff 01b ganha esse passo. Os
   specs dos scripts (`recriar-banco-teste.spec`) cobrem o argumento novo e o
   laço.

## Cuidado

- **A fase 40** troca o `VITE_API_URL` por `VITE_API_PORTA` (o app chama a
  API no host da página). Muda o nome da variável que o Vite de cada worker
  recebe, não a ideia.
- **`fullyParallel` continua proibido**: os testes de um mesmo arquivo
  contam com a ordem e com a massa entre eles.
- **Timeouts de 30 s.** A suíte já reprova por timeout de vez em quando sob
  carga (pendência "E2E intermitente"); mais workers são mais carga. E o
  teste de custo da produtividade do Vitest (folga de ~1,8×) já reprova sob
  o E2E de outras vagas. Medir dois workers antes de pensar em três.
- **Seeds dobrados.** Cada worker restaura a massa umas 100 vezes por
  rodada; dois workers são 200 seeds no Postgres, cada um no seu banco.
- **Quando fazer.** A mudança toca o import de todos os specs e o
  `playwright.config.ts`, que toda fase toca. Entre fases, com as três
  vagas vazias, ou depois da v3, para não dar conflito no rebase.

## Ganho esperado

Estimado, não medido. A distribuição é por arquivo e os 31 specs têm
tamanhos desiguais (`analise`, `jornada-v2` e `arrastar-tarefa` são os
maiores), então dois workers não cortam exatamente pela metade: uma rodada
de 23 min deve ficar entre 13 e 15 min numa cópia sozinha, e perto de 16 a
18 com as três vagas rodando juntas, porque aí a CPU satura. Numa fase com
três rodadas completas, de 25 a 30 min a menos; na v3, com oito fases,
algumas horas.

## Custo

Um dia de agente, com os testes: `playwright.config.ts`,
`preparar-banco.setup.ts`, `suporte/massa.ts`, `suporte/teste.ts` (novo),
uma linha em 31 specs, `recriar-banco-teste.cjs` e o spec dele,
`popular-dados-teste.cjs`, `.env.test.example`, `.gitignore`, a seção de
E2E do README e os `.env.test` das vagas.
