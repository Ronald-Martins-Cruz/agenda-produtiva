# Anotações por categoria

> **Ideia, ainda não decidida** (27/10/2026). Funcionalidade nova, fora do
> plano de fases. Veio de uma anotação curta: anotações livres na categoria
> e na subcategoria, cada uma com data.

A tarefa tem descrição ([design §2](../design.md#2-a-tarefa)), mas não há
onde escrever sobre a categoria: o que você percebeu sobre o Sono nesta
semana, por que a Faculdade escorregou no mês, o que combinou consigo para a
Atividade física. Hoje isso fica fora do sistema. Uma **anotação** é um
texto livre preso a uma categoria ou subcategoria, com a data em que foi
escrita.

## Como seria

- **A anotação** tem a categoria (ou a subcategoria), a data (`AAAA-MM-DD`,
  restrição dura 4) e o texto. Não tem peso, hora nem situação: não conta em
  nada ([design §4.1](../design.md#41-a-regra)).
- **Onde se escreve:** na tela Categorias
  ([design §5.10](../design.md#510-categorias)), no ⋮ da linha, "Anotações":
  abre a lista daquela categoria, da mais recente para a mais antiga, com um
  campo para a nova. A data vem de hoje, pelo navegador, e pode ser trocada.
  Editar e excluir ali mesmo.
- **Onde se lê:** na Análise ([design §5.11](../design.md#511-análise)), as
  anotações do período, por categoria, abaixo da tabela: o número ao lado do
  que você escreveu sobre ele. A tela Categorias mostra todas, sem período.
- **Nos dados,** uma tabela `anotacao` (`id`, `categoria_id`, `data`,
  `texto`, `criada_em`), numa migração nova, com rotas de listar (por
  categoria e por período), criar, editar e excluir.

## Em aberto

- **Na Análise ou só em Categorias.** Só em Categorias é o mínimo; na
  Análise é onde a anotação explica o número.
- **A subcategoria:** anotação própria, ou a lista da categoria junta as das
  subcategorias, com o caminho ("Saúde › Sono").
- **Categoria arquivada:** as anotações ficam e aparecem. Excluir a
  categoria recusa com anotações, como recusa com tarefas, ou leva junto.
- **Tamanho do texto:** um teto (constante nova no design §9) ou livre.
- **Desfazer** a exclusão: Categorias não tem desfazer (decisão 22 da v2);
  uma confirmação basta.
- **Uma anotação do período sem categoria** ("a semana foi ruim porque...")
  é outra ideia, de diário. Esta fica presa à categoria.

## Custo

Médio: migração, rotas com testes, o diálogo na tela Categorias e, se
entrar, a seção na Análise.
