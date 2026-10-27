# Handoff 40: A Agenda alcançável pelo celular

Estado: **completa**.

## O que ficou pronto

O app chama a API no host da página, na porta `VITE_API_PORTA`, e sem ela
avisa no console e no login, sem porta padrão. O Vite atende os hosts de
`HOSTS_PERMITIDOS`. O README ensina a publicar as portas 4710 e 4711 na
tailnet com `tailscale serve`, e o design §7 e §8.6 e o `seguranca.md`
(cenário **Tailnet**) descrevem o quadro. A API não mudou.

## O que o usuário edita depois desta fase (para o `ESTADO.md`)

Nos `.env` dele, que estão fora do git (nenhum foi lido nem tocado aqui):

- `app/.env.development`
  - **tirar** `VITE_API_URL=http://localhost:4711`;
  - **pôr** `VITE_API_PORTA=4711`;
  - **pôr** `HOSTS_PERMITIDOS=.ts.net` (só para o celular; sem ela, o PC
    continua igual).
- `app/.env.production`, se existir: o mesmo `VITE_API_PORTA=4711` no lugar
  do `VITE_API_URL`.
- `api/.env.development`: acrescentar a origem do celular à `ORIGIN`, depois
  de uma vírgula: `ORIGIN=http://localhost:4710,http://<maquina>.<tailnet>.ts.net:4710`
  (com `https://` se usar o `--https` do `serve`).

**Atenção à ordem:** depois de integrar a fase, o app em uso **só fala com a
API** quando o `app/.env.development` tiver o `VITE_API_PORTA`. Até lá, o
login mostra o aviso "Falta VITE_API_PORTA no app/.env.development…". O
atalho e o `pnpm dev` não precisam mudar.

No Tailscale, uma vez (README, "No celular"):

```powershell
tailscale serve --bg --http=4710 4710
tailscale serve --bg --http=4711 4711
tailscale serve status    # confere
tailscale serve reset     # desfaz
```

Depois, reiniciar a API e o app (pelo atalho, depois de fechá-los) e abrir
`http://<maquina>.<tailnet>.ts.net:4710` no celular; no Chrome, "Adicionar à
tela inicial". HTTPS: "Enable HTTPS" na tailnet, `--https` nos dois comandos
(depois de um `reset`) e a `ORIGIN` com `https`.

## Contratos para a próxima fase

- **A URL da API** (`app/src/shared/api/RequisicaoService.ts`):
  `${location.protocol}//${location.hostname}:${VITE_API_PORTA}`, montada uma
  vez, ao carregar o módulo, na instância única `requisicaoService`. No PC dá
  `http://localhost:4711`; no celular, `http://<maquina>.<tailnet>.ts.net:4711`;
  com o `--https` do `serve`, `https://…`.
- **Sem `VITE_API_PORTA`** (ausente ou vazia): `console.error` com
  `AVISO_SEM_PORTA_DA_API` ao carregar; `requisicaoService.temEndereco` é
  `false`; todo `requisicaoService.fetch` rejeita com um `Error` com a mesma
  mensagem (então o `GET /sessao` falha, a sessão fica anônima e a rota cai
  no login); o `RotaLogin` mostra o aviso em texto acima do formulário.
  `AVISO_SEM_PORTA_DA_API` sai de `@/shared/api`. O construtor do
  `RequisicaoService` passou a aceitar `string | null`.
- **`HOSTS_PERMITIDOS`** (`app/vite.config.ts`, lido por `loadEnv` como o
  `PORTA`, com o `process.env` acima do arquivo): lista separada por
  vírgula, com espaços tirados, que vira `server.allowedHosts`. Vazia ou
  ausente, o padrão do Vite (`localhost` e IPs).
- **`playwright.config.ts`**: o Vite de teste sobe com
  `VITE_API_PORTA=<PORT do api/.env.test>` e `HOSTS_PERMITIDOS=.ts.net`. As
  portas saem de `lerPortas()` em `app/spec/e2e/suporte/portas.ts` (novo),
  que o config e o `acesso.spec.ts` usam: `{ api, app }`, do `PORT` e do
  `PORTA_APP_TESTE`, com os padrões 4001 e 4173 de antes.
- **`acesso.spec.ts`**, os cenários e o que cada um prova:
  1. *"aberto por outro host, o app chama a API nesse mesmo host"*: abre o
     login em `http://127.0.0.1:<porta do app>`, envia o formulário e confere
     com `waitForRequest` que o `POST /login` foi para
     `http://127.0.0.1:<porta da API>/login`. A resposta falha por CORS (a
     `ORIGIN` do `.env.test` só tem `localhost`), e o que se afirma é o
     endereço. Prova que o host vem da página e a porta, do `VITE_API_PORTA`.
  2. *"o Vite atende um host da tailnet e recusa um host de fora"*: o
     `request` do Playwright **deixa trocar o `Host`** (não precisou de
     `node:http`): `Host: agenda.ts.net` dá 200 e `Host: outra.exemplo.com`
     dá 403. Prova o `HOSTS_PERMITIDOS` e que ele não virou `true`.
  3. *"sem VITE_API_PORTA, o login diz o que falta e onde, e o console
     também"*: sobe no próprio spec um segundo Vite (`createServer`, com o
     `vite.config.ts` de verdade, `envDir: false`, porta livre, sem watcher,
     cache de dependências próprio em `app/node_modules/.vite-sem-porta`) e
     confere o aviso na tela e no console (`VITE_API_PORTA` … 
     `app/.env.development`). Prova que não há porta padrão escondida.
  - O caminho de sempre (`localhost`) é a suíte inteira.

## TDD

- Endereço da requisição: vermelho com `Expected: "http://127.0.0.1:4031/login"`,
  `Received: "http://localhost:4031/login"` (o `VITE_API_URL` fixo).
- Host da tailnet: vermelho com `Expected: 200`, `Received: 403` para
  `Host: agenda.ts.net`, já com o `HOSTS_PERMITIDOS` no config do teste e o
  `vite.config.ts` sem lê-lo. O 403 do vermelho também mostrou que o
  `request` do Playwright manda o `Host` trocado (com o `localhost`, seria 200).
- Sem a porta: vermelho com `getByText(/VITE_API_PORTA.*app\/\.env\.development/)`
  não encontrado, com o formulário do login na tela (o segundo Vite subiu e
  serviu o app; a falha é o aviso que não existia).
- Mutações, desfeitas depois: `allowedHosts: true` derrubou o cenário 2
  (`outra.exemplo.com` com 200 em vez de 403); tirar o `console.error`
  derrubou o cenário 3 (`Received string: ""`).

## Decisões que tomei

- **O teste do aviso sem porta**, que o contrato não pedia: a regra é do
  contrato ("nenhuma porta padrão escondida") e sem teste uma porta padrão
  voltaria sem ninguém notar. O segundo Vite tem cache de dependências
  próprio porque dividir o `node_modules/.vite` com o Vite da suíte arrisca
  uma reotimização no meio dela. Leva ~8 s com o cache pronto; a primeira vez
  numa cópia nova otimiza tudo (o teste tem 120 s).
- **`lerPortas()` foi para `spec/e2e/suporte/portas.ts`**, em vez de o spec
  ler o `api/.env.test` de novo ou importar o `playwright.config.ts` (o lint
  barra `../../`). O config importa de lá; o comportamento é o mesmo.
- **O aviso é texto simples** (`<p>` com `text-destructive`), sem
  `role="alert"`: o `PaginaLogin.erro` já é o `alert` do formulário, e o
  aviso não precisa de região viva.
- **A mensagem** diz o que falta, onde e o valor a pôr, sem número no código:
  "Falta VITE_API_PORTA no app/.env.development: ponha nele a porta da API (o
  PORT do api/.env.development) e reinicie o app."
- `import.meta.env.VITE_API_PORTA` é `any` no tipo do Vite: lido como
  `unknown` e conferido com `typeof`, para o `no-unsafe-assignment`, sem
  `interface ImportMetaEnv` (o `CLAUDE.md` restringe `interface`).
- No `seguranca.md`, a coluna Tailnet entrou na tabela-resumo em todos os
  itens; só 3, 5 e 8 ganharam texto próprio, e uma linha diz que os outros
  valem como no Local. O cenário cita o cookie de 30 dias no celular e que
  tirar o aparelho da tailnet corta o acesso.

## Arquivos fora do "Você possui"

- `app/src/shared/api/index.ts`: reexporta `AVISO_SEM_PORTA_DA_API`.
- `app/spec/e2e/suporte/portas.ts` (novo): o `lerPortas()` que saiu do config.
- `README.md`, seção "2. Configurar e subir o App" (Desenvolvimento): o
  bloco com `VITE_API_URL=http://localhost:4711` virou `VITE_API_PORTA=4711`.
  Fora de "Uma vez só", mas o contrato manda o `VITE_API_URL` sair de todo
  lugar versionado.
- Lidos sem estar na lista: `app/src/features/sessao/ui/ProvedorSessao.tsx`,
  `.../api/SessaoService.ts` e `.../ui/FormularioLogin.tsx` (para saber o que
  um `fetch` que rejeita faz com a sessão), `app/eslint.config.js` e os
  `tsconfig` (o `../../` barrado e onde o config é tipado),
  `spec/e2e/suporte/PaginaLogin.ts`, `sessao.ts` e `relogio.ts`, e o código do
  Vite 8.3.3 (`port: 0`, `envDir: false`, `loadEnv`, `server.fs.deny`).

## Pendente

- Nada de código. O teste num celular de verdade, pela tailnet, é do usuário
  (README, "No celular"). Não verifiquei, por não ter como: se o `serve`
  repassa o `Host` original (o `HOSTS_PERMITIDOS` só importa se repassar; com
  ele, o Vite aceita dos dois jeitos) e se o Vite, com `strictPort`, reclama
  da 4710 publicada pelo Tailscale na interface dele (seria só um aviso de
  "in use on a wildcard address", porque o Vite escuta em `127.0.0.1`).

## Números

- `acesso.spec.ts`: 1,5 s, 0,15 s e 8,5 s (o terceiro com o cache do segundo
  Vite pronto). O vermelho do terceiro levou os 90 s do `toBeVisible`.

## Verificação (depois da última mudança no código)

- `pnpm -C api check:static`: passou (Semgrep: 0 findings em 85 arquivos).
- `pnpm -C api test`: 879 testes em 37 arquivos, todos passaram.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou (0 problemas).
- `pnpm -C app test:e2e`: 327 passaram em 16,3 min (a rodada de 14:54, ainda sem
  o `--retries=1`; escrito pelo subcoordenador, porque o construtor foi parado
  antes). Duas rodadas antes, sobre o mesmo código, tiveram falhas que passaram
  sozinhas: na primeira, `analise.spec.ts` "a entrada pela gaveta" (26,8 min);
  na segunda, sob a carga das outras vagas (1,4 h), dois de `editar-tarefa.spec.ts`
  ("sair sem salvar" e "o Mais opções do popover rápido"). Hoje seriam `flaky`.
- Depois da revisão, `pnpm -C app lint` e `typecheck` passaram de novo, e o
  `acesso.spec.ts` passou sozinho (revisor).
- `git grep VITE_API_URL -- ':!docs/plano'`: vazio. `git diff --stat main -- api/src`: vazio.

## Surpresas

- **O critério "`git grep VITE_API_URL` não acha nada" não fecha ao pé da
  letra:** o próprio plano (`docs/plano/v3/escopo.md`, `decisoes.md`, o
  contrato desta fase, o da 45, o `ESTADO.md` e as fases e handoffs da v1)
  cita o nome. Fora de `docs/plano/`, não sobrou nenhum. Os históricos não
  mudam; o contrato da 45 talvez queira o mesmo filtro.
- O `app/CLAUDE.md` ainda lista o `dev:rede` como "`dev` exposto na rede
  local", sem dizer que não é o caminho do celular; não é meu, e a
  `decisoes.md` diz que ele fica como está.
- O `README.md` de "No dia a dia" ainda cita `/mes/2026/10/6` (fase 38).
