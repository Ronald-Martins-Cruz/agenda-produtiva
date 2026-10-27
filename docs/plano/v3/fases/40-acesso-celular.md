# Fase 40 — A Agenda alcançável pelo celular

- **Depende de:** — (roda ao lado da 38 e da 39)
- **Orçamento:** ~100k · **Modelo:** opus
- **Entrega:** o app chama a API no host da página, na porta
  `VITE_API_PORTA`; o Vite aceita os hosts de `HOSTS_PERMITIDOS`; o README
  diz como publicar as duas portas na tailnet com `tailscale serve` e o que
  editar nos `.env`; o design §7 e §8.6 e o `seguranca.md` descrevem o
  cenário. A API não muda.

## Objetivo

Hoje o app chama a API num endereço fixo (`VITE_API_URL`,
`http://localhost:4711`), que do celular aponta para o próprio celular. Com
o app chamando a API no mesmo host da página (escopo §7), a mesma cópia em
execução serve o PC (`localhost`) e o celular (`<maquina>.<tailnet>.ts.net`),
e quem leva as duas portas até a tailnet é o `tailscale serve`, sem que API
e app saiam do loopback. O que o usuário configura uma vez fica no README.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`, `api/CLAUDE.md` (só a parte dos `.env`)
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md` e
  `testes-automatizados-frontend/SKILL.md`
- `docs/plano/v3/escopo.md` §7 e §12; `docs/plano/v3/decisoes.md` (a URL
  da API, `HOSTS_PERMITIDOS`, sem `dev:rede`)
- `docs/plano/v1/handoffs/01b-vagas.md` (as portas e o `.env.test`);
  `docs/plano/v1/handoffs/08-login-casca.md` (a sessão e o cookie)
- `docs/design.md` §7 e §8.6; `docs/seguranca.md`; `README.md` ("Como subir")
- O código: `app/src/shared/api/RequisicaoService.ts`, `app/vite.config.ts`,
  `app/playwright.config.ts`, `app/src/routes/login/**`; só para ler:
  `api/src/index.ts` (o host), `api/src/config/validarEnv.ts` (a `ORIGIN`),
  `api/.env.development.example`, `api/.env.test.example`,
  `atalho/iniciar.ps1`

## Você possui

`app/src/shared/api/RequisicaoService.ts`, `app/src/routes/login/**` (só o
aviso de porta ausente, se ele morar lá), `app/vite.config.ts`,
`app/playwright.config.ts`, `api/.env.development.example` (só o comentário
da `ORIGIN`), `app/spec/e2e/acesso.spec.ts` (novo), `README.md` (a parte do
usuário: "Uma vez só" e uma seção nova "No celular"), `docs/design.md` §7 e
§8.6, `docs/seguranca.md`. **Não mexa em `api/src`:** a API não muda.

## A regra

- **A URL da API** é `${location.protocol}//${location.hostname}:${VITE_API_PORTA}`.
  No PC, `http://localhost:4711`; no celular,
  `http://<maquina>.<tailnet>.ts.net:4711`; com HTTPS no `serve`, `https://…`.
- **Sem `VITE_API_PORTA`, o app não funciona de propósito:** um erro claro
  no console e um aviso na tela de login dizendo o que falta e onde
  (`app/.env.development`). Nenhuma porta padrão escondida no código.
- **`HOSTS_PERMITIDOS`** (`app/.env.development`, lido pelo `vite.config.ts`
  como o `PORTA`): lista separada por vírgula que vira `server.allowedHosts`.
  Vazia ou ausente, o padrão do Vite (`localhost` e IPs). `.ts.net` libera
  qualquer máquina da tailnet.
- **A `ORIGIN` da API** lista também a origem do celular
  (`http://<maquina>.<tailnet>.ts.net:4710`). O cookie `SameSite=strict`
  vale porque app e API dividem o host. Isso é configuração do usuário.
- **`VITE_API_URL` sai** de todo lugar versionado.

## Tarefas

1. **A URL pelo host da página** em `RequisicaoService.ts`, com
   `VITE_API_PORTA`, e o erro quando ela falta.
2. **`HOSTS_PERMITIDOS`** no `vite.config.ts`.
3. **`playwright.config.ts`** passa `VITE_API_PORTA` (a porta da API de
   teste) no lugar de `VITE_API_URL`, e `HOSTS_PERMITIDOS=.ts.net` para o
   cenário do item 4.
4. **E2E, `acesso.spec.ts`:**
   - o app chama a API no host da página: abra o login em
     `http://127.0.0.1:<porta do app>` (e não `localhost`), envie o
     formulário e, com `page.waitForRequest`, afirme que a requisição foi
     para `http://127.0.0.1:<porta da API>/…`. A resposta pode falhar (a
     `ORIGIN` do `.env.test` não tem `127.0.0.1`, e isso não é desta fase):
     o que se afirma é o endereço;
   - o caminho de sempre (`localhost`) continua: toda a suíte prova;
   - o Vite aceita o host permitido: uma requisição a `baseURL` com o
     cabeçalho `Host: agenda.ts.net` responde 200, e com
     `Host: outra.exemplo.com` responde 403. Se o `request` do Playwright
     não deixar trocar o `Host`, use `node:http` no spec.
5. **README:** em "Uma vez só", `VITE_API_PORTA=4711` no lugar de
   `VITE_API_URL`; uma seção "No celular", com o passo a passo: o Tailscale
   no PC e no celular; `tailscale serve --bg --http=4710 4710` e
   `tailscale serve --bg --http=4711 4711` (uma vez; ficam entre reinícios;
   `tailscale serve status` confere; `tailscale serve reset` desfaz);
   `HOSTS_PERMITIDOS=.ts.net` no `app/.env.development` e a origem do
   celular na `ORIGIN` do `api/.env.development`; reiniciar a API e o app
   (ou o atalho, depois de fechá-los); abrir
   `http://<maquina>.<tailnet>.ts.net:4710` no celular; "Adicionar à tela
   inicial" no Chrome. Uma linha para o HTTPS (`--https` nas duas portas, a
   `ORIGIN` com `https`, e "Enable HTTPS" na tailnet), sem mudar nada no
   código. Diga que o Wi-Fi continua sem acesso: só a tailnet.
6. **`api/.env.development.example`:** o comentário da `ORIGIN` cita a
   origem do celular como exemplo.
7. **Design e segurança:** §7 (o loopback continua; a tailnet pelo `serve`;
   a URL da API pelo host; a `ORIGIN`); §8.6 (a mesma tabela, com a nota de
   que as portas 4710 e 4711 são as publicadas na tailnet); `seguranca.md`
   ganha o cenário **Tailnet** ao lado de Local e Publicado (o que muda nos
   itens 3, 5 e 8: o tráfego vai cifrado pelo WireGuard, os servidores de
   desenvolvimento ficam alcançáveis só pelos seus aparelhos, e o `node.exe`
   continua no loopback).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada (o endereço da
  requisição e o 403 do host).
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- `git grep VITE_API_URL` não acha nada.
- `git diff --stat main -- api/src` vazio: a API não mudou.

## Fora de escopo

- HTTPS obrigatório, build de produção, o atalho, qualquer mudança na API.
- Os `.env` do usuário: o handoff diz o que trocar, e o coordenador põe no
  `ESTADO.md`.

## Handoff — registre

- O que o usuário precisa editar nos `.env` dele depois desta fase, linha
  por linha, e o que roda no Tailscale.
- Como o app monta a URL e o que acontece sem a porta.
- Os cenários do `acesso.spec.ts` e o que cada um prova.
