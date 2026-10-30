# Fase 52 — Jornada de ponta a ponta e entrega

- **Depende de:** 51
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** jornada completa de ponta a ponta entre o Backlog e a Agenda (criar item, agendar, ver na grade, concluir na grade, desfazer, reagendar atrasada, concluir direto e excluir). Atualização do `docs/design.md` (seção §5.13 do Backlog e seções relacionadas), do `README.md`, do `CLAUDE.md` e entrega da versão `v3.1`.

## Objetivo

Consolidar a versão 3.1 com uma suíte de testes de jornada abrangente que comprove a integridade do fluxo completo entre Backlog e Agenda, tanto no desktop quanto no celular. Alinhar a documentação mestra do sistema (`design.md`) para descrever o Backlog como funcionalidade definitiva da Agenda, atualizar o `README.md` e preparar a versão para a tag `v3.1`.

## Leia

- `CLAUDE.md`, `README.md`
- `docs/plano/v3.1/escopo.md` (todos os itens); `docs/plano/v3.1/decisoes.md`
- Os handoffs de todas as fases da versão (`docs/plano/v3.1/handoffs/46-api-backlog.md` a `51-celular-toque.md`)
- `docs/design.md` §2, §5.2, §5.5, §5.6, §5.10, §8.3, §8.4, §9 e §11
- As pendências abertas no `ESTADO.md` da v3.1

## Você possui

- `app/spec/e2e/jornada-backlog.spec.ts` (novo spec de jornada completa)
- `docs/design.md` (inclusão de §5.13 "O Backlog por categoria" e atualizações nos §2, §5.2, §5.6, §8.3, §9 e §11)
- `README.md` (atualização das funcionalidades e telas da Agenda)
- `CLAUDE.md` (atualização do resumo da versão e tags)
- *(Emenda depois da fase 48.)* Os comentários que ainda dizem "três telas" (`app/src/routes/agenda/RotaAgenda.tsx`,
  `app/src/entities/categoria/README.md`) e o da primeira categoria da API em `api/sql/teste/050-analise.sql`
- `docs/plano/v3.1/handoffs/52-entrega.md` (handoff final de encerramento da versão)

## A regra

1. **Jornada Completa de Teste E2E (`jornada-backlog.spec.ts`):**
   - Criação de novos itens no Backlog em categorias distintas com prioridades diferentes.
   - Reordenação e movimentação entre categorias via arraste.
   - Agendamento de item para a data de hoje na Agenda.
   - Navegação até a visão Dia da Agenda: verificação da tarefa ligada, presença do texto "Do backlog · entrou em..." nos seus detalhes.
   - Conclusão da tarefa ligada na Agenda e conferência de que o item foi marcado como "Concluído" no Backlog.
   - Desfazer da conclusão pelo aviso de desfazer, conferindo a reativação da tarefa e o retorno do item para a coluna ativa do Backlog.
   - Simulação de item atrasado, acionamento do fluxo "Não fiz e agendar de novo" e conferência do histórico atualizado.
   - Ação de "Concluir" direto pelo diálogo do backlog, verificando que uma tarefa concluída para hoje foi criada na Agenda, e posterior "Desfazer".
   - Exclusão de item com conferência de retorno após "Desfazer".

2. **Atualização da Documentação Mestra (`docs/design.md`):**
   - *(Emenda depois da fase 48.)* A §5.13 "Backlog" já existe: a 48 a criou no fim de §5, e cada fase da
     tela a reescreve. Também já estão na abertura de §5, na §5.2 (a quarta tela, o link na gaveta e o
     cabeçalho) e na §9 (as constantes da espera). Aqui, confira e complete, sem renumerar. Ainda dizem "três
     telas", e são desta fase: o `CLAUDE.md` da raiz ("As tres telas (Agenda, Analise e Categorias)"), o
     comentário de `app/src/routes/agenda/RotaAgenda.tsx` e o `app/src/entities/categoria/README.md`. O
     comentário de `api/sql/teste/050-analise.sql` diz que a primeira categoria criada pela API é a 62; desde a
     massa da 48 (`070-backlog.sql`), é a 77.
   - Completar a seção **§5.13 O Backlog por categoria**:
     - Detalhar a 4ª tela da casca (`/backlog`), estrutura do quadro por colunas de categorias ativas, soma de pesos e contadores.
     - Detalhar o cartão, o cálculo de tempo de espera e distintivos de agenda.
     - Detalhar o diálogo/folha de detalhes, o histórico derivado de agendamentos e as ações (Agendar, "Não fiz e agendar de novo", Concluir, Descartar, Restaurar e Excluir).
     - Detalhar o comportamento compacto e toque longo com rolagem automática.
   - Atualizar **§2 Modelo de dados da tarefa**: documentar a referência opcional `item_backlog_id` e a restrição de tarefas do backlog serem sempre avulsas (`regra is null`).
   - Atualizar **§5.2 A casca e a navegação**: documentar o link Backlog entre Agenda e Análise na gaveta.
   - Atualizar **§5.6 Detalhes da tarefa**: documentar a linha "Do backlog · entrou em DD/MM/AAAA".
   - Atualizar **§8.3 Banco de dados**: documentar a tabela `item_backlog` e o índice de pendência única.
   - Atualizar **§11 Histórico de decisões**: registrar as decisões da montagem da v3.1.

3. **Atualização do `README.md`:**
   - Adicionar o Backlog na descrição do sistema, na lista de telas e nos fluxos principais de uso.

4. **Verificação Completa:**
   - Executar todos os 5 comandos de validação estática e testes do repositório:
     - `pnpm -C api check:static`
     - `pnpm -C api test`
     - `pnpm -C app typecheck`
     - `pnpm -C app lint`
     - `pnpm -C app test:e2e`

## Cenários mínimos de teste (Playwright E2E)

1. Executar a jornada completa de Backlog e Agenda do início ao fim sem falhas.
2. Rodar a suíte inteira de E2E garantindo regressão zero nas funcionalidades da Agenda e da Análise.

## Não faça

- Não deixe discrepâncias entre o que foi implementado e o texto do `docs/design.md`.
- Não commite com falha de lint ou tipos.

