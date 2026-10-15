# Duplicar tarefa

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

O Google tem "Duplicar" nas opções do evento. Serve para criar uma tarefa
parecida em outro dia sem digitar tudo de novo, sobretudo as que se repetem
sem regra fixa.

## Como seria

- Uma ação **Duplicar** nos detalhes
  ([design §5.6](../design.md#56-detalhes)) abre a página de edição
  ([design §5.7](../design.md#57-página-de-edição)) como tarefa nova, já
  preenchida com título, descrição, data, início, término, peso e categoria,
  do jeito que "Mais opções" leva o que foi digitado no popover
  ([design §5.5](../design.md#55-criar)).
- Só no app: o `POST /tarefas` já existe.

## Em aberto

- **Ocorrência de uma série:** a cópia é avulsa ("Não se repete", com os
  valores daquela ocorrência) ou leva a repetição. Avulsa é o mais simples,
  e a repetição pode ser posta na página.
- **A concluída** vira cópia pendente.
- **Categoria arquivada:** a API recusa a arquivada numa tarefa nova
  ([design §2](../design.md#2-a-tarefa)), então o campo vem vazio, com
  "Escolha a categoria".

## Custo

Pequeno: um botão e o preenchimento da página.
