# Agenda

Uma agenda pessoal no molde do Google Agenda, só com **tarefas**, e com um
número sempre à vista: a **produtividade** do período que você está olhando.
Você vê o dia, a semana ou o mês; cria uma tarefa clicando num horário ou no
botão **Criar**; marca como concluída, edita, arrasta para outro dia ou
horário e exclui; repete tarefas (todo dia, nos dias úteis, toda semana, todo
mês, todo ano, ou uma regra sua); e desfaz a última exclusão, movimentação ou
conclusão pelo aviso que aparece no canto da tela. Cada tarefa tem um peso de
1 a 10, e a produtividade mostra quanto do peso do período você já concluiu.
Roda nesta máquina, para um usuário só, em português e no tema claro ou
escuro do sistema.

## Como subir

### Uma vez só

Os bancos e os arquivos `.env` você já criou antes da construção. Confira
duas coisas e crie o seu usuário:

1. Em `api/.env.development`, para a sessão durar 30 dias sem pedir login de
   novo: `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000` (vale o mais
   curto dos dois; o modelo `api/.env.development.example` já vem assim). O
   `PORT` é `4711` e o `ORIGIN` precisa conter `http://localhost:4710`.
2. Em `app/.env.development`, as linhas `VITE_API_URL=http://localhost:4711`
   (sem ela, o app não acha a API) e `PORTA=4710`.

   4710 (app) e 4711 (API) são as portas desta agenda, fora das usuais para
   não colidir com outros projetos. Para trocar, mude nos dois arquivos.
3. Aplique o schema e crie o seu usuário, dentro de `api/`:

   ```powershell
   pnpm db:migrar
   pnpm usuario:criar "Seu Nome" "voce@exemplo.com" "sua-senha"
   ```

   O `usuario:criar` roda **uma vez só**: não há tela de cadastro, e esse é o
   e-mail e a senha (8 caracteres ou mais) do login. Rodar de novo com o
   mesmo e-mail é recusado.

   A senha digitada nesse comando fica no histórico do terminal. No
   PowerShell, ele é o arquivo de `(Get-PSReadLineOption).HistorySavePath`:
   abra-o depois e apague a linha do `usuario:criar`.

### Pelo atalho

Uma vez, na raiz do repositório (e de novo se mover o repositório de pasta):

```powershell
powershell -ExecutionPolicy Bypass -File atalho\criar-atalho.ps1
```

Isso cria o atalho **Agenda** na Área de Trabalho e no Menu Iniciar. Sem
janela nenhuma, ele aplica as migrações novas, sobe a API e o app e, em uns
5 s, abre a agenda no Chrome, no perfil `Default` (para outro, troque
`$perfilChrome` em `atalho/iniciar.ps1`): numa aba da janela que já estiver
aberta, ou numa janela nova se o Chrome estiver fechado.

- **Já no ar:** o atalho não sobe nada de novo, só abre a agenda no Chrome.
  Um segundo clique enquanto ela ainda sobe não faz nada; o primeiro abre o
  Chrome.
- **Até quando:** a API e o app ficam no ar em segundo plano até você sair da
  sessão do Windows ou reiniciar.
- **Erros e saída:** se algo falhar, uma caixa de mensagem mostra o fim do log.
  A saída de cada servidor fica em `atalho/logs/` (`api.log`, `app.log`),
  refeita a cada vez que ele sobe.

### No dia a dia, sem o atalho

Em dois terminais:

```powershell
# terminal 1, dentro de api/
pnpm db:migrar   # aplica as migrações novas, se houver ("Nada a aplicar" se não)
pnpm dev         # a API, na porta 4711

# terminal 2, dentro de app/
pnpm dev         # o app, na porta 4710
```

Abra **http://localhost:4710** e entre com o e-mail e a senha do seu usuário.
A agenda abre na semana de hoje. O endereço acompanha a visão e a data
(`/semana/2026/10/6`, `/mes/2026/10/6`, `/dia/2026/10/6`), então dá para
guardar nos favoritos e usar o voltar do navegador.

O `pnpm dev` usa o banco de `api/.env.development`: é a sua agenda de verdade.
Os testes usam outro banco (`api/.env.test`) e outras portas (4001 e 4173), e
podem rodar com a agenda aberta.

### O que dá para fazer

- **Criar:** clique num horário vazio (Dia e Semana), na faixa "dia inteiro",
  num dia do Mês ou em **Criar**. O popover pede título, data, hora (ou dia
  inteiro), peso e descrição; **Mais opções** abre a página completa, com a
  repetição.
- **Ver e concluir:** clique numa tarefa para ver os detalhes, marcar como
  concluída (ou desmarcar), editar ou excluir. A concluída fica riscada; a
  atrasada continua no dia dela.
- **Arrastar:** no Dia e na Semana, muda o dia e a hora em passos de 15 min
  (para a faixa "dia inteiro", tira a hora); no Mês, muda o dia. Esc cancela.
- **Repetir:** na página da tarefa, os atalhos do Google ("Diariamente",
  "Semanal: cada terça-feira", "Todos os dias úteis (segunda a sexta-feira)"…)
  ou **Personalizar…**. Mudar, mover ou excluir uma tarefa repetida pergunta:
  **Esta tarefa**, **Esta e as seguintes** ou **Todas as tarefas**. "Esta e
  as seguintes" a partir de uma data no passado não apaga o que você já
  concluiu.
- **Desfazer:** depois de excluir, mover, concluir ou desmarcar, o aviso no
  canto inferior esquerdo oferece **Desfazer** por 8 segundos. Só a última
  alteração pode ser desfeita.

## A produtividade

Cada tarefa vale **pontos**: o peso dela, de 1 a 10 (5 se você não mudar). A
produtividade de um período é **quantos pontos você concluiu, dividido pelos
pontos que contam** no período.

- **Contam** as tarefas de hoje para trás, concluídas ou não, e as futuras que
  você **já concluiu**. Uma tarefa futura ainda pendente não conta: ela não
  derruba a sua produtividade antes do dia dela.
- Uma tarefa atrasada que você conclui depois conta normalmente no dia dela.
  Por isso a produtividade de uma semana passada sobe quando você limpa as
  pendências dela.
- O período é o da visão: o dia, a semana (de domingo a sábado) ou o mês (só
  os dias do mês; os dos meses vizinhos que aparecem na grade não entram). Na
  barra lateral, o painel **Produtividade** tem uma calculadora para qualquer
  período (de / até).
- O número é arredondado **para baixo**: 100% só quando tudo o que conta está
  concluído. Sem nada que conte, aparece **"—"**.
- O % aparece no cabeçalho, ao lado do título, no painel da barra lateral (com
  os pontos: "18 de 23 pontos") e, discreto, em cada dia das grades até hoje.

**Exemplo.** Semana de 04 a 10/10/2026, hoje é terça, 06/10:

| Dia | Tarefa | Peso | Situação | Conta? |
|---|---|---|---|---|
| dom 04 | A | 5 | concluída | sim |
| seg 05 | B | 3 | pendente (atrasada) | sim |
| ter 06 | C | 8 | concluída | sim |
| ter 06 | D | 2 | pendente | sim |
| qua 07 | E | 5 | concluída (adiantada) | sim |
| qui 08 | F | 10 | pendente | não (futura) |

Concluídas 5 + 8 + 5 = 18 pontos; contam 5 + 3 + 8 + 2 + 5 = 23 pontos;
18 ÷ 23 = 78,26%, e a tela mostra **78%**.

## O que fica de fora

De propósito: vários calendários, eventos, feriados, pesquisa, atalhos de
teclado, tela de configurações (a semana começa no domingo, o relógio é de
24 h, o idioma é pt-BR) e celular (a tela pede pelo menos 1280 px de largura).
Sem marca do Google: o ícone e o nome são "Agenda", e a fonte é Roboto.

**Backlog** (sem data; cada item vira uma fase nova): eventos com duração;
pesquisa; atalhos de teclado; tela de configurações (primeiro dia da semana,
ocultar concluídas, tema manual); celular e layout responsivo; lembretes e
notificações; histórico da produtividade em gráfico; importar as tarefas do
Google Tasks; subtarefas; build de produção e subir sozinha no logon; visões
Ano, Programação e N dias.

**Limites conhecidos** (registrados no plano, sem conserto por enquanto):
fechar a aba ou recarregar a página de edição com mudança não salva não
pergunta antes; se a rede do Windows trocar enquanto o app carrega, a página
pode ficar em branco (recarregue); uma falha ao carregar as tarefas não
mostra aviso, a grade só fica vazia.

O comportamento completo está em [docs/design.md](docs/design.md).

---

# Desenvolvimento

Monorepo em TypeScript com dois pacotes:

- `api/` — backend Node.js + Express + PostgreSQL (`pg`), validação com zod, testes
  com Vitest e análise estática (ESLint, type-coverage, dependency-cruiser, Semgrep).
- `app/` — frontend React + Vite + Tailwind CSS v4 + shadcn/ui, em Feature-Sliced Design,
  com testes E2E no Playwright.

Convenções compartilhadas: identificadores e nomes de arquivo em português, TypeScript
estrito e `pnpm` como gerenciador de pacotes. Cada pacote tem seu próprio `CLAUDE.md`
(`api/CLAUDE.md`, `app/CLAUDE.md`) com a stack, os comandos e as skills daquele contexto.

## Pré-requisitos

- **Node.js** (LTS recente) e **pnpm**.
- **PostgreSQL** acessível (local ou remoto) — a API não sobe sem banco.
- **Semgrep** no `PATH`, apenas para `pnpm check:static` da API (opcional para desenvolver).

As dependências dos dois pacotes já foram instaladas pelo inicializador. O banco de dados, os arquivos `.env` e o schema **não** são criados por ele: são os passos manuais descritos a seguir.

## 1. Configurar e subir a API

Dentro de `api/`:

1. **Variáveis de ambiente.** Copie o modelo de desenvolvimento e preencha com os seus valores:

   ```bash
   cp .env.development.example .env.development
   ```

   Ajuste `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `ORIGIN` (a origem do
   front, `http://localhost:4710`) e `PORT` (4711 em desenvolvimento). Mantenha `ENVIRONMENT=development` para
   desenvolvimento. O comando `pnpm dev` seleciona esse arquivo com
   `ENV_FILE=.env.development`.

   > As variáveis de autenticação (`JWT_SECRET`, `PEPPER`, `JWT_EXPIRACAO` etc.) são
   > obrigatórias: a API não sobe sem elas. Gere o segredo com `pnpm jwt:gerar` e cole a
   > linha `JWT_SECRET=...` no arquivo. Para a sessão de 30 dias da Agenda, use
   > `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000`.

2. **Banco e schema.** Crie o banco no PostgreSQL. O schema vem de migrações
   numeradas em [api/sql/migracoes/](api/sql/migracoes/) (`NNN-nome.sql`), aplicadas por:

   ```bash
   pnpm db:migrar
   ```

   O comando aplica, em ordem, as migrações ainda não aplicadas e as registra na tabela
   `migracao` (nome, hash sha256, data). Uma migração já aplicada **não pode mudar**: o
   comando reprova citando o arquivo. Mudança de schema é uma migração nova. Um banco que
   já tinha a tabela `usuario` (do antigo `criar-tabelas.sql`) tem a `001` registrada sem
   ser reexecutada.

3. **Subir a API:**

   ```bash
   pnpm dev
   ```

## 2. Configurar e subir o App

Dentro de `app/`:

```bash
pnpm dev
```

O app consome a API e tem porta fixa: crie `app/.env.development` com:

```bash
VITE_API_URL=http://localhost:4711
PORTA=4710
```

(consumida por `src/shared/api/RequisicaoService.ts`). Garanta que essa origem do front
esteja listada em `ORIGIN` no `.env.development` da API (CORS).

## 3. Testes da API (banco separado e descartável)

Os testes da API e os testes E2E usam `api/.env.test` e o mesmo banco exclusivo,
separado dos bancos de desenvolvimento e produção. O seed limpa e repovoa as
tabelas desse banco. Por compartilharem a massa, as duas suítes não devem ser
executadas simultaneamente **na mesma cópia do repositório**. Outra cópia (uma
worktree do git, com outro banco e outras portas) roda as suas ao mesmo tempo;
veja "Uma segunda cópia" abaixo.

1. Copie o modelo de testes e preencha as credenciais de um banco
   **exclusivo/descartável** — **nunca** reutilize um banco de desenvolvimento,
   produção ou qualquer banco com dados reais:

   ```bash
   cp .env.test.example .env.test
   ```

   Mantenha `ENVIRONMENT=test`. O comando `pnpm test` seleciona esse arquivo com
   `ENV_FILE=.env.test`, enquanto o script de seed o carrega diretamente.

   Use `PORT=4001` (a API de testes; a de desenvolvimento usa 4000) e
   `PORTA_APP_TESTE=4173` (o app de testes, lida pelo Playwright). Assim os testes
   rodam com a sua agenda aberta. O `ORIGIN` precisa conter a porta do app de
   teste. Sem `PORTA_APP_TESTE`, vale 4173.

2. Aplique as migrações nesse banco com `pnpm db:migrar:teste` (o `pnpm db:seed` também
   aplica as pendentes antes de popular).

3. Rode a suíte:

   ```bash
   pnpm test
   ```

   O seed só roda quando o `.env.test` declara `ENVIRONMENT=test`; ele recusa
   qualquer outro valor como salvaguarda.

Para apagar e criar de novo o banco de testes (vazio; o `db:seed` de cada suíte
aplica as migrações), use `pnpm db:recriar:teste` em `api/`. Ele recusa
`ENVIRONMENT` diferente de `test`, um `DB_NAME` igual ao do `.env.development`
(o local e também o da worktree principal, que existe mesmo quando a cópia não tem
o seu) e nomes fora de `[a-z0-9_]`. O usuário do `.env.test` precisa poder criar bancos.

### Uma segunda cópia (worktree) em paralelo

Cada cópia do repositório precisa do seu `api/.env.test`, com `DB_NAME`, `PORT`,
`PORTA_APP_TESTE` e `ORIGIN` próprios (o `ORIGIN` com a porta do app dela). A
cópia não tem `api/.env.development`: nunca copie esse arquivo para lá. Depois:

```bash
pnpm install --frozen-lockfile   # em api/ e em app/
pnpm -C api db:recriar:teste
```

Dentro de cada cópia vale a regra de não rodar as duas suítes juntas; entre
cópias, não há conflito.

## 4. Testes E2E

Os testes E2E ficam em `app/spec/` e usam Playwright. Eles reutilizam o banco e o
seed de testes da API descritos na seção anterior; não existe uma segunda massa
específica para E2E.

Com `api/.env.test` configurado e o schema aplicado, execute dentro de `app/`:

```bash
pnpm test:e2e
```

O Playwright lê do `api/.env.test` só as duas portas (`PORT` e `PORTA_APP_TESTE`,
padrão 4001 e 4173), inicia a API de testes na primeira, inicia o Vite em
`http://localhost:<PORTA_APP_TESTE>`, executa `api/package.json -> db:seed` como projeto de
preparação e somente depois libera os specs no Chromium. O projeto Chromium usa
um único worker porque os testes compartilham a mesma massa.

O `pnpm test:e2e` roda só o projeto `chromium` (fuso `America/Sao_Paulo`, locale `pt-BR`).
O projeto `prints` fica de fora: `pnpm prints` (em `app/`) gera PNG das telas, nos temas
escuro e claro, em `app/prints/` (ignorada pelo git).

Não rode `pnpm test` em `api/` e `pnpm test:e2e` em `app/` simultaneamente **na
mesma cópia**: ambos restauram e alteram o mesmo banco descartável. Em cópias
diferentes (outro `DB_NAME` e outras portas) podem rodar juntos. Para desenvolver os specs com
interface interativa, use `pnpm test:e2e:ui`; esse comando prepara a massa uma
vez antes de abrir a UI. Reinicie o comando quando precisar restaurá-la.

## Comandos por pacote

Consulte os detalhes em [api/CLAUDE.md](api/CLAUDE.md) e [app/CLAUDE.md](app/CLAUDE.md).

**api/** (dentro de `api/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` | Sobe a API em modo watch. |
| `pnpm build` / `pnpm start` | Compila o TypeScript / executa a build. |
| `pnpm db:migrar` / `pnpm db:migrar:teste` | Aplica as migrações pendentes no banco de `.env.development` / `.env.test`. |
| `pnpm usuario:criar "Nome" "email" "senha"` | Cria o usuário no banco de `.env.development` (uma vez só; não há cadastro na tela). |
| `pnpm db:seed` | Aplica as migrações pendentes, limpa e popula o banco exclusivo de `.env.test`. |
| `pnpm db:recriar:teste` | Apaga e cria de novo, vazio, o banco de `.env.test`. |
| `pnpm test` | Roda a suíte (Vitest) contra o banco separado do `.env.test`. |
| `pnpm check:static` | Roda toda a análise estática (requer Semgrep no `PATH`). |

**app/** (dentro de `app/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` / `pnpm dev:rede` | Servidor Vite (local / exposto na rede). |
| `pnpm build` | `tsc -b && vite build`. |
| `pnpm typecheck` / `pnpm lint` | Checagem de tipos / ESLint. |
| `pnpm test` / `pnpm test:e2e` | Prepara o banco compartilhado e roda os E2E no Chromium. |
| `pnpm test:e2e:ui` | Abre a interface interativa do Playwright. |
| `pnpm prints` | Gera PNG das telas (temas escuro e claro) em `app/prints/`. |
| `pnpm preview` | Serve a build de produção. |
