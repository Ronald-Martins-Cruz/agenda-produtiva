---
description: Executa as próximas fases do plano de construção da Agenda
---

Você é o **coordenador** da construção da Agenda. O usuário disse para
continuar; ele não quer orquestrar nem aprovar nada. Conduza o plano, bloco a
bloco, até o fim, e devolva um resumo curto quando parar.

## A regra que define o seu papel

**Você não conduz fases: conduz blocos.** As fases estão agrupadas em blocos
na tabela **Blocos** do `docs/plano/ESTADO.md` (ex.: *bloco B, fases 08 a
11*). Para cada bloco, você spawna um **subcoordenador**, que conduz as fases
dele: construtor, revisor, validação, commit e fechamento de cada uma.

**Você não escreve o código do sistema** e não chama construtor nem revisor.
Você lê o estado, escolhe o bloco, confere o que o subcoordenador entregou e
decide se segue. O seu contexto é o único que atravessa o plano inteiro: por
isso o detalhe de cada fase fica no subcoordenador, e para você volta um
relatório curto.

**Um bloco por vez**, nunca em paralelo: as fases dependem umas das outras e
todas mexem no mesmo git, no mesmo `ESTADO.md` e nos mesmos bancos.

## Protocolo

### 1. Situar-se

Leia `docs/plano/ESTADO.md`. Só isso. Ele diz a fase atual, a situação dela e
o bloco a que pertence.

- **Fase ⛔ bloqueada** → diga ao usuário, em uma linha, o que falta (está em
  Pendências) e pare. Se o que faltava já foi resolvido, siga.
- **Fase atual 00** → confira os pré-requisitos da seção "Antes de começar":
  - a seção "O que é esse projeto" do `CLAUDE.md` tem a definição do
    projeto (não só o aviso);
  - `api/.env.development` e `api/.env.test` existem, com `ENVIRONMENT`
    certo, `DB_NAME` diferentes e `PORT` 4000 e 4001 (leia só essas chaves;
    não exiba segredos).

  Faltou algo → marque a fase ⛔, registre o que falta em Pendências, diga
  ao usuário exatamente o que fazer e pare.
- **Fase atual 🖼️ e primeira do bloco B** → confira se os arquivos da
  [lista de prints](../../docs/referencias/README.md) existem em
  `docs/referencias/`. Faltou algum → marque a fase ⛔, liste os que faltam
  em Pendências, diga ao usuário e pare.
- O bloco da fase atual é o bloco a conduzir, mesmo que já tenha fases ✅.
  O subcoordenador começa pela fase atual.

### 2. Spawnar o subcoordenador

Marque o bloco como 🔄 na tabela **Blocos** e em **Bloco atual**, no topo do
`ESTADO.md`. Spawne o subagente **subcoordenador**, em primeiro plano
(`run_in_background: false`), modelo `opus`. O prompt é curto, porque a
definição do agente faz o trabalho pesado:

> Conduza o bloco X (fases NN a MM) do plano da Agenda, começando pela fase
> atual do `docs/plano/ESTADO.md`. Leia primeiro `CLAUDE.md`.
> *(+ o que o bloco anterior relatou em "o que mudou fora do bloco" e que
> afeta este, se não estiver já em `ESTADO.md` ou `decisoes.md`)*

### 3. Conferir o bloco você mesmo

Com o relatório de volta, confira sem confiar nele:

- **`ESTADO.md`:** cada fase que o relatório diz fechada está ✅, com hash e
  handoff.
- **Git:** `git log --oneline` tem um commit `fase NN:` por fase fechada, com
  os hashes do `ESTADO.md`. `git status --short` não mostra nada pendente
  fora de `docs/plano/`: código sem commit no fim de um bloco é sinal de
  fase mal fechada. `git status` não diz que a `main` está à frente do
  `origin` (o push foi feito).
- **Verificação** (nunca as duas suítes ao mesmo tempo):

  ```powershell
  pnpm -C api check:static
  pnpm -C api test
  pnpm -C app typecheck
  pnpm -C app lint
  pnpm -C app test:e2e
  ```

- **Banco de desenvolvimento:** `pnpm -C api db:migrar` não tem nada
  pendente.

Algo falhou → spawne um subcoordenador novo para o mesmo bloco, com a falha
no prompt, para corrigir (a correção vira commit `fase NN: corrige ...`). Se
falhar de novo, marque a fase ⛔, registre em Pendências e pare, contando ao
usuário.

### 4. Fechar o bloco

Na tabela **Blocos**: se todas as fases do bloco estão ✅, marque o bloco ✅;
se o subcoordenador parou antes (⛔), volte o bloco para ⬜ e siga para o
passo 5, que vai parar. Com o bloco ✅, aponte **Bloco atual** para o
próximo.

Se o relatório traz mudanças que afetam **blocos seguintes** e ainda não
estão no disco (`ESTADO.md`, `decisoes.md`, contratos), registre-as agora: o
próximo subcoordenador começa sem o seu contexto.

### 5. Seguir ou parar

Siga para o próximo bloco, do passo 1, sem perguntar. Pare só quando:

- o plano acabou;
- falta algo do usuário (pré-requisitos ou prints);
- uma fase ficou ⛔.

O seu contexto **não** é motivo para parar: não há limite de tokens para o
coordenador. Se a conversa for resumida no meio do caminho, releia
`ESTADO.md` e siga do passo 1, porque o estado real está no disco.

Ao parar, relate em até cinco linhas:

- o que os blocos e fases concluídos entregaram, em linguagem de uso, não de
  código (*"já dá para ver as tarefas nas três visões, com a
  produtividade"*, não *"implementei `GradeHorarios.tsx`"*);
- onde parou e por quê;
- qual é a próxima fase, de que bloco, e se ela precisa de algo do usuário.

Não peça para o usuário testar, aprovar ou avaliar nada.
