# Handoff — Fase 01b (vagas)

Status: **completa** (com a revisão aplicada).

## O que ficou pronto

O `playwright.config.ts` lê as portas do `api/.env.test`, e `pnpm db:recriar:teste`
apaga e cria de novo o banco de testes com salvaguardas. Duas cópias do
repositório (a principal e uma worktree com outro banco e outras portas) rodaram
as duas suítes ao mesmo tempo, sem uma atrapalhar a outra.

## Contratos para a próxima fase

- **Chave nova:** `PORTA_APP_TESTE` no `api/.env.test` (padrão 4173). `PORT` já
  era a porta da API de teste (padrão 4001). Sem arquivo ou sem chave valem os
  padrões. O `playwright.config.ts` lê só essas duas chaves (`parseEnv` do
  `node:util`); elas alimentam `webServer`, `baseURL` e `VITE_API_URL`.
- O `ORIGIN` do `.env.test` precisa conter `http://localhost:<PORTA_APP_TESTE>`.
- O `validarEnv` não precisou mudar: o schema zod descarta chaves
  desconhecidas (confirmado na prova: a API subiu com a chave nova).
- **`pnpm -C api db:recriar:teste`**: `drop database ... with (force)` e
  `create database`, conectado ao banco `postgres`, com o identificador citado
  (`escapeIdentifier`). Não migra (o `db:seed` de cada suíte migra). Exporta
  `recriarBancoTeste(variaveis, { arquivosEnvDevelopment? })` e
  `envDevelopmentDaPrincipal(diretorio)`. Salvaguardas, todas com teste:
  - `ENVIRONMENT` diferente de `test`;
  - `DB_NAME` fora de `[a-z0-9_]` (a mensagem cita o identificador);
  - `DB_NAME` igual ao de **qualquer** `.env.development` da lista: o local e o
    da worktree principal (achada por `git rev-parse --path-format=absolute
    --git-common-dir`; o pai dele é a raiz da principal). Se o git falhar ou o
    arquivo não existir, aquela comparação é pulada.
  O usuário do `.env.test` precisa poder criar bancos.
- Rodar as suítes juntas é proibido **por cópia**, não globalmente.

## Receita da vaga

**Honestidade:** a receita foi provada em `C:\Users\ronal\AppData\Local\Temp\vp`
(caminho curto), **não** em `../agenda-vagas/N`. **Rode os cinco comandos de
verificação na primeira vaga antes de despachar uma fase.** Pela conta o caminho
real cabe: a base da vaga (~79 caracteres) com o caminho mais fundo do
repositório dá ~170, e o binário nativo mais fundo do `node_modules` dá ~226,
os dois abaixo de 260. A falha que vi veio da base de ~190 do scratchpad.

Rode na worktree principal. `N` é o número da vaga; o par de portas é API
`4001+10N` e app `4173+10N` (vaga 1: 4011/4183; vaga 2: 4021/4193; vaga 3:
4031/4203), como na tabela Vagas do `ESTADO.md`.

```bash
N=1; V=../agenda-vagas/$N
PA=$((4001 + 10*N)); PW=$((4173 + 10*N))
# 1. worktree (o branch da fase só nasce ao lançar: git switch -c fase/NN-nome main)
git worktree add --detach "$V" main

# 2. .env.test da vaga, sem exibir o original (nunca copie o .env.development).
#    O /^PORTA_APP_TESTE=/d evita duplicar se o principal já tiver a chave.
sed -e "s/^DB_NAME=\(.*\)$/DB_NAME=\1_$N/" \
    -e "s/^PORT=.*/PORT=$PA/" \
    -e "s#^ORIGIN=.*#ORIGIN=http://localhost:$PW#" \
    -e "/^PORTA_APP_TESTE=/d" \
    api/.env.test > "$V/api/.env.test"
printf 'PORTA_APP_TESTE=%s\n' "$PW" >> "$V/api/.env.test"

# 2b. verificação que não exibe nada; aborta se algo falhar
for padrao in "^DB_NAME=.*_$N\$" "^PORT=$PA\$" \
              "^ORIGIN=http://localhost:$PW\$" "^PORTA_APP_TESTE=$PW\$"; do
  grep -q "$padrao" "$V/api/.env.test" || { echo "env.test da vaga errado: $padrao"; exit 1; }
done

# 3. instalação e banco
pnpm -C "$V/api" install --frozen-lockfile
pnpm -C "$V/app" install --frozen-lockfile
pnpm -C "$V/api" db:recriar:teste
```

**Desmontar a vaga** (banco e worktree). Rode na raiz da principal. O
`git worktree remove` só roda se o `drop` der certo (`&&`), para não deixar banco
órfão. Não exibe nada:

```bash
N=1; V=../agenda-vagas/$N   # ajuste se a vaga mudar de lugar
(cd api && node -e '
const d=require("dotenv"),{Client}=require("pg");
const v=d.config({path:process.argv[1],quiet:true,processEnv:{}}).parsed;
if(!/_[0-9]+$/.test(v.DB_NAME)) throw new Error("nome inesperado");
(async()=>{const c=new Client({database:"postgres",host:v.DB_HOST,port:+v.DB_PORT,user:v.DB_USER,password:v.DB_PASSWORD});
await c.connect();await c.query(`drop database if exists ${c.escapeIdentifier(v.DB_NAME)} with (force)`);await c.end()})()
' "../$V/api/.env.test") && git worktree remove --force "$V"
```

Esse `node -e` não tem a guarda do script; a conferência `_[0-9]+$` é a dele. A
guarda do `db:recriar:teste` compara o `DB_NAME` também com o
`api/.env.development` da worktree principal, então protege o banco de
desenvolvimento mesmo dentro da vaga, onde o arquivo local não existe.

## TDD

- ENVIRONMENT diferente de `test` recusa: a função vazia resolvia em vez de rejeitar.
- DB_NAME igual ao de desenvolvimento recusa: idem.
- Nome fora de `[a-z0-9_]` recusa e cita o identificador: idem.
- Recria de fato (tabela some, banco volta vazio): o banco nem existia depois da chamada.
- Mutação: removi cada guarda e o `drop` e o `create` do script; cada teste
  correspondente falhou. A mutação da guarda de nome **não** falhava (o `pg`
  rejeitava o SQL malformado e a mensagem citava o texto), então reforcei a
  asserção para exigir a mensagem `Recusado ... [a-z0-9_] ...`; depois falhou.
- **Revisão:** `envDevelopmentDaPrincipal` não existia (`is not a function`); um
  `DB_NAME` igual ao do segundo arquivo da lista passava (resolvia em vez de
  rejeitar); o nome `0_spec_recriar_<DB_NAME>` (começa com dígito) falhava no
  `create` por falta de aspas. Mutações: checar só o primeiro arquivo, tirar o
  `escapeIdentifier` e usar `comum` em vez do pai dele; cada uma derrubou
  exatamente o teste correspondente. O teste do resolvedor monta um repositório
  git temporário com uma worktree e confere o resultado de dentro dela (não
  depende de onde o spec roda); outro cobre `undefined` fora de repositório git.
  Os testes de banco têm tempo-limite de 30 s.
- **Ligação da guarda padrão:** o teste "por padrão, dentro de uma vaga, recusa
  o DB_NAME do .env.development da principal" chama a função sem
  `arquivosEnvDevelopment`, com `raizApi` = `vaga/api` (opção nova; o padrão é a
  pasta `api/` do script) e host inalcançável como rede de segurança. Vermelho:
  com a opção ignorada, falhou com `ECONNREFUSED 127.0.0.1:1` em vez da recusa.
  Mutação: tirar `envDevelopmentDaPrincipal` da lista padrão derruba o teste.
  Cada teste que monta repositório usa um `mkdtemp` próprio (com o diretório
  fixo, o segundo `git commit` falhava por "nothing to commit").

## Decisões

- Ordem das guardas: ENVIRONMENT, nome, banco de desenvolvimento. O nome é
  validado antes de qualquer SQL.
- A opção do script é a lista `arquivosEnvDevelopment`; o padrão é o local e o
  da principal.
- `with (force)` no drop, para o banco cair mesmo com conexão aberta (PG 13+).
- A função recebe um objeto de variáveis (e não o nome do arquivo, como o
  `migrar`), porque o spec passa variáveis próprias; o CLI carrega o
  `.env.test` e chama a função.
- Mudei só o necessário no `playwright.config.ts`; o bloco `use` do projeto
  `chromium` ficou como estava.

## Pendente

Nada.

## Números (tempos de parede, comando inteiro com o start do pnpm)

| Suíte | Sozinha (principal) | Sozinha (vaga) | Em paralelo (principal / vaga) |
|---|---|---|---|
| `app test:e2e` | 15 s | 17 s | 14 s / 16 s |
| `api test` | 13 s | 15 s | 16 s / 16 s |

As suítes ainda são pequenas, então o paralelismo quase não pesou. Reavalie
quando houver dezenas de E2E. Instalação na vaga: ~8 s (api) e ~17 s (app) com o
cache do pnpm quente. `check:static` na principal: 55 s. Depois da revisão:
`check:static` passa e `api test` dá 120 testes.

## Surpresas

- **Caminho longo no Windows.** O contrato mandava a worktree no scratchpad
  (base de ~190 caracteres). Quebrou: `git worktree add` falhou com "Filename
  too long", e mesmo criada o Node não resolveu módulos profundos (`spawn
  esbuild.exe ENOENT` no E2E, `#module-evaluator` no Vitest), pois o caminho
  passa de 260. `subst` não ajuda (o `realpath` volta ao caminho longo). A prova
  rodou em `Temp\vp`. Remover a worktree longa também falhou; `rmdir /s /q
  "\\?\..."` do `cmd` resolveu. Nada sobrou (`git worktree list` só com a
  principal; sem banco `_prova` nem `_spec_recriar`).
- O teste do resolvedor fora de repositório usa `GIT_CEILING_DIRECTORIES`, para não depender das pastas acima do temp.
- O usuário do `.env.test` é superusuário no servidor e o `drop` usa `force`:
  por isso a guarda contra o banco de desenvolvimento olha também a principal.
- Os arquivos do repositório estão em CRLF; as edições preservaram isso (o spec
  novo está em LF, como foi criado).
- Os cinco comandos de verificação passaram na principal (portas 4001/4173, sem
  `PORTA_APP_TESTE`). O banco de desenvolvimento não foi tocado.
