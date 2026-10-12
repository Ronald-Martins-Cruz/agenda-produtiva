# Handoff 00 — Fundação e trilhos de teste

Estado: **completa**. Os cinco comandos de verificação passam (api: check:static,
111 testes em 9 arquivos; app: typecheck, lint, 2 testes E2E).

## O que ficou pronto

Migrações numeradas com `migrar.cjs` (hash, transação por arquivo, adoção da 001), parser de `date`
do `pg` devolvendo string, módulo `DataCivil` com testes de exemplo e de referência, constantes do design
§9, regra Semgrep contra relógio em `src/modulos/**`, e os trilhos do Playwright (portas 4001/4173, fuso
e locale, spec de fumaça, projeto `prints` com PNG nos dois temas).

## Contratos para a próxima fase

**Como criar uma migração:** novo arquivo `api/sql/migracoes/NNN-nome.sql` (3 dígitos, ordem
alfabética). Sem `begin`/`commit` (o migrador abre a transação). Aplicar: `pnpm -C api db:migrar:teste`
(o `db:seed` também aplica as pendentes antes de popular). Nunca editar uma migração já commitada: o
migrador reprova citando o arquivo. Tabelas novas devem entrar no `truncate` de
`api/sql/teste/001-limpar-tabelas.sql`.

**`DataCivil`** (`api/src/modulos/data-civil/DataCivil.ts`, funções puras, import com `.js`):
- `type DataCivil = string & { __marca }`; `ehDataCivil(texto): texto is DataCivil`;
  `dataCivil(texto): DataCivil` (lança `RangeError` se inválida); `ehHoraValida("HH:mm")`.
- `somarDias(data, n)`, `diasEntre(inicio, fim)` (positivo se fim é posterior), `comparar(a, b)` (-1/0/1),
  `diaDaSemana(data)` (0 = domingo), `inicioDaSemana(data)` (domingo), `primeiroDoMes`, `ultimoDoMes`,
  `ehBissexto(ano)`, `ordinalNoMes(data)` (1..5), `ehUltimaNoMes(data)` (nenhuma outra ocorrência do dia da
  semana depois, no mês).
- Anos válidos: 0001 a 9999. Sem cast `as DataCivil` (o type-coverage estrito reprova): crie via `dataCivil()`.

**Constantes:** `api/src/config/constantes.ts` (nomes do design §9; `PRIMEIRO_DIA_SEMANA = 0`).
Está em `ignoreExports` do ESLint (ver Decisões) até alguém importar.

**Conexão:** `GestorConexao.conexaoPostgres` passa `types` ao `Pool`; `date` (OID 1082) volta como
`AAAA-MM-DD` e `date[]` (OID 1182) como `(string|null)[]`. O parser é do pool, não global. O seed e o migrador usam `Client` próprio (sem o parser,
não leem `date`).

**Comandos:** api: `pnpm db:migrar` (desenvolvimento, só o subcoordenador), `pnpm db:migrar:teste`,
`db:seed`, `test`, `check:static`. app: `test:e2e` / `test` (só `--project=chromium`), `prints`
(`--project=prints`), `typecheck`, `typecheck:e2e`, `lint`.

**Portas:** desenvolvimento API 4000 / app 5173; testes API 4001 (`PORT` do `.env.test`) / app 4173.
O Playwright sobe a API em 4001 e o Vite com `VITE_API_URL=http://localhost:4001`.

**Prints:** specs em `app/spec/prints/*.prints.ts` (padrão `**/*.prints.ts`), gravam em
`app/prints/<nome>-<tema>.png` (relativo ao cwd `app/`); `colorScheme` `dark`/`light` por
`test.use`. Hoje: `inicio-dark.png` e `inicio-light.png`. Ignorados pelo git (`app/prints/` no
`.gitignore` da raiz).

**Semgrep:** `api.conventions.sem-relogio-em-modulo` em `api/semgrep/rules/api-conventions.yml`;
testes em `semgrep/tests/api-conventions.ts`. Exceção: `src/modulos/relogio/**`.

## TDD (etapa vermelha)

- Parser de `date`: os 2 casos (TZ `America/Sao_Paulo` e `UTC`) falharam com o `Date` padrão do `pg`.
- `DataCivil`: 43 testes falharam com os stubs que lançavam "nao implementado". Mutação: trocar o
  deslocamento do dia da semana (`+4` por `+5`) derrubou 3 testes.
- Um expect meu estava errado (25/12/2026 é a última sexta do mês, não "não última"); corrigi o teste para
  24/12 antes de dar por bom, e a implementação já concordava com a referência ingênua.
- Regra Semgrep: `semgrep --test` (8/8) e `new Date()` plantado em `src/modulos/qualquer/X.ts` reprova
  (exit 1, 1 finding, citando a regra); o mesmo em `src/modulos/relogio/` não reprova. Removi o plantado.
- Migrações: segunda execução "Nada a aplicar"; acrescentar `-- x` à 001 reprova com
  "A migracao 001-usuario.sql ja foi aplicada e o arquivo mudou…" (desfeito); apagar a tabela `migracao`
  do banco de testes fez a próxima execução "Adotada (ja aplicada)" sem rodar a 001.
- Fumaça E2E: trocar o título esperado faz o spec falhar (timeout no `toBeVisible`); desfeito.
- Migrador (revisao): `api/spec/scripts/migrar.spec.ts`, contra o banco de testes, num schema isolado
  (`spec_migrar`, apagado antes e depois) e numa pasta temporaria. Cobre ordem/idempotencia, arquivo
  alterado reprova citando o nome, migracao que falha nao deixa rastro, adocao da 001 e CRLF vs LF.
  Vermelho visto: so o caso CRLF/LF falhou (reprovava) antes da normalizacao; os demais ja passavam
  (comportamento ja existia, validado antes a mao). `migrar(arquivoEnv, { diretorio, schema })`
  ganhou essas opcoes (so para teste; o CLI nao as usa).
- Parser `date[]` (OID 1182): o teste do pool agora tambem le `array[...]::date[]` nas duas TZ; vermelho:
  vinha `Date[]`. O parser separa o literal `{a,b}` e converte `NULL` em `null`.

## Decisões

- **`api/eslint.config.mjs` (fora da lista do contrato):** acrescentei `src/config/constantes.ts` a
  `ignoreExports` de `import-x/no-unused-modules`, igual ao precedente das exceções do template. Sem
  isso, as 12 constantes sem importador reprovavam o `check:static`. Remover a linha quando todas
  estiverem em uso (ou deixá-la).
- **Parser no `types` do Pool**, não `pg.types.setTypeParser` global: não vaza para o seed/migrador nem para
  outros pools.
- **Sem cast em `DataCivil`:** helpers como `primeiroDoMes` montam a string e passam por `dataCivil()`
  (revalida; custo irrelevante) porque o type-coverage estrito conta `as` como não coberto.
- Hash do migrador: sha256 do conteudo sem BOM e com CRLF normalizado para LF (o SQL executado tambem).
  Motivo: `core.autocrlf=true` na maquina e sem `.gitattributes`, entao o checkout pode reescrever as
  migracoes em CRLF; sem a normalizacao `db:migrar` reprovaria depois de um clone/`git restore`. Texto em
  LF mantem o mesmo hash (registros antigos continuam validos). O revisor apontou; a versao anterior do
  handoff dizia o contrario e estava errada.
- `001-usuario.sql` perdeu `begin`/`commit` (o migrador cuida da transação) e o cabeçalho foi trocado.
  O corpo (DDL) é idêntico ao `criar-tabelas.sql`.
- O migrador registra a 001 como adotada só se existir `usuario` sem `migracao`; em banco vazio, roda a 001.
- `.env.test.example`: `PORT=4001`. O seu `.env.test` já estava certo (4001).

## Pendente

- **Banco de desenvolvimento:** não rodei `pnpm db:migrar`. Só `select 1` (ok). Estava vazio (sem
  `usuario`), então ao rodar `pnpm -C api db:migrar` a 001 será **aplicada** (não adotada), conforme
  previsto. A adoção **não** aconteceu lá.
- Registrar no `ESTADO.md` (não editei).

## Números / ambiente

- PostgreSQL **18** (UTF8). Node 24.4.1, pnpm 10.15.0. Semgrep 1.172.0 já estava no PATH (pip Python
  3.12), nada instalado por mim.
- `pnpm install --frozen-lockfile` em `api/` e `app/` (o `pnpm install` interativo pede confirmação:
  usei `CI=true`). Chromium do Playwright instalado (`playwright install chromium`).
- Testes: api 111 em 9 arquivos (43 de DataCivil, 2 do parser, 5 do migrador); E2E 2 (preparar-banco + fumaça).
- Teste de referência: 2000 pares, semente 20261006, 60 anos (1990+) em sequência ingênua.

## Surpresas

- Nada do template estava quebrado além do que a fase pedia (o `app` tinha `dist/` e
  `playwright-report/` já no disco, ignorados pelo git).
- `semgrep` e `eslint` reprovaram o meu primeiro `GestorConexao` por `any` do tipo `pg.types`; resolvido
  com um `eslint-disable-next-line` justificado só no `no-unsafe-assignment` (o `pg` tipa o parser
  padrão como `any`).
- O Vite avisa (`__dirname` em `vite.config.ts`) que o `configLoader: native` é futuro; só aviso, não toquei.
- O contrato não menciona o `app/src/shared/config/constantes.ts` do app (design §9); não criei, é de outra fase.
- Cuidado ao editar: `git checkout -- .` no meio do trabalho me fez refazer edições (nada se perdeu no fim).
