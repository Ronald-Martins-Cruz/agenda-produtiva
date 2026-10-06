# Estado do plano

> Ponto de entrada de toda sessão. Só o coordenador escreve aqui; os
> subcoordenadores, cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../.claude/agents/subcoordenador.md).

**Em andamento:** `01-riscos` (worktree principal) · **Vagas:** abrem depois da fase 01b
**Última atualização:** 06/10/2026 · **Último commit integrado:** `69274ae` (fase 00)

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 00 e para se faltar algo.

- [x] **Seção "O que é esse projeto" do `CLAUDE.md`** escrita (a pedido do
  usuário, em 06/10/2026).
- [x] **Dois bancos criados** no PostgreSQL 18 local: o de desenvolvimento
  (sugestão: `agenda`) e o de testes (sugestão: `agenda_teste`). Basta que
  existam. O schema é a fase 00 que aplica. *(criados pelo coordenador em
  06/10/2026: `agenda` e `agenda_teste`, UTF8, usuário `postgres`.)*
- [x] **`api/.env.development` completo**, copiado de
  `.env.development.example`:
  - `ENVIRONMENT=development` e `DB_NAME` do banco de desenvolvimento;
  - `PORT=4000`;
  - `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000` (sessão de 30 dias);
  - `JWT_SECRET` (gere com `pnpm jwt:gerar`) e `PEPPER` próprios.
- [x] **`api/.env.test` completo**, copiado de `.env.test.example`:
  - `ENVIRONMENT=test` e `DB_NAME` do banco de testes, **diferente** do de
    desenvolvimento;
  - **`PORT=4001`**, para os testes não colidirem com o seu `pnpm dev`;
  - `ORIGIN=http://localhost:4173`;
  - `JWT_SECRET` e `PEPPER` próprios, diferentes dos de desenvolvimento.

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.
Fora a 01, nenhuma fase começa antes de a 01b estar ✅, porque é ela que
abre as vagas.

| # | Fase | Depende de | Situação | Vaga | Commit | Handoff |
|---|---|---|---|---|---|---|
| 00 | [Fundação e trilhos de teste](fases/00-fundacao.md) | — | ✅ concluída | — | `69274ae` | [00](handoffs/00-fundacao.md) |
| 01 | [Riscos técnicos](fases/01-riscos.md) | 00 | 🔄 em andamento | principal | — | — |
| 01b | [Vagas para fases em paralelo](fases/01b-vagas.md) | 01 | ⬜ a fazer | — | — | — |
| 02 | [Tarefas avulsas na API](fases/02-tarefas-avulsas.md) | 00 | ⬜ a fazer | — | — | — |
| 03 | [Motor de repetição](fases/03-motor-repeticao.md) | 01 | ⬜ a fazer | — | — | — |
| 04 | [Repetidas: criar, listar, concluir, excluir](fases/04-repetidas-basico.md) | 02, 03 | ⬜ a fazer | — | — | — |
| 05 | [Repetidas: editar e mover com escopo](fases/05-repetidas-escopos.md) | 04 | ⬜ a fazer | — | — | — |
| 06 | [Produtividade na API](fases/06-produtividade-api.md) | 04 | ⬜ a fazer | — | — | — |
| 07 | [Desfazer na API](fases/07-desfazer-api.md) | 05 | ⬜ a fazer | — | — | — |
| 08 | [Login e casca](fases/08-login-casca.md) | 01 | ⬜ a fazer | — | — | — |
| 09 | [Visões Dia e Semana](fases/09-visoes-dia-semana.md) | 04, 08 | ⬜ a fazer | — | — | — |
| 10 | [Visão Mês](fases/10-visao-mes.md) | 09 | ⬜ a fazer | — | — | — |
| 11 | [Produtividade na tela](fases/11-produtividade-tela.md) | 06, 10 | ⬜ a fazer | — | — | — |
| 12 | [Criar, ver, concluir e excluir](fases/12-criar-detalhes.md) | 07, 11 | ⬜ a fazer | — | — | — |
| 13 | [Página de edição e repetição](fases/13-edicao-repeticao.md) | 05, 12 | ⬜ a fazer | — | — | — |
| 14 | [Arrastar e soltar](fases/14-arrastar.md) | 01, 05, 12 | ⬜ a fazer | — | — | — |
| 15 | [Desfazer na tela](fases/15-desfazer-tela.md) | 07, 14 | ⬜ a fazer | — | — | — |
| 16 | [Ponta a ponta e entrega](fases/16-entrega.md) | 13, 15 | ⬜ a fazer | — | — | — |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

O caminho mais longo, que dita a duração do plano, é 01b → 03 → 04 → 09 →
10 → 11 → 12 → 14 → 15 → 16. O resto roda ao lado dele.

---

## Vagas

Cada vaga é uma worktree do git fora do repositório, com o branch da fase,
e com banco de testes e portas próprios no `api/.env.test` dela. Nenhuma tem
`api/.env.development`. O coordenador as monta depois da fase 01b, pela
receita do handoff dela. São no máximo três fases ao mesmo tempo, uma por
vaga.

| Vaga | Pasta | Banco de testes | API de teste | App de teste | Fase |
|---|---|---|---|---|---|
| principal | este repositório | `agenda_teste` | 4001 | 4173 | `01` (só a 01 e a 01b rodam aqui) |
| 1 | `../agenda-vagas/1` | `agenda_teste_1` | 4011 | 4183 | — (a montar) |
| 2 | `../agenda-vagas/2` | `agenda_teste_2` | 4021 | 4193 | — (a montar) |
| 3 | `../agenda-vagas/3` | `agenda_teste_3` | 4031 | 4203 | — (a montar) |

---

## Marcos

- **API completa** (00 a 07 ✅): toda regra (tarefas, repetição com
  escopos, produtividade, desfazer) existe e está testada pela API, sem uma
  linha de tela.
- **Ver a agenda** (08 a 11 ✅): você abre `pnpm dev`, faz login e vê suas
  tarefas nas três visões, com a produtividade. Ainda não dá para editar
  pela tela.
- **Agenda completa** (até a 15 ✅).
- **Entrega** (16 ✅): provada ponta a ponta, conferida contra o design e com
  o README escrito.

Como as fases andam em paralelo, a tela começa antes de a API acabar: o
marco "Ver a agenda" pode chegar com a 07 ainda rodando.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

- **O commit da fase 01 leva as mudanças do plano feitas durante ela**
  (coordenador, 06/10/2026). A retirada dos prints e as fases em paralelo
  mexeram em `CLAUDE.md`, `docs/design.md`, `docs/plano/**` e `.claude/**`,
  e removeram `docs/referencias/README.md`. Não são do construtor: o
  revisor não as julga como escopo da fase 01, e o subcoordenador as põe no
  commit dela (menos o `ESTADO.md`, que o coordenador põe).
- **Spec do migrador com lacunas** (fase 00, revisor): o caso "migração que
  falha não deixa rastro" passaria sem o `begin`/`rollback` (o PostgreSQL já
  embrulha uma consulta de vários comandos numa transação implícita); o caso
  "em ordem" não detecta a falta do `sort` (o NTFS já devolve em ordem); e
  nenhum teste fixa que o hash de um arquivo em LF não muda. Fortalecer
  quando alguém mexer em `api/scripts/migrar.cjs`.
- **Parser de `date[]`** (fase 00, revisor): os ramos `'{}'` → `[]` e `NULL`
  não têm teste; array de duas dimensões ou com limites (`'[0:1]={…}'`)
  volta lixo sem erro. Se uma fase usar `date[]` além de `array_agg` simples,
  troque pelo `arrayParser` do `pg-types` e cubra os ramos.
- **Tema ainda não provado** (fase 00): a página do template não tem tema,
  então nada prova ainda que o `colorScheme` chega à página. A fase 08 prova
  por E2E (tarefa 8 do contrato): a cor computada do fundo da casca é a do
  token de cada tema.
