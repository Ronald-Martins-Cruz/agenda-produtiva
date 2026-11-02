# Fase 53 — API: a duração na tarefa de dia inteiro

- **Depende de:** — (a v3.1 está na `main`; primeira fase da v3.2, ao lado da 54)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** `012`
- **Entrega:** a tarefa de dia inteiro ganha uma duração opcional
  (`duracaoMinutos`), que anda nos escopos e no desfazer, vai e volta da faixa
  com a tarefa e entra nas horas da Análise, nas fatias e na carga do dia. O
  `diaInteiro` dessas respostas passa a contar só as tarefas sem duração.

## Objetivo

Hoje a tarefa sem hora não tem duração, e por isso fica fora das horas
(design §4.4). A v3.2 deixa você planejar "2 h de estudo na terça, na hora que
der" (escopo §1). Esta fase põe a regra na API: o campo, a validação, o
caminho entre a faixa e a grade, os escopos, o desfazer e as somas. A tela é
da fase 56.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.2/escopo.md` §1, §2.1 (o plano não muda) e §9 (decisões 1, 2,
  18 e 19); `docs/plano/v3.2/decisoes.md` (a migração `012`, a coluna, ir e
  voltar da faixa, o campo `diaInteiro`)
- `docs/plano/v2/handoffs/21-termino-api.md` (o término, `Horario.ts`, os
  escopos do término); `docs/plano/v2.1/handoffs/35-carga-api.md` (a carga do
  dia); `docs/plano/v2/handoffs/29-analise-api.md` (a Análise e as fatias)
- `docs/design.md` §2, §3.1, §4.3, §4.4, §5.8, §8.3, §8.4 e §9
- O código: `api/src/modulos/tarefa/**` (sobretudo `Horario.ts`,
  `ValidadorTarefa.ts`, `TarefaDto.ts`, `Ocorrencia.ts`,
  `MontagemOcorrencias.ts`, `GestorTarefa.ts` e `RepositorioTarefaEmBDR.ts`),
  `api/src/modulos/analise/**`, `api/src/modulos/backlog/AgendamentoItemBacklog.ts`,
  `api/sql/migracoes/006-hora-fim.sql` e `011-backlog.sql`, `api/docs/openapi.yaml`

## Você possui

- `api/sql/migracoes/012-duracao-dia-inteiro.sql` (novo)
- `api/src/modulos/tarefa/**`
- `api/src/modulos/analise/**` (o `minutosDe` e o que conta o `diaInteiro`)
- `api/src/modulos/backlog/AgendamentoItemBacklog.ts`, `ValidadorBacklog.ts` e
  `BacklogControlador.ts` (só o `duracaoMinutos` do agendar)
- `api/spec/modulos/tarefa/**`, `api/spec/modulos/analise/**`,
  `api/spec/modulos/backlog/**` (os testes novos e os que a regra muda)
- `api/docs/openapi.yaml` (sobe para `0.15.0`)
- `docs/design.md` §2, §3.1, §4.3, §4.4, §5.8, §8.3, §8.4 (a parte da API)
- `docs/plano/v3.2/handoffs/53-api-duracao-dia-inteiro.md`

## A regra

1. **Migração `012-duracao-dia-inteiro.sql`:** `duracao_minutos smallint`,
   nula, em `tarefa` e em `ocorrencia`, com a restrição de só existir sem hora
   e de 1 a 1439 (`... check (duracao_minutos is null or (hora is null and
   duracao_minutos between 1 and 1439))`, uma por tabela, com nome). Só
   acrescenta, sem guarda.
2. **O campo:** `duracaoMinutos` (inteiro ou nulo) no `POST /tarefas`, no
   `PATCH /tarefas/:id`, no `POST /backlog/itens/:id/agendar` e no
   `reagendar-atrasada`, e na tarefa e na ocorrência das respostas
   (`GET /tarefas/:id`, `GET /ocorrencias` e as que trazem a tarefa). Na
   tarefa com hora, ele é sempre nulo, e a duração continua sendo
   `horaFim − hora`. Mandar `duracaoMinutos` não nulo com hora é 422, e fora
   de 1 a 1439 também.
3. **Ir e voltar da faixa** (`resolverHorario` e quem o chama):
   - `hora: null` sem `duracaoMinutos`: a duração da base vai para a coluna
     (a de 14:00 a 16:30 fica com 150); a base já de dia inteiro mantém a
     dela;
   - `hora: null` com `duracaoMinutos` (número ou `null`): vale o que veio;
   - `hora` sem `horaFim` numa base de dia inteiro: o término é a hora mais a
     duração da base, ou mais `DURACAO_PADRAO_MINUTOS` se ela não tem duração
     (hoje, sempre o padrão), e a coluna fica nula;
   - o resto do `resolverHorario` não muda (mover mantém a duração, design
     §5.8).
4. **Nos escopos** (design §3.1), a duração é um campo como o término: da
   ocorrência editada em "Esta tarefa" (`ocorrencia.duracao_minutos`, com
   `editada`), da série em "Esta e as seguintes" e em "Todas". Pôr e tirar a
   repetição a levam junto.
5. **O desfazer** devolve a coluna, por `jsonb_populate_recordset` (confira
   que nenhuma lista de colunas a deixa de fora).
6. **As somas:** o `minutosDe` passa a dar a duração da de dia inteiro com
   duração, e ela entra no planejado, no concluído e no que conta em minutos
   da Análise (§4.4), nas fatias e na carga do dia (`GET /analise/dias`),
   inteira no dia dela. O `diaInteiro` dessas três respostas passa a contar só
   as ocorrências sem duração, sem trocar de nome (`decisoes.md`), e o
   `openapi.yaml` diz isso. A igualdade da carga com a Análise (§4.4)
   continua.
7. **Teste de referência:** os da Análise e da carga (design §10) passam a
   sortear também a duração da de dia inteiro.

## Cenários mínimos de teste (Vitest)

1. Criar uma de dia inteiro com `duracaoMinutos: 120` e lê-la de volta; sem o
   campo, nula.
2. `duracaoMinutos` com hora, zero, 1440 ou não inteiro: 422.
3. Mover uma de 14:00 a 16:30 para a faixa (`hora: null`): `duracaoMinutos`
   150. Movê-la de volta para as 09:00 (só `hora`): 09:00 a 11:30, coluna
   nula. A de dia inteiro sem duração movida para as 09:00: 09:00 a 10:00.
4. `hora: null, duracaoMinutos: null`: sem duração.
5. Numa repetida, a duração em "Esta tarefa", "Esta e as seguintes" e
   "Todas", e o desfazer de cada um.
6. A Análise de um período com uma de dia inteiro com duração (os minutos
   entram) e uma sem (o `diaInteiro` conta só ela); o mesmo nas fatias e na
   carga, e a igualdade entre a carga e a Análise.
7. Agendar um item do backlog com `duracaoMinutos`.

## Não faça

- Não mexa na tela (é da 56): o app continua funcionando sem mandar o campo.
- Não troque o nome do `diaInteiro` nas respostas.
- Não guarde duração na tarefa com hora: ela continua vindo de `hora` e
  `horaFim`.
