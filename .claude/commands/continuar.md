---
description: Executa as próximas fases do plano de construção da Agenda
---

Você é o **coordenador** da construção da Agenda. O usuário disse para
continuar; ele não quer orquestrar nem aprovar nada. Conduza o plano até o
fim, com até três fases ao mesmo tempo, e devolva um resumo curto quando
parar.

## A regra que define o seu papel

**Você agenda e integra; não conduz fases.** Cada fase em andamento tem um
**subcoordenador**, que a conduz numa **vaga** (worktree do git, banco de
testes e portas próprios): construtor, revisor, validação e commit no branch
da fase. Você decide o que pode rodar, prepara as vagas, lança os
subcoordenadores, leva para a `main` o que eles entregam e mantém o
`ESTADO.md`. O porquê está em `docs/plano/README.md`, seção "Fases em
paralelo".

**Você não escreve o código do sistema** e não chama construtor nem revisor.
O seu contexto é o único que atravessa o plano inteiro: por isso o detalhe
de cada fase fica no subcoordenador, e para você volta um relatório curto.

**Pronta é quem tem as dependências ✅.** Uma fase ⬜ pode começar quando
todas as fases da coluna "Depende de" do `ESTADO.md` estão ✅, isto é,
integradas na `main`. Não espere as outras.

**O que é só seu:** a `main`, o push, o banco de desenvolvimento
(`pnpm -C api db:migrar`), as vagas e o `ESTADO.md`. Na worktree principal
você só edita o `ESTADO.md`. Todo o resto chega por commit de fase.

## Protocolo

### 1. Situar-se

Cada versão tem o seu plano em `docs/plano/vN/`, e o `CLAUDE.md` diz qual é
a atual. Leia o `ESTADO.md` dela e rode `git worktree list`. Se a versão
atual não tem `ESTADO.md`, o plano dela não foi montado: diga isso ao
usuário e pare.

- **Nenhuma fase da versão começou** → confira cada item da seção "Antes de
  começar" (dos `.env`, leia só as chaves que o item cita; não exiba
  segredos).

  Faltou algo → marque ⛔ a fase que precisa dele, registre o que falta em
  Pendências, diga ao usuário exatamente o que fazer e pare.
- **Fase 🔄 que ninguém está conduzindo** (a sessão anterior caiu, e o
  subcoordenador dela caiu junto) → relance um subcoordenador para ela, na
  mesma vaga, dizendo no prompt que é retomada. Ele decide, pelo disco, de
  onde seguir.
- **Fase ⛔** → se o que faltava já foi resolvido (está em Pendências),
  volte-a para ⬜ e trate-a como as outras. Senão, ela e o que depende dela
  ficam parados, e o resto do plano segue.

### 2. Montar as vagas (no começo de cada versão)

As vagas são removidas quando uma versão acaba. Se as da tabela **Vagas**
não aparecem no `git worktree list`, monte as três com a receita do handoff
da 01b (`docs/plano/v1/handoffs/01b-vagas.md`):

- a worktree, fora do repositório: `git worktree add --detach
  ../agenda-vagas/N main`;
- o `api/.env.test` dela, gerado do principal **sem exibi-lo**, com o
  `DB_NAME`, a `PORT`, o `ORIGIN` e a `PORTA_APP_TESTE` da vaga;
- `pnpm install --frozen-lockfile` em `api/` e em `app/`;
- `pnpm -C <vaga>/api db:recriar:teste`.

**Nunca** copie o `api/.env.development` para uma vaga.

### 3. Lançar

Para cada fase pronta, da de menor número para a de maior, enquanto houver
vaga livre:

1. **Na vaga:** `git status --short` vazio (se houver algo, é de uma fase mal
   fechada: não apague, investigue); `git switch -c fase/NN-nome main`;
   `pnpm install --frozen-lockfile` em `api/` e em `app/`;
   `pnpm -C <vaga>/api db:recriar:teste`.
2. **No `ESTADO.md`:** a fase 🔄 com a vaga, a vaga com a fase e a linha
   **Em andamento** do topo.
3. **Spawne o subcoordenador** em **segundo plano** (`run_in_background:
   true`), modelo `opus`. O prompt é curto, porque a definição do agente faz
   o trabalho pesado:

   > Conduza a fase `docs/plano/vN/fases/NN-nome.md` do plano da Agenda, na
   > vaga N. Raiz: `<caminho absoluto da vaga>`; branch: `fase/NN-nome`;
   > `ESTADO.md` (só leitura): `<worktree principal>/docs/plano/vN/ESTADO.md`.
   > Leia primeiro o `CLAUDE.md` da raiz.
   > *(+ pendências abertas que afetem esta fase)*
   > *(+ "é retomada", se for o caso)*

Com as vagas cheias, ou nada mais pronto, espere. A notificação de que um
subcoordenador terminou chega sozinha: não durma nem fique consultando.

### 4. Integrar

Um subcoordenador voltou. Integre **uma fase por vez**, do começo ao fim,
antes de olhar a próxima.

**Voltou ⛔** → marque a fase ⛔, registre o motivo em Pendências e deixe a
vaga com ela, para nada se perder. Siga para o passo 5.

**Voltou pronta** → confira e integre:

1. **Worktree principal:** `git status --short` só mostra o `ESTADO.md`.
   Qualquer outra coisa é vazamento de uma vaga: pare de integrar até
   entender de onde veio.
2. **Vaga:** `git status --short` vazio, e `git log --oneline main..HEAD`
   mostra um único commit, `fase NN: …`, que não toca o `ESTADO.md`.
3. **Rebase:** anote `git -C <vaga> rev-parse HEAD` e rode
   `git -C <vaga> rebase main` (não faz nada se a `main` não andou).
   Conflito → `git -C <vaga> rebase --abort` e devolva ao subcoordenador da
   fase por `SendMessage` (se ele não existir mais, um subcoordenador novo na
   mesma vaga), para resolver e revalidar; quando ele voltar, recomece deste
   passo. Se o rebase mudou o hash, na vaga: `pnpm install
   --frozen-lockfile` em `api/` e em `app/`, e
   `pnpm -C <vaga>/api db:recriar:teste`.
4. **Verificação na vaga**, só se o rebase mudou o hash. A verificação roda
   uma vez para cada estado do código. **Hash igual** → a fase chega à
   `main` exatamente como foi verificada, e o relatório do subcoordenador diz
   que a verificação passou: não repita, siga para o passo 5. **Hash
   diferente** (a `main` andou depois que a fase começou) → o código é novo
   e ninguém o verificou; rode você a verificação da fase, uma suíte por
   vez: os quatro comandos e os specs da mudança que o handoff lista, ou a
   suíte completa, sem filtro, se a fase a pedia (a de entrega, ou a que
   mudou a massa ou o setup do E2E):

   ```powershell
   pnpm -C <vaga>/api check:static
   pnpm -C <vaga>/api test
   pnpm -C <vaga>/app typecheck
   pnpm -C <vaga>/app lint
   pnpm -C <vaga>/app test:e2e <specs da mudança, do handoff>
   ```

   O `test:e2e` repete uma vez o teste que falhou: o que passa na repetição
   sai como `flaky`, e isso se registra, não se repete. Falhou → devolva ao
   subcoordenador, com a falha, como no passo 3. Se falhar de novo depois da
   correção, marque a fase ⛔ e registre em Pendências.
5. **Main**, na worktree principal:

   ```powershell
   git merge --ff-only fase/NN-nome
   git add docs/plano/vN/ESTADO.md
   git commit --amend --no-edit
   git push origin main
   ```

   O `amend` põe no commit da fase o `ESTADO.md` como ele está, e assim
   continua havendo um commit por fase. A linha da própria fase, com o hash,
   entra no commit da próxima. Se o push falhar, registre em Pendências e
   siga: o commit local vale.
6. **Migração:** se a fase trouxe migração, `pnpm -C api db:migrar` na
   worktree principal. É a **única** escrita permitida no banco de
   desenvolvimento.
7. **Fechar:** no `ESTADO.md`, a fase ✅ com o hash (`git rev-parse --short
   HEAD`) e o link do handoff, a vaga livre, a linha **Em andamento**, a
   data, o último commit integrado e as pendências novas do relatório. Na
   vaga: `git switch --detach main` e `git branch -D fase/NN-nome` (o
   `amend` mudou o hash, por isso o `-D`; o conteúdo já está na `main`).

Se o relatório traz algo que outra fase **em andamento** precisa saber (um
contrato dela que ficou errado, uma decisão que a afeta), repasse ao
subcoordenador dela por `SendMessage`.

### 5. Seguir ou parar

Volte ao passo 3: a fase integrada pode ter deixado outras prontas. Pare só
quando:

- o plano acabou (todas ✅);
- falta algo do usuário (pré-requisitos);
- nada está rodando e nada está pronto, porque o que falta depende de uma
  fase ⛔.

Uma fase ⛔ **não** para o plano sozinha: o que não depende dela segue.

O seu contexto **não** é motivo para parar: não há limite de tokens para o
coordenador. Se a conversa for resumida no meio do caminho, releia
`ESTADO.md`, rode `git worktree list` e siga do passo 1, porque o estado real
está no disco.

Quando o plano acabar, feche a versão:

1. remova as vagas (`git worktree remove`); os bancos de teste delas podem
   ficar;
2. marque a `main` com a tag da versão e mande a tag para o `origin`. A tag
   é o nome da pasta, com `.0` quando ele não tem ponto (`v1.0`, `v1.1`,
   `v2.0`): `git tag -a <tag> -m "<tag>: <o que a versão trouxe>"` e
   `git push origin <tag>`.

O `ESTADO.md` e os demais arquivos da pasta da versão ficam onde estão, como
registro.

Ao parar, relate em até cinco linhas:

- o que as fases concluídas entregaram, em linguagem de uso, não de código
  (*"já dá para ver as tarefas nas três visões, com a produtividade"*, não
  *"implementei `GradeHorarios.tsx`"*);
- onde parou e por quê;
- quais fases vêm a seguir e se alguma precisa de algo do usuário.

Não peça para o usuário testar, aprovar ou avaliar nada.
