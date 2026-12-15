# Backlog por categoria

> **Feita na v3.1** (fases 46 a 52), com o modelo decidido logo abaixo, que
> o [design.md](../../design.md#513-backlog) descreve (§5.13).
>
> **Decidida em 29/10/2026, com outro modelo:** um quadro com uma lista por
> categoria, em que agendar cria uma tarefa ligada e o item só sai quando é
> concluído. A referência é o [escopo da v3.1](../../plano/v3.1/escopo.md). O
> texto abaixo fica como o registro da ideia de partida.
> 
> **Ideia, ainda não decidida** (27/10/2026). Funcionalidade nova, fora do
> plano de fases. Veio da comparação com outros apps: o backlog do Sunsama,
> a caixa de entrada do Akiflow e do Structured, o "Algum dia" do Things e as
> tarefas sem data do Google Tasks.

Toda tarefa tem data ([design §2](../../design.md#2-a-tarefa)). O que você
sabe que quer fazer, mas ainda não sabe quando, não tem onde ficar: ou ganha
uma data chutada, e pesa num dia que não é o dele, ou fica fora do sistema.
Um **backlog** guarda essas tarefas sem data até que recebam um dia. Ele é
**por categoria, não por subcategoria**: a categoria é o nível em que se
decide "esta semana quero dar atenção a Saúde"; a subcategoria é detalhe de
execução, e se escolhe ao agendar.

## Como seria

- **A tarefa do backlog** tem título, descrição, peso e categoria. Não tem
  data, hora, término nem repetição. Ela **não conta** na produtividade de
  período nenhum ([design §4.1](../../design.md#41-a-regra)) nem na Análise
  ([design §4.4](../../design.md#44-por-categoria)): só entra quando ganha
  data.
- **Onde fica:** um painel **"Backlog"** na gaveta da Agenda
  ([design §5.2](../../design.md#52-casca)), abaixo da pizza do planejado,
  com uma seção recolhível por categoria, na ordem da árvore, com a cor e a
  contagem ("Saúde (3) · 14 pts"). É o lugar de montar a semana: você olha os
  dias e puxa do backlog. A tela Categorias
  ([design §5.10](../../design.md#510-categorias)) é a alternativa, mas lá
  não se vê a agenda.
- **Criar no backlog:** um "+" na seção da categoria abre o popover rápido
  ([design §5.5](../../design.md#55-criar)) sem data e com a categoria já
  posta.
- **Agendar:** o clique abre os detalhes
  ([design §5.6](../../design.md#56-detalhes)) com a ação **"Agendar"**, que
  leva à página de edição ([design §5.7](../../design.md#57-página-de-edição))
  com a data em branco e o resto preenchido. Salvar com data tira a tarefa do
  backlog. Arrastar do backlog para a grade ou para um dia do Mês seria o
  gesto natural, como o Google Tasks faz no Google Agenda, mas a v2 decidiu
  não criar gestos novos na grade (decisão 18); fica em aberto.
- **Desagendar:** na tarefa com data, uma ação **"Mandar para o backlog"**,
  que tira a data, a hora, o término e a repetição. É o contrário do adiar:
  a tarefa deixa de pesar em qualquer dia.
- **Ordem dentro da categoria:** por peso, do maior para o menor, e depois
  pela criação. Reordenar à mão fica para depois.
- **A regra na API** ([design §8.1](../../design.md#81-onde-mora-cada-regra)):
  `data` nula em `tarefa` ([design §8.3](../../design.md#83-modelo-de-dados-fechado-pelas-fases-02-04-07-20-21-22-27-33-e-37)),
  ou uma tabela própria. Nula é mais simples: toda consulta por período já
  filtra pela data, e as sem data ficam de fora sozinhas. A restrição dura 4
  continua: a data que existe é string `AAAA-MM-DD`. Uma rota lista o backlog
  agrupado por categoria.

## Em aberto

- **Gaveta, tela Categorias, ou os dois.**
- **Arrastar do backlog para a grade,** contra a decisão 18 da v2.
- **Subcategoria desde o backlog:** a tarefa pode nascer já numa
  subcategoria, agrupada pela categoria na lista, ou guarda só a categoria e
  escolhe a subcategoria ao agendar. A segunda é mais fiel à ideia de fila
  de intenções; a primeira evita mexer na regra de categoria obrigatória.
- **Desagendar uma repetida:** só com "Todas as tarefas", ou não oferece.
  "Esta tarefa" criaria uma avulsa sem data a partir de uma ocorrência.
- **Na Análise:** mostrar a fila por categoria ("Na fila: 23 pontos"), como
  medida do que você quer e ainda não planejou. Com metas
  ([10](10-metas-por-categoria.md)), a fila diz se há o que puxar para
  bater a meta.
- **Categoria arquivada** com tarefas no backlog: arquivar leva o backlog
  junto e o esconde; excluir só sem tarefas já cobre.
- **Desfazer:** agendar e desagendar são "mover" para o diário, com o aviso
  de desfazer ([design §5.9](../../design.md#59-desfazer)).
- **Pesquisa** ([design §12](../../design.md#12-para-depois)) passa a fazer
  mais falta: o backlog cresce sem data para achar.

## Custo

Médio: migração (data nula), rotas para listar, agendar e desagendar com
testes de que o backlog nunca entra na produtividade, e o painel na gaveta.
Grande se entrar o arrastar para a grade.
