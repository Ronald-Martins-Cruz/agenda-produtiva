# Descrição da tarefa em Markdown

> **Feita (ajuste pós-v3.2, 14/12/2026)**, fora do plano de fases, conforme
> descrito em [design.md](../../design.md#2-a-tarefa) (§2, §5.5 e §5.6).

Antes, a descrição da tarefa era exibida como texto puro (`whitespace-pre-wrap`),
sem formatação de títulos, listas, checklists, links ou código.

## O que mudou

- **Renderização nos detalhes:** o popover de detalhes da tarefa renderiza a
  descrição como Markdown seguro (`TextoMarkdown`, com `react-markdown`,
  `remark-gfm` e `remark-breaks`), suportando títulos, negrito, itálico, listas,
  listas de tarefas (`- [x]`), blocos e trechos de código, citações, tabelas e
  links abrindo em nova aba, sem permitir HTML bruto.
- **Edição com pré-visualização:** campo compartilhado `CampoDescricao` na
  criação, na página de edição e nos detalhes do backlog, com alternância entre
  **Escrever** e **Visualizar**.
- **API e banco:** sem mudança de schema; o campo `descricao` continua texto de
  até 8000 caracteres.
