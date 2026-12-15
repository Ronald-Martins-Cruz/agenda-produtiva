# Tempo real por tarefa

> **Feita na v3.2** (fases 53, 55, 56 e 58), com o desenho do
> [escopo](../../plano/v3.2/escopo.md) e o que o [design.md](../../design.md#2-a-tarefa)
> descreve (§2, §4.1, §4.4 e §5.6). O que da ideia ficou de fora (o
> cronômetro e a comparação entre o estimado e o real) está em "Para depois"
> ([§12](../../design.md#12-para-depois)).
>
> **Decidida em 02/11/2026, com outro desenho:** o tempo realizado se digita
> nos detalhes da concluída, sem cronômetro, e torna o concluído em pontos
> proporcional, com teto no peso; as horas da Análise passam a somar o
> realizado. A referência é o [escopo da v3.2](../../plano/v3.2/escopo.md). O
> texto abaixo fica como o registro da ideia de partida.
>
> **Ideia, ainda não decidida** (27/10/2026). Funcionalidade nova, fora do
> plano de fases. Veio da comparação com outros apps: Sunsama, Amazing Marvin
> e Super Productivity cronometram a tarefa e comparam o que levou com o que
> foi estimado.

A tarefa com hora tem a duração planejada, do início ao término
([design §2](../../design.md#2-a-tarefa)), e a Análise soma essas durações em
Horas ([design §4.4](../../design.md#44-por-categoria)). Nada registra quanto
a tarefa levou de fato. A diferença entre o planejado e o real diz duas
coisas que a Agenda hoje não diz: se você estima bem, e para onde o tempo
foi de verdade, por categoria.

## Como seria

- **Um cronômetro nos detalhes**
  ([design §5.6](../../design.md#56-detalhes)): Iniciar, Pausar e Parar. Ao
  parar, a tarefa guarda o tempo real, em minutos inteiros. Só uma tarefa
  cronometrada por vez; iniciar outra para a anterior.
- **Ou um campo "Levou"** (`HH:mm`) na página de edição
  ([design §5.7](../../design.md#57-página-de-edição)), preenchido à mão. É
  mais barato, não depende de lembrar de apertar o botão e serve para
  registrar depois. Os dois podem conviver: o cronômetro preenche o campo.
- **Na Análise, em Horas,** uma terceira grandeza, **Real**, ao lado de
  Planejado e Concluído, por categoria e subcategoria. E a razão Real ÷
  Planejado das concluídas que têm tempo registrado: "estimou 10 h, levou
  12 h 30". A pizza e as barras ganham a unidade Real, ou só a tabela.
- **A regra fica na API** ([design §8.1](../../design.md#81-onde-mora-cada-regra)):
  o app manda os instantes de início e parada, ou os minutos, e a soma é da
  API. O instante vem do navegador, como o hoje (restrição dura 3): a API
  não lê o relógio.
- **Conclusão e cronômetro são independentes:** parar não conclui, e
  concluir com o cronômetro rodando o para e guarda o tempo.
- **A grade não muda.** O bloco continua sendo o plano; o real aparece só
  nos detalhes e na Análise.

## Em aberto

- **Cronômetro, campo manual, ou os dois.**
- **Tarefa de dia inteiro:** aceita tempo real? Hoje ela fica fora das horas
  (design §4.4); com tempo real, poderia entrar só no Real.
- **Repetida:** o tempo real é por ocorrência, como a conclusão, e viaja
  com ela nos escopos ([design §3.1](../../design.md#31-escopos)) do mesmo
  jeito que o "Não fiz".
- **O que se compara:** o Real de todas as que têm tempo, ou só das
  concluídas. Uma "Não fiz" com 20 min cronometrados é tempo gasto sem
  conclusão, e é informação.
- **Cronômetro aberto entre sessões:** o instante de início fica na API, e
  recarregar a página ou abrir outro navegador mostra o cronômetro correndo.
  O que acontece com um cronômetro esquecido por dias (um teto, uma
  constante nova no design §9).
- **Desfazer:** apagar o tempo registrado, ou zerar um cronômetro parado por
  engano.
- **Carga planejada nos dias** ([14](14-carga-planejada-dias-futuros.md)):
  o dia passado poderia mostrar "5 h planejadas · 6 h 20 reais".

## Custo

Grande: coluna nova na tarefa e na ocorrência (migração), rotas para iniciar,
parar e registrar, o cronômetro nos detalhes e a Análise com um terceiro
número na tabela, nas pizzas e nas barras. É a mais cara das ideias de
27/10/2026, porque cria um terceiro número em tudo que hoje tem dois.
