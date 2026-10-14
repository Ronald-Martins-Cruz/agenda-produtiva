# Fase 21 — Término na API

- **Depende de:** — (a v1.1 está na `main`; roda ao lado da 20 e da 23)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** `006`
- **Entrega:** a tarefa com hora tem um horário de término, que pode
  atravessar a meia-noite. A API o grava, o carrega nos escopos, mantém a
  duração ao mover e devolve na lista do período também a ocorrência da
  véspera que atravessa a meia-noite para dentro dele.

## Objetivo

O término dá o tamanho do bloco na grade (fases 24 e 25) e soma horas na
Análise (fase 29). Esta fase põe a regra na API. A tela ainda não manda o
término, e por isso a API completa o que falta: sem `horaFim`, vale o padrão
de 1 h na criação e a duração de antes na edição (decisões da montagem, "O
término ausente na API vem do padrão"). Assim o app de hoje continua
funcionando sem mudar.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md` e
  `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2/escopo.md` §2 (Horas) e §3; `docs/plano/v2/decisoes.md` (as
  da montagem: migrações, término ausente, véspera)
- `docs/plano/v1/handoffs/04-repetidas-basico.md` (a consulta de
  ocorrências) e `05-repetidas-escopos.md`, seção "Contratos para a próxima
  fase" (o `PATCH`, os escopos e a ocorrência editada)
- `docs/plano/v1/handoffs/07-desfazer-api.md` (a imagem do diário)
- `docs/plano/v1.1/handoffs/18-todas-ancora-api.md`, só o resumo das regras
  de "Todas" (para saber o que o término acompanha)
- `docs/design.md` §2, §3.1, §4.1, §5.8, §8.3 e §9
- O código: `api/src/modulos/tarefa/**` e
  `api/src/modulos/produtividade/GestorProdutividade.ts` (para conferir que a
  véspera não entra na soma)

## Você possui

`api/src/modulos/tarefa/**`, `api/spec/modulos/tarefa/**`,
`api/spec/modulos/alteracao/**` (testes do término no desfazer),
`api/spec/modulos/produtividade/**` (só a prova de que a véspera não conta),
`api/sql/migracoes/006-hora-fim.sql` (novo), a massa `api/sql/teste/010-tarefas.sql`,
`020-series.sql` e `030-grade-horarios.sql`, `api/src/config/constantes.ts`,
`api/docs/openapi.yaml`, e no `docs/design.md` os §2, §3.1, §5.8, §8.3, §8.4
e §9 no que falam do término.

## A regra

| Campo | Regra |
|---|---|
| `horaFim` | `HH:mm`; existe se e só se existe `hora`; diferente de `hora` |

- **Duração** = (`horaFim` − `hora`) módulo 24 h: de 1 min a 23 h 59.
  `horaFim` menor que `hora` quer dizer no dia seguinte (23:00 – 07:00).
- **Criar** (`POST /tarefas`): com `hora` e sem `horaFim`, o término é
  `hora` + `DURACAO_PADRAO_MINUTOS` (60), dando a volta na meia-noite
  (23:30 → 00:30). `horaFim` sem `hora`, ou igual a ela, é 422.
- **Editar e mover** (`PATCH /tarefas/:id`), sobre a ocorrência pedida (a
  série, numa avulsa):
  - `hora` nova sem `horaFim`: mantém a duração que a ocorrência tinha; se ela
    era de dia inteiro, usa o padrão. É o mover do escopo §3 (o arraste manda
    só a hora);
  - `hora: null`: o término vai junto;
  - `horaFim` sem `hora`: muda só o término, se a ocorrência tem hora; se não
    tem, 422;
  - os dois: valem como vieram.
- **Escopos:** o término segue os escopos como a hora (escopo §3). Ele é um
  dos campos da ocorrência editada ("Esta tarefa") e da série ("Esta e as
  seguintes", "Todas"). Com "Todas", a hora e o término novos valem para todas.
- **Meia-noite:** a tarefa pertence ao dia do início. `GET /ocorrencias?de&ate`
  devolve também as ocorrências do dia anterior a `de` cujo término é no dia
  seguinte (atravessam a meia-noite para dentro de `de`), para a grade desenhar
  a parte da manhã. Nenhuma outra ocorrência fora do intervalo vem. A
  produtividade e o `/produtividade/dias` não mudam: a véspera não conta no
  período.

## Tarefas

1. **Migração `006-hora-fim.sql`:** `hora_fim time` em `tarefa` e em
   `ocorrencia`, com as restrições que o banco garante (existe se e só se a
   hora existe; diferente da hora; na `ocorrencia`, só na editada). As linhas
   que já existirem ganham `hora` + 1 h. A migração apaga o diário
   `alteracao`: uma imagem sem `hora_fim` voltaria com a hora e sem o término
   (decisões da montagem). Ela não depende da `005` (fase 20) e pode ser
   aplicada antes ou depois dela.
2. **A tarefa e a ocorrência** ganham `horaFim`, da validação à resposta:
   `Tarefa`, `Ocorrencia`, `TarefaDto`, o validador, o repositório em BDR, a
   montagem das ocorrências e o `GestorTarefa` (criar, editar nos três
   escopos, mover, a avulsa que vira série e a série que vira avulsa).
3. **A véspera** no `GET /ocorrencias`, sem mudar o que a produtividade soma.
   Teste: uma tarefa de 23:00 a 07:00 em 05/10 aparece na lista de 06/10 a
   06/10, com `data` 05/10; a de 22:00 a 23:30 não aparece; e o
   `/produtividade` de 06/10 não a conta.
4. **Testes de exemplo** de cada linha da regra, inclusive: o padrão na
   criação, também às 23:30; mover uma tarefa de 2 h 30 mantém 2 h 30; mover
   uma de dia inteiro para a grade dá 1 h; levar para o dia inteiro tira os
   dois; "Esta tarefa" muda só o término daquela ocorrência; "Todas" com hora
   e término novos; uma série que atravessa a meia-noite, editada com "Esta e
   as seguintes".
5. **Invariantes** (`GestorTarefa.invariantes.spec.ts`): em toda ocorrência
   devolvida, `horaFim` existe se e só se `hora` existe, e é diferente dela.
6. **Desfazer:** criar, editar e mover uma tarefa com término e desfazer
   devolvem o término de antes.
7. **Massa:** toda tarefa com hora em `010`, `020` e `030` ganha `hora_fim` =
   `hora` + 30 min, que é a altura fixa do bloco de hoje. Assim os E2E da
   grade não mudam de sentido quando a fase 24 desenhar a duração real.
   Os specs da API que inserem tarefas com hora por SQL (`massaGerada.ts`,
   `MigracaoOcorrencia.spec.ts` e os outros que o `grep` achar) também.
8. **Constante** `DURACAO_PADRAO_MINUTOS` = 60, na API e no design §9.
9. **OpenAPI:** `horaFim` nas respostas e nos corpos, com o padrão e a regra
   do `PATCH`; a véspera no `GET /ocorrencias`.
10. **Design:** no §2, a linha do término na tabela da tarefa, no lugar de
    "Sem duração"; no §3.1, o término entre os campos dos escopos; no §5.8,
    "mover mantém a duração; da faixa para a grade, 1 h"; no §8.3, as
    colunas; no §8.4, a véspera. A grade (§5.3 e §5.4) é da fase 24.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, com as invariantes.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app. A ocorrência da véspera na lista não
  pode aparecer em lugar nenhum da tela de hoje; se um E2E mostrar que
  aparece, a correção mínima no app (filtrar pelo intervalo) é permitida e
  vai no handoff.
- `pnpm -C api db:recriar:teste` aplica a `006` com a massa.

## Fora de escopo

- Desenhar a duração na grade (fase 24) e o campo na tela (fase 25).
- As horas da Análise (fase 29).
- A categoria (fases 20 e 22).

## Handoff — registre

- O `horaFim` em cada rota, a regra do `PATCH` e os erros.
- Como a véspera chega no `GET /ocorrencias` (que `data` ela traz, em que
  ordem) e a garantia de que a produtividade não a conta.
- O que a fase 24 precisa para desenhar a parte da manhã, e a 25 para mandar
  o término.
- Os specs e a massa que ganharam `hora_fim`.
