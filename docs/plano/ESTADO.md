# Estado do plano

> Ponto de entrada de toda sessão. O coordenador lê este arquivo primeiro e
> escolhe o bloco; o subcoordenador do bloco o atualiza ao fim de cada fase.
> Protocolos em [.claude/commands/continuar.md](../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../.claude/agents/subcoordenador.md).

**Bloco atual:** A 🔄 · **Fase atual:** `00-fundacao` · **Situação:** 🔄 em andamento
**Última atualização:** 06/10/2026 · **Commit da última fase concluída:** —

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

Antes do bloco B:

- [ ] **Prints de referência** em `docs/referencias/`, conforme a
  [lista](../referencias/README.md).

---

## Blocos

Cada bloco é conduzido por um subcoordenador, do começo ao fim, um bloco por
vez. Os limites caem nos marcos. Esta tabela é do coordenador.

| Bloco | Fases | Entrega | Situação |
|---|---|---|---|
| A — Regras na API | 00 a 07 | todas as regras testadas pela API, sem tela (marco 07) | 🔄 em andamento |
| B — Ver a agenda 🖼️ | 08 a 11 | login, as três visões e a produtividade na tela (marco 11) | ⬜ a fazer |
| C — Editar a agenda 🖼️ | 12 a 15 | criar, concluir, editar, repetir, arrastar e desfazer (marco 15) | ⬜ a fazer |
| D — Entrega 🖼️ | 16 | jornada ponta a ponta, conferência final e README (marco 16) | ⬜ a fazer |

---

## Fases

| # | Fase | Situação | Commit | Handoff |
|---|---|---|---|---|
| 00 | [Fundação e trilhos de teste](fases/00-fundacao.md) | 🔄 em andamento | — | — |
| 01 | [Riscos técnicos](fases/01-riscos.md) | ⬜ a fazer | — | — |
| 02 | [Tarefas avulsas na API](fases/02-tarefas-avulsas.md) | ⬜ a fazer | — | — |
| 03 | [Motor de repetição](fases/03-motor-repeticao.md) | ⬜ a fazer | — | — |
| 04 | [Repetidas: criar, listar, concluir, excluir](fases/04-repetidas-basico.md) | ⬜ a fazer | — | — |
| 05 | [Repetidas: editar e mover com escopo](fases/05-repetidas-escopos.md) | ⬜ a fazer | — | — |
| 06 | [Produtividade na API](fases/06-produtividade-api.md) | ⬜ a fazer | — | — |
| 07 | [Desfazer na API](fases/07-desfazer-api.md) | ⬜ a fazer | — | — |
| 08 | [Login e casca](fases/08-login-casca.md) 🖼️ | ⬜ a fazer | — | — |
| 09 | [Visões Dia e Semana](fases/09-visoes-dia-semana.md) 🖼️ | ⬜ a fazer | — | — |
| 10 | [Visão Mês](fases/10-visao-mes.md) 🖼️ | ⬜ a fazer | — | — |
| 11 | [Produtividade na tela](fases/11-produtividade-tela.md) 🖼️ | ⬜ a fazer | — | — |
| 12 | [Criar, ver, concluir e excluir](fases/12-criar-detalhes.md) 🖼️ | ⬜ a fazer | — | — |
| 13 | [Página de edição e repetição](fases/13-edicao-repeticao.md) 🖼️ | ⬜ a fazer | — | — |
| 14 | [Arrastar e soltar](fases/14-arrastar.md) 🖼️ | ⬜ a fazer | — | — |
| 15 | [Desfazer na tela](fases/15-desfazer-tela.md) 🖼️ | ⬜ a fazer | — | — |
| 16 | [Ponta a ponta e entrega](fases/16-entrega.md) 🖼️ | ⬜ a fazer | — | — |

Situações: ⬜ a fazer · 🔄 em andamento · ⏸️ parcial (contexto estourou) ·
⛔ bloqueada (precisa de algo seu — o motivo fica em Pendências) ·
✅ concluída

🖼️ = compara a tela com os prints de `docs/referencias/`.

---

## Marcos

- **Fase 07:** toda regra (tarefas, repetição com escopos, produtividade,
  desfazer) existe e está testada pela API, sem uma linha de tela.
- **Fase 11:** você abre `pnpm dev`, faz login e vê suas tarefas nas três
  visões, com a produtividade. Ainda não dá para editar pela tela.
- **Fase 15:** a agenda completa.
- **Fase 16:** provada ponta a ponta, com o visual conferido e o README
  escrito.

## Pendências abertas

*(o subcoordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido)*

- Nenhuma.
