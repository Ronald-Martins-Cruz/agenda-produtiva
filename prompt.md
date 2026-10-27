# Tarefa: apertar a verificação estática (api e app)

Contexto: numa conversa de 2026-10-22 medimos o que valeria a pena acrescentar
às configurações de ESLint, tsconfig, Semgrep, Knip, Vitest e Playwright. As
regras já estão bem calibradas; os buracos estão no que a verificação roda.
Abaixo, o que foi decidido aplicar, com as correções que essas verificações
novas vão exigir. Siga o `CLAUDE.md` da raiz (restrições duras, verificação e
Git) e os `CLAUDE.md` de `api/` e `app/`.

Este arquivo (`prompt.md`) não entra no commit. Ao terminar, pergunte ao
usuário se pode apagá-lo.

## Ordem de trabalho

1. Aplique as quatro mudanças de configuração abaixo.
2. Rode as verificações e confirme que falham **exatamente** nos pontos
   listados em "Correções que vão aparecer" (é o vermelho esperado). Se surgir
   outra coisa, investigue antes de seguir.
3. Corrija esses pontos.
4. Rode a verificação completa do `CLAUDE.md` (nunca as duas suítes ao mesmo
   tempo):

   ```powershell
   pnpm -C api check:static
   pnpm -C api test
   pnpm -C app typecheck
   pnpm -C app lint
   pnpm -C app test:e2e
   ```

5. Commit na `main` com mensagem em português prefixada `ajuste v2.1:` (como o
   `91ad82f`), sem o `prompt.md`, e push para `origin`, conforme a seção Git do
   `CLAUDE.md`.

## As quatro mudanças de configuração

### 1. Checar os tipos dos testes

Hoje `pnpm -C api typecheck` cobre só `src/` (o `tsconfig.json` exclui
`spec/`), e `pnpm -C app typecheck` (`tsc -b`) só cobre `src/` e os arquivos
de config. Vitest e Playwright rodam os testes sem checar tipos. O app tem
`typecheck:e2e`, mas ele ficou fora da lista de verificação.

- `api/package.json`, script `typecheck`:
  `tsc -p tsconfig.json --noEmit && tsc -p spec/tsconfig.json --noEmit`
  (manter os dois: o de `spec/` só alcança o `src/` que algum teste importa).
  O `check:static` já chama `pnpm typecheck`.
- `app/package.json`, script `typecheck`:
  `tsc -b && tsc -p spec/tsconfig.json --noEmit`. Manter o `typecheck:e2e`
  e ajustar a descrição dos comandos em `app/CLAUDE.md`.

### 2. Barrar `.only` esquecido

O Vitest só proíbe `.only` quando a variável `CI` existe, e o Playwright está
com `forbidOnly: Boolean(process.env.CI)`. O projeto nunca roda em CI, então
um `.only` esquecido deixa a suíte verde rodando só um teste (testado: o Vitest
5.0.3 dá "1 passed | 1 skipped").

- `api/package.json`: acrescentar `--allowOnly=false` em `test` e
  `test:coverage` (flag testada no Vitest 5.0.3). O `test:only`, hoje
  idêntico ao `test`, fica sem a flag e passa a ser o que permite `.only`.
- `app/package.json`: acrescentar `--forbid-only` em `test` e `test:e2e`. Não
  mexer no `playwright.config.ts`, para o modo UI continuar aceitando `.only`
  na depuração.

### 3. `--max-warnings 0` no lint do app

`app/package.json`, script `lint`: `eslint . --max-warnings 0`. O app tem
regras em nível de aviso (`react-hooks/exhaustive-deps`,
`no-unnecessary-condition`, `max-lines-per-function`...) que hoje não
reprovam nada. Em 2026-10-22 eram 0 avisos, então a mudança não custa nada.
A api já faz isso.

### 4. Regra `@typescript-eslint/no-deprecated` nos dois pacotes

- `api/eslint.config.mjs`: no bloco de `src/**/*.ts` e `spec/**/*.ts` (o que
  tem informação de tipos), acrescentar `"@typescript-eslint/no-deprecated": "error"`
  com um comentário curto no estilo dos vizinhos.
- `app/eslint.config.js`: acrescentar a mesma regra no bloco de
  `**/*.{ts,tsx}`.

## Correções que vão aparecer

1. **Erro de tipo no teste da api**:
   `api/spec/modulos/alteracao/GestorAlteracao.spec.ts:430`

   ```ts
   const d = [0, 1, 2, 3, 4, 5].map((dias) => somarDias(dataCivil(inicio), dias));
   const [, d1, d2, d3, d4] = d as [string, string, string, string, string, string];
   ```

   `d` é `DataCivil[]` e a conversão para tupla de `string` não compila
   (TS2352). Ajuste a tupla para `DataCivil` (ou outra forma limpa de pegar
   d1..d4) e confirme com `pnpm -C api exec tsc -p spec/tsconfig.json --noEmit`.

2. **api**, `src/modulos/autenticacao/ValidadorAutenticacao.ts:11`: o zod 4
   marcou `z.string().email()` como obsoleto; trocar por `z.email()`, mantendo
   as mesmas mensagens de erro. Os testes de autenticação e o contrato
   `api/docs/openapi.yaml` não devem mudar.

3. **app**, `src/shared/ui/GraficoBarras.tsx:115` e
   `src/shared/ui/GraficoPizza.tsx:89`: o `Cell` do recharts 3 está obsoleto
   e deve sumir na próxima versão grande. Leia a nota `@deprecated` nos tipos
   do recharts em `app/node_modules` para ver o substituto indicado (por
   exemplo, a cor vindo no próprio dado ou pela prop `shape`). As cores das
   fatias e das barras têm de sair iguais: rode o E2E da Análise e, se der,
   `pnpm -C app prints` para conferir a tela.

4. **app**, `src/features/sessao/ui/FormularioLogin.tsx:21`: o `FormEvent` do
   `@types/react` 19 está obsoleto ("FormEvent doesn't actually exist"). Leia a
   nota `@deprecated` e use o tipo indicado para o `onSubmit` do formulário.

## Já medido e descartado (não repropor)

- `strictTypeChecked` na api: 59 ocorrências, nenhum defeito (40 de número em
  template string, 13 de spread de classes que só guardam dados).
- `recommendedTypeChecked` completo no app: 15 ocorrências, nenhum defeito
  (`String(...)` defensivo sobre o JSON da API e `any` deliberado dentro de
  `eslint-disable`).
- `exactOptionalPropertyTypes` na api (7 erros, atrito com o zod e com `fetch`
  nos testes) e `noPropertyAccessFromIndexSignature` (43, só estilo).
- `isolatedModules` e `noUncheckedSideEffectImports` na api: 0 erros e nenhum
  ganho (o `verbatimModuleSyntax` já cobre).
- Pacotes prontos do Semgrep (javascript, typescript, nodejs, jwt, secrets,
  react): 0 achados em 509 arquivos.
- Knip no pipeline: na api repete a regra `import-x/no-unused-modules` do
  ESLint; no app quase tudo que acusa são reexports dos `index.ts`. Fica só
  como varredura avulsa (`pnpm dlx knip`), sem instalar.

## Pendências da mesma conversa (só com o usuário confirmando)

Achadas pelo Knip. Não fazem parte desta tarefa: pergunte antes de mexer.

- `app/package.json`: `@fontsource-variable/geist` não é importada em lugar
  nenhum.
- `app/src/entities/visao/model/periodo.ts:62`: a função `contem` não é usada
  (está reexportada em `app/src/entities/visao/index.ts:3`).
- `api/eslint.config.mjs`, `ignoreExports` do `import-x/no-unused-modules`:
  as três exceções e o `src/validacao/entrada.ts` já são importados (entradas
  vencidas). Em `src/config/constantes.ts`, `PASSO_ARRASTE_MINUTOS`,
  `DURACAO_AVISO_DESFAZER_MS` e `LARGURA_MINIMA_PX` não são usadas na api (o
  app tem as suas em `@/shared/config/constantes`). O usuário decide se elas
  saem da api ou ficam como espelho do design §9, com um comentário que diga
  isso.
- `api/docs/knip.md`: veio do projeto-padrão e erra ao dizer que o Knip cobre
  membros de classe (o Knip 6 removeu isso). Reescrever com as conclusões
  acima ou apagar.
