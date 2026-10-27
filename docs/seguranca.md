# Segurança: falhas conhecidas

> Relatório de 18 a 20/10/2026, a partir de uma revisão do código, da
> configuração e desta máquina. Não é um plano: diz o que está em aberto,
> para qual cenário conta e quanto custa fechar. Ao fechar ou abrir um item,
> atualize este arquivo. O comportamento do sistema continua em
> [design.md](design.md); o cenário de uso está no §7 dele.

## Os três cenários

- **Local** é o uso para o qual o sistema existe: um usuário, nesta máquina,
  pelo `pnpm dev` que o atalho sobe. API e app escutam só em `127.0.0.1`, o
  Postgres só aceita loopback, e o cookie de sessão não sai da máquina. Quem
  alcança a Agenda é quem controla a sua conta do Windows, inclusive um
  programa rodando nela: esse lê o cookie do Chrome, os `.env` e o banco, e
  nenhuma mudança no código muda isso.
- **Tailnet** é o Local mais o celular, a partir da v3: o `tailscale serve`
  publica as portas 4710 (app) e 4711 (API) na tailnet, só na interface do
  Tailscale, e repassa para o loopback, onde API e app continuam
  escutando ([design §7](design.md#7-usuário-e-sessão)). Quem alcança a
  Agenda é quem controla um aparelho da sua tailnet; o Wi-Fi e a internet,
  não. O celular passa a guardar um cookie de sessão de 30 dias (item 2):
  tirar o aparelho da tailnet, no painel do Tailscale, corta o acesso na
  hora.
- **Publicado** é a hipótese, **não planejada**, de a API e o app ficarem
  alcançáveis por outras pessoas, numa rede ou na internet. Está aqui para
  que a decisão, se um dia vier, parta do que já se sabe.

Escala: **Alta** (explorável com pouco esforço e com dano real), **Média**
(exige condição prévia ou dá dano limitado), **Baixa** (defesa em
profundidade), **Informativo** (não é falha nesse cenário, mas vale saber) e
**Não se aplica**.

## Resumo

| #   | Falha                                                                                           | Local       | Tailnet     | Publicado     | Fechar custa       |
| --- | ----------------------------------------------------------------------------------------------- | ----------- | ----------- | ------------- | ------------------ |
| 1   | [Login sem limite de tentativas](#1-login-sem-limite-de-tentativas)                             | Baixa       | Baixa       | Alta          | pequeno            |
| 2   | [Sessão de 30 dias sem revogação](#2-sessão-de-30-dias-sem-revogação)                           | Baixa       | Baixa       | Média         | médio              |
| 3   | [Cookie sem `Secure`, tráfego sem TLS](#3-cookie-sem-secure-tráfego-sem-tls)                    | Informativo | Informativo | Alta          | configuração       |
| 4   | [Sem cabeçalhos de segurança](#4-sem-cabeçalhos-de-segurança)                                   | Informativo | Informativo | Média         | pequeno            |
| 5   | [Servidores de desenvolvimento em uso](#5-servidores-de-desenvolvimento-em-uso)                 | Informativo | Baixa       | Alta          | configuração       |
| 6   | [Senha: sem troca pela tela, sem segundo fator](#6-senha-sem-troca-pela-tela-sem-segundo-fator) | Baixa       | Baixa       | Média         | médio              |
| 7   | [CSRF sem token próprio](#7-csrf-sem-token-próprio)                                             | Informativo | Informativo | Baixa         | médio, dispensável |
| 8   | [Firewall do Windows libera o `node.exe`](#8-firewall-do-windows-libera-o-nodeexe)              | Baixa       | Baixa       | Não se aplica | configuração       |
| 9   | [A suíte de testes roda como superusuário](#9-a-suíte-de-testes-roda-como-superusuário)         | Baixa       | Baixa       | Baixa         | médio              |
| 10  | [`agenda_api` conecta a outros bancos](#10-agenda_api-conecta-a-outros-bancos)                  | Informativo | Informativo | Informativo   | configuração       |

Na Tailnet, só os itens 3, 5 e 8 mudam de leitura; os outros valem como no
Local, com o celular entre os aparelhos que alcançam a Agenda.

## Detalhes

### 1. Login sem limite de tentativas

`POST /login` ([registrarRotas.ts](../api/src/rotas/registrarRotas.ts)) aceita
tentativas sem parar: não há limite por IP nem por e-mail, bloqueio ou
atraso progressivo. Cada tentativa custa um bcrypt de 12 rounds, perto de um
quarto de segundo de CPU no único thread do Node.

- **Local, Baixa.** Só um processo desta máquina alcança a rota. Para chegar
  nela, quem ataca já está dentro da sua conta do Windows, e aí tem coisa
  melhor para ler do que adivinhar a senha.
- **Publicado, Alta.** Força bruta e *credential stuffing* ilimitados: só a
  força da senha protege. O custo do bcrypt vira negação de serviço barata:
  poucas requisições por segundo travam a API.
- **Fechar:** `express-rate-limit` por IP e por e-mail só nessa rota, ou
  atraso crescente a cada falha, com teste no controlador. Pequeno.

### 2. Sessão de 30 dias sem revogação

O token é um JWT HS256 com validade de 30 dias (`JWT_EXPIRACAO` e
`COOKIE_MAX_AGE_MS`, design §7), sem renovação, sem `jti` e sem lista de
revogação. `POST /logout` só apaga o cookie
([GestorCookie.ts](../api/src/infraestrutura/GestorCookie.ts)): um token
copiado antes do "Sair" continua valendo até expirar. As únicas revogações
hoje: `ativo = false` no banco, que vale no próximo request
([AutenticacaoMiddleware.ts](../api/src/infraestrutura/AutenticacaoMiddleware.ts)),
e trocar o `JWT_SECRET`, que derruba todas as sessões.

- **Local, Baixa.** O cookie só sai do Chrome por malware ou pelo perfil
  sincronizado. Se isso acontecer, trocar o `JWT_SECRET` é o botão de pânico.
- **Publicado, Média.** Um token roubado (rede sem TLS, item 3, ou um XSS que
  hoje não existe) vale um mês inteiro, e o usuário não tem como encerrá-lo.
- **Fechar:** `jti` no token e uma tabela de tokens revogados, ou um "sessões
  válidas desde" por usuário, conferido a cada request; ou trocar o JWT por
  sessão no banco. Expiração curta com renovação completa o quadro. Médio.

### 3. Cookie sem `Secure`, tráfego sem TLS

A API fala HTTP e o cookie vai com `COOKIE_SECURE=false`.

- **Local, Informativo.** É o certo: não há TLS no loopback e o tráfego não
  sai da máquina.
- **Tailnet, Informativo.** Entre o celular e o PC, o tráfego vai cifrado
  pelo WireGuard do Tailscale; o HTTP em claro fica dentro de cada aparelho
  (o navegador até o túnel, no celular; o `serve` até o loopback, no PC). O
  `--https` do `serve` é opção documentada no README, sem mudar o código.
- **Publicado, Alta.** Senha e cookie passam em claro pela rede.
- **Fechar:** HTTPS na frente (proxy reverso com certificado) e
  `COOKIE_SECURE=true`; o [`.env.production.example`](../api/.env.production.example)
  já traz. Configuração, não código.

### 4. Sem cabeçalhos de segurança

A API não usa `helmet` nem equivalente: sem `Content-Security-Policy`,
`Strict-Transport-Security`, `X-Frame-Options` ou `X-Content-Type-Options`.

- **Local, Informativo.** A API só responde JSON, e o app só é aberto por URL
  digitada ou pelo atalho.
- **Publicado, Média.** A tela de login poderia ser enquadrada em um iframe
  (clickjacking); sem CSP, um XSS futuro teria caminho livre.
- **Fechar:** `helmet` num `app.use`, com teste dos cabeçalhos. Pequeno. O
  app precisaria dos mesmos cabeçalhos no servidor estático (item 5).

### 5. Servidores de desenvolvimento em uso

O atalho sobe a API com `tsx watch` e o app com o servidor de
desenvolvimento do Vite ([iniciar.ps1](../atalho/iniciar.ps1)).

- **Local, Informativo.** É o desenho ("um usuário, nesta máquina, por
  `pnpm dev`", [CLAUDE.md](../CLAUDE.md)).
- **Tailnet, Baixa.** O Vite e o `tsx watch` ficam alcançáveis pelos
  aparelhos da sua tailnet, e só por eles: o `serve` publica só as portas
  4710 e 4711. Quem chega vê o código-fonte do app, como no PC; o Vite só
  atende os nomes de `HOSTS_PERMITIDOS` e, por padrão, recusa servir os
  `.env`. Compartilhar o PC com outra conta do Tailscale a poria aqui
  também.
- **Publicado, Alta.** Servidor de desenvolvimento nunca vai para a rede: o
  Vite serve o código-fonte, o HMR e o `/@fs/`, e o `tsx watch` recarrega ao
  tocar em arquivo.
- **Fechar:** `pnpm build` e `pnpm start` na API; `vite build` servido por um
  servidor estático com TLS. Configuração.

### 6. Senha: sem troca pela tela, sem segundo fator

O usuário nasce por `pnpm usuario:criar`
([criar-usuario.cjs](../api/scripts/criar-usuario.cjs)) com senha de 8 a 1024
caracteres e nenhuma outra regra. Trocar a senha é `pnpm senha:gerar` mais um
`update` por SQL. Não há conferência contra senhas vazadas nem segundo fator.

- **Local, Baixa.** Uma senha longa resolve, e quem troca é você, por SQL.
- **Publicado, Média.** Sem troca pela tela, um vazamento não tem resposta
  rápida; sem segundo fator, a senha é a única barreira (ver item 1).
- **Fechar:** rota e tela de troca de senha, com E2E (médio); segundo fator
  (grande).

### 7. CSRF sem token próprio

A defesa contra requisição forjada de outro site é o conjunto: cookie
`SameSite=strict` (não vai em requisição vinda de outro site), API que só
aceita corpo JSON (`express.json`) e CORS que só libera o `ORIGIN` do app.
Não há token CSRF.

- **Local, Informativo.** Outro site no seu Chrome não consegue mandar o
  cookie para a API.
- **Publicado, Baixa.** O conjunto acima segura; um token sincronizado ou um
  cabeçalho obrigatório seria a defesa formal.
- **Fechar:** médio, e dispensável enquanto o `strict` ficar.

### 8. Firewall do Windows libera o `node.exe`

Em 18/10/2026 o Firewall do Windows tinha regras de entrada "Permitir" para
`node.exe` nos perfis Privado e Público. Com a API e o app em `127.0.0.1`,
elas não alcançam a Agenda; mas qualquer outro servidor Node desta máquina,
inclusive `pnpm dev:rede`, fica aberto à rede em que o computador estiver.

- **Local, Baixa.** Não é do repositório: é desta máquina.
- **Tailnet, Baixa.** O mesmo do Local: o `node.exe` continua no loopback, e
  quem atende na tailnet é o Tailscale, não o Node. Um `pnpm dev:rede`, que
  escuta em todas as interfaces, ficaria aberto também à tailnet, além do
  Wi-Fi.
- **Publicado, Não se aplica.**
- **Fechar:** remover as regras em "Firewall do Windows Defender com Segurança
  Avançada", ou `Remove-NetFirewallRule -DisplayName 'node.exe'` como
  administrador. O Windows pergunta de novo quando um programa escutar fora
  do loopback. Configuração.

### 9. A suíte de testes roda como superusuário

O `.env.test` usa o superusuário, porque a suíte apaga e recria o banco de
teste e cria schemas. A API de uso real roda como `agenda_api`, só DML
([papel-api.sql](../api/sql/papel-api.sql)). Uma permissão que falte (uma
tabela criada fora do migrador, ou o migrador rodando com outro superusuário
sem refazer os *default privileges*) só apareceria em uso real, não nos
testes.

- **Local, Baixa.** Os *default privileges* cobrem o que o migrador cria;
  rodar o `papel-api.sql` de novo refaz os direitos.
- **Publicado, Baixa.** O mesmo.
- **Fechar:** um teste que suba a API com o papel de DML contra o banco de
  teste e passe pelas rotas. Médio.

### 10. `agenda_api` conecta a outros bancos

O Postgres dá `CONNECT` em todo banco ao `PUBLIC`, então o papel da API
consegue abrir conexão com outro banco do servidor; sem direito nenhum nas
tabelas de lá.

- **Local e Publicado, Informativo.**
- **Fechar:** `revoke connect on database <outro> from public` em cada
  banco que deva ficar fechado. Configuração do servidor.

## O que já foi fechado (18 e 19/10/2026)

- API e app passaram a escutar só em `127.0.0.1`
  ([index.ts](../api/src/index.ts), [vite.config.ts](../app/vite.config.ts)).
  Antes, os dois escutavam em todas as interfaces e, com o item 8, a rede
  local alcançava o `/login` e o código-fonte do app.
- Cookie com `SameSite=strict` (era `lax`).
- `POST /usuarios` e `DELETE /usuarios/:id` removidas: qualquer sessão podia
  criar contas e apagar a sua. O usuário nasce só por `pnpm usuario:criar`.
- `shadcn` (CLI) saiu de `dependencies`: carregava um `braces` vulnerável que
  nunca ia para o navegador.
- Os logs de erro redigem `titulo` e `descricao`
  ([LoggerWinston.ts](../api/src/infraestrutura/LoggerWinston.ts)), além de
  senha, token e afins.
- A API conecta ao banco como `agenda_api`, só DML, em vez do superusuário;
  as migrações usam `DB_MIGRACAO_USER` / `DB_MIGRACAO_PASSWORD`
  ([migrar.cjs](../api/scripts/migrar.cjs)).

## O que foi conferido e está bem

- Senha com bcrypt (12 rounds) e pimenta HMAC; a conferência leva o mesmo
  tempo para e-mail inexistente; uma única mensagem para os três desfechos.
- JWT HS256 com segredo de 64 bytes, `issuer`, `audience` e `sub`; cookie
  `httpOnly`; o token nunca vai no corpo da resposta.
- O usuário é reconferido no banco a cada request: desativar vale na hora.
- Dono conferido em toda consulta: tarefa, categoria, alteração ou
  preferência de outro usuário responde 404.
- Entrada validada com zod; SQL sempre parametrizado (regra do Semgrep).
- `?volta=` do login só aceita caminho interno; nenhum `innerHTML` ou
  `dangerouslySetInnerHTML` no app.
- Respostas 5xx sem *stack* nem detalhe interno.
- `.env` nunca entrou no git; repositório privado; segredos gerados, com
  tamanho adequado e diferentes entre desenvolvimento e teste.
- `pg_hba.conf` só aceita loopback.
- `pnpm audit --prod` sem vulnerabilidade conhecida nos dois pacotes
  (20/10/2026).

## Fora deste relatório

- Backup do banco é disponibilidade, não segurança: está em
  [mudancas-sem-plano/01-backup-do-banco.md](mudancas-sem-plano/01-backup-do-banco.md).
- Vários usuários com perfis de acesso: fora do escopo do sistema
  (design §7).

## Como manter

- Rode `pnpm audit --prod` em `api/` e em `app/` de tempos em tempos e ao
  atualizar dependências.
- Ao mudar `.env`, papel do banco, rotas de autenticação ou o atalho, releia
  os itens que citam o que mudou e atualize este arquivo.
