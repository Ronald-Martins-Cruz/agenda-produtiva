# Periodicidade direta no modal de criação

> **Feita (ajuste pós-v3.2, 14/12/2026)**, fora do plano de fases, conforme
> descrito em [design.md](../../design.md#55-criar) (§5.5).

Antes, o popover rápido de criação não tinha seletor de repetição: para criar
uma tarefa recorrente era obrigatório abrir **Mais opções** (`/tarefas/nova`).

## O que mudou

- **Reuso em `entities/tarefa`:** o seletor de repetição (`SeletorRepeticao`),
  o diálogo **Repetição personalizada** (`DialogoPersonalizar`) e o modelo puro
  de atalhos/escolha desceram de `features/editar-tarefa` para `entities/tarefa`.
- **Modal de criação:** o popover/folha de criação passou a exibir o seletor de
  repetição logo abaixo da data/horário, com atalhos que acompanham a data e
  abertura do diálogo **Personalizar…** sem fechar o popover.
- **Continuidade com "Mais opções":** se o usuário escolher uma periodicidade
  no popover e clicar em **Mais opções**, a escolha é levada para
  `/tarefas/nova`.
