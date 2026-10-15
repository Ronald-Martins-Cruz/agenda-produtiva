# E2E: entrar uma vez e reaproveitar a sessão

> **Intenção, ainda não feita** (14/10/2026). Mudança só nos testes E2E do
> app, fora do plano de fases.

Hoje cada teste E2E passa pela tela de login: `entrar()`, em
[app/spec/e2e/suporte/sessao.ts](../../app/spec/e2e/suporte/sessao.ts), abre o
caminho sem sessão, preenche e-mail e senha e volta ao caminho. São cerca de
145 chamadas em 18 specs. A ideia é entrar uma vez no início da rodada,
gravar a sessão com o `storageState` do Playwright e começar cada teste já
autenticado.

## Por que funciona

- A sessão é um JWT num cookie, e a API não guarda nada dela no banco
  ([AutenticacaoMiddleware.ts](../../api/src/infraestrutura/AutenticacaoMiddleware.ts)).
  A API só confere se o usuário do token existe e está ativo.
- O seed recria o usuário de teste sempre com `id = 1` e `ativo = true`
  ([005-usuarios-login.sql](../../api/sql/teste/005-usuarios-login.sql)). Por
  isso o cookie continua valendo depois de cada `restaurarMassa()`.
- O relógio falso do Playwright só muda o JavaScript da página. O cookie e a
  validade do JWT seguem o relógio real.

## O que muda

1. **Setup novo**, depois de `preparar-banco`: entra uma vez pela tela de
   login e grava o `storageState` em `app/playwright/.auth/usuario.json`. Esse
   caminho entra no `.gitignore`.
2. **[playwright.config.ts](../../app/playwright.config.ts)**: o projeto
   `chromium` passa a depender desse setup e ganha `use.storageState`
   apontando para o arquivo. O projeto `prints` fica como está.
3. **`entrar()`** perde o login e fica só `page.goto(caminho)` mais
   `casca.esperar()`. Os specs que o chamam não mudam.
4. **Specs que precisam começar sem sessão** recebem
   `test.use({ storageState: { cookies: [], origins: [] } })`. Com sessão
   aberta, `/login` redireciona para fora
   ([RotaLogin.tsx](../../app/src/routes/login/RotaLogin.tsx)), então esses
   testes deixariam de funcionar sem isso:
   - os testes de login de
     [sessao.spec.ts](../../app/spec/e2e/sessao.spec.ts). Os dois que usam
     `entrar()` (a raiz e o Sair) podem ficar com a sessão gravada;
   - [jornada.spec.ts](../../app/spec/e2e/jornada.spec.ts), que entra com
     outro usuário.
5. **Funciona sem mudança:**
   - o teste de
     [grade-horarios.spec.ts](../../app/spec/e2e/grade-horarios.spec.ts) que
     apaga os cookies e entra de novo, porque isso só afeta o contexto
     daquele teste;
   - o "Sair", porque o logout só apaga o cookie do contexto e não invalida
     o token gravado.

## Cuidado: a validade do token

O `.env.test.example` usa `JWT_EXPIRACAO=15m`, e a API não renova o token. Se
o `.env.test` (o da cópia principal e o de cada vaga) tiver esse valor e a
rodada passar de 15 minutos, os testes do fim cairão no login. Nesse caso, é
preciso aumentar o valor no `.env.test` e no `.env.test.example`.

## Ganho esperado

Estimado, não medido. Com `BCRYPT_ROUNDS=4`, o login em si é barato. Cada
teste deixa de fazer uma carga da tela de login, o preenchimento e o
redirecionamento, talvez algumas centenas de milissegundos. Nas cerca de 145
chamadas, isso daria entre meio minuto e um minuto por rodada. Convém medir a
suíte antes e depois.
