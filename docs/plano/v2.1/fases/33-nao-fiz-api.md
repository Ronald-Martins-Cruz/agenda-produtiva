# Fase 33 — "Não fiz" na API

- **Depende de:** — (a v2 está na `main`; roda ao lado da 35 e da 37)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** `008`
- **Entrega:** a API grava o "Não fiz" de uma tarefa avulsa ou de uma
  ocorrência e o devolve nas ocorrências. A produtividade e a Análise passam a
  contar a futura marcada "Não fiz", e o desfazer cobre a ação.

## Objetivo

O "Não fiz" fecha a tarefa sem concluí-la. Ela fica no dia dela e conta como
não concluída (escopo §1). Esta fase põe a regra na API, e a tela vem na 34.
Até lá, o app ignora o campo novo, e nada muda na tela.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2.1/escopo.md` §1 e §6; `docs/plano/v2.1/decisoes.md` (as da
  montagem: as migrações, a rota, "anda como a conclusão" e a soma)
- `docs/plano/v1/handoffs/05-repetidas-escopos.md`, seção "Contratos para a
  próxima fase" (a conclusão por ocorrência e os escopos);
  `06-produtividade-api.md` (a soma, a referência e o custo);
  `07-desfazer-api.md` (a imagem do diário)
- `docs/plano/v2/handoffs/29-analise-api.md` (o percurso e a igualdade com o
  painel)
- `docs/design.md` §2, §3.1, §4.1, §4.4, §8.3, §8.4 e §11
- O código: tudo o que o `grep` de `concluida_em`, `concluidaEm` e
  `concluida` achar em `api/src/modulos/**`, a começar por
  `tarefa/GestorTarefa.ts`, `produtividade/Produtividade.ts` e
  `analise/Analise.ts`; `alteracao/RepositorioAlteracaoEmBDR.ts` (`capturar`
  e `restaurar`)

## Você possui

`api/src/modulos/tarefa/**`, `api/spec/modulos/tarefa/**`,
`api/src/modulos/produtividade/**`, `api/spec/modulos/produtividade/**`,
`api/src/modulos/analise/Analise.ts` (só o que conta),
`api/spec/modulos/analise/**` (a referência), `api/spec/modulos/alteracao/**`
(o desfazer), `api/sql/migracoes/008-nao-feita.sql` (novo),
`api/src/rotas/registrarRotas.ts`, `api/docs/openapi.yaml`. No `CLAUDE.md`, a
frase do que conta em "O que é esse projeto". No `docs/design.md`, os §2,
§3.1, §4.1, §4.4, §8.3, §8.4 e uma subseção nova do §11.

## A regra

| Campo | Regra |
|---|---|
| `naoFeita` | boolean, em toda ocorrência devolvida; nunca `true` junto com `concluida` |

- **Marcar e desmarcar:** `PUT /tarefas/:id/nao-feita` com `{ naoFeita:
  boolean }` e, na repetida, `dataOriginal`, igual a `PUT
  /tarefas/:id/conclusao`: os mesmos erros e o `alteracaoId` na resposta.
  - `naoFeita: true` marca. Se a tarefa estava concluída, tira a conclusão na
    mesma alteração.
  - `naoFeita: false` tira o "Não fiz", e a tarefa volta a pendente.
  - `PUT /conclusao` com `concluida: true` numa "Não fiz" a conclui e tira o
    "Não fiz". Com `concluida: false`, não mexe no "Não fiz".
  - Repetir o que já está marcado faz o que a conclusão faz hoje no mesmo
    caso. Siga ela.
- **Contam** (design §4.1, item 2): as de data até hoje, inclusive, e as
  futuras **fechadas**, concluídas ou "Não fiz". O numerador continua só com
  as concluídas.
  - **Exemplo**, na semana de 04 a 10/10/2026 com hoje na terça: a F (quinta,
    peso 10, pendente) marcada "Não fiz" leva a semana de 78% a **54%** (18 ÷
    33). A B (segunda, peso 3, atrasada) marcada "Não fiz" deixa a semana em
    78%.
- **`GET /produtividade/dias`** continua só até hoje. A futura "Não fiz"
  conta no período e não aparece por dia.
- **A Análise** (design §4.4): a futura "Não fiz" entra no **contam**. O
  planejado, o concluído e as fatias não mudam, e a igualdade com o painel
  continua.
- **Anda como a conclusão:** onde o código carrega `concluida_em`, o
  `nao_feita_em` vai junto. Isso vale para:
  - os escopos de editar e de mover: "Esta e as seguintes" passa a marca para
    a série nova, e "Todas" a anda *d* dias, como as conclusões;
  - pôr repetição numa avulsa "Não fiz", que faz a primeira ocorrência nascer
    "Não fiz", e tirar a repetição;
  - excluir com "Esta tarefa", em que a linha guarda a marca como guarda a
    conclusão;
  - o desfazer.
- **O instante** é carimbado pela API, como `concluida_em`.

## Tarefas

1. **Migração `008-nao-feita.sql`:** `nao_feita_em timestamptz`, nula, em
   `tarefa` e em `ocorrencia`. O banco garante, com restrições, que ela
   nunca convive com `concluida_em` e que, na `tarefa`, só existe na avulsa
   (copie a regra que `concluida_em` já tem). A migração não limpa o diário
   (decisões da montagem). Ela roda no banco de uso real, que tem tarefas:
   só acrescenta.
2. **A tarefa e a ocorrência ganham `naoFeita`**, do repositório à resposta,
   em toda resposta que traz `concluida`: `Tarefa`, `Ocorrencia`,
   `TarefaDto`, a montagem das ocorrências e o `GestorTarefa`.
3. **A rota:** `registrarRotas`, validador, controlador e gestor, ao lado da
   conclusão.
4. **A soma:** `SomaDoPeriodo` decide o que conta pela tarefa fechada, nas
   duas cópias (`somar` e `somarVarias`). A Análise segue pelo percurso que
   já reaproveita. Nada novo decide de novo o que conta.
5. **Testes de exemplo** de cada linha da regra, inclusive:
   - o exemplo da F e da B;
   - os dois estados não convivem, nos dois sentidos;
   - numa série, uma ocorrência "Não fiz" ao lado de outra concluída;
   - "Esta e as seguintes" leva o "Não fiz" para a série nova;
   - "Todas" com a data andada anda o "Não fiz" *d* dias;
   - pôr repetição numa avulsa "Não fiz", e tirar a repetição de uma série
     cuja primeira ocorrência é "Não fiz";
   - excluir com "Esta tarefa" e mover uma "Não fiz";
   - a Análise com uma futura "Não fiz" no contam e fora do concluído.
6. **Invariantes** (`GestorTarefa.invariantes.spec.ts`): nenhuma ocorrência
   devolvida tem `concluida` e `naoFeita` juntos.
7. **Referência:** a ingênua da produtividade e a da Análise ganham o "Não
   fiz" nos cenários aleatórios. Plante um erro (a futura "Não fiz" fora do
   que conta), veja a referência pegar e desfaça.
8. **Desfazer:** marcar, desmarcar e concluir uma "Não fiz", e o desfazer
   devolve o estado de antes. Uma imagem do diário sem a coluna, como as
   gravadas antes da `008`, volta com `nao_feita_em` nulo.
9. **Custo:** rode os testes de custo da produtividade e da Análise e
   registre os números (pendência "Teste de custo da produtividade com folga
   curta"). Não afrouxe o limite.
10. **OpenAPI:** a rota nova, o `naoFeita` nas respostas e o que conta.
11. **Design e `CLAUDE.md`:**
    - no §2, o "Não fiz" na tabela da tarefa e no parágrafo das atrasadas;
    - no §3.1, que o "Não fiz" anda como a conclusão;
    - no §4.1, o item 2 e o exemplo da F;
    - no §4.4, o contam;
    - no §8.3, as colunas e a restrição; no §8.4, a rota;
    - no §11, uma subseção "v2.1 (decisões de 15/10/2026)", com a tabela do
      escopo §6 e o link para o `docs/plano/v2.1/decisoes.md`;
    - no `CLAUDE.md`, "Contam as tarefas até hoje e as futuras já concluídas"
      passa a incluir as futuras marcadas "Não fiz".

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, com as invariantes
  e a referência.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app: o campo novo é ignorado.
- `pnpm -C api db:recriar:teste` aplica a `008` com a massa. A massa do E2E
  não muda, porque os números dos E2E de produtividade dependem dela.
- Nenhuma leitura de relógio fora do módulo do relógio.

## Fora de escopo

- A tela (fase 34).
- A carga planejada (fase 35).
- Avisar ao mover ou excluir uma atrasada (escopo §1, decisão 4).

## Handoff — registre

- A rota, os corpos, as respostas e os erros, com exemplos.
- Onde o `naoFeita` aparece em cada resposta.
- O que mudou na soma e na Análise, e o custo medido.
- O que a fase 34 precisa para marcar, desmarcar e desfazer.
