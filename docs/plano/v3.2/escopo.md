# Agenda v3.2 — o tempo realizado e as metas

> **Decidida, ainda não construída** (02/11/2026). Junta duas ideias da lista
> de [mudanças sem plano](../../mudancas-sem-plano/README.md), a
> [10](../../mudancas-sem-plano/concluidas/10-metas-por-categoria.md) e a
> [11](../../mudancas-sem-plano/concluidas/11-tempo-real-por-tarefa.md), com outro
> desenho: o tempo realizado se digita, sem cronômetro, e muda o concluído; as
> metas têm uma tela própria, em vez de morar em Categorias e na Análise. As
> decisões saíram da conversa de 30/10 a 02/11/2026 (§9). As marcadas como
> *proposta* foram tomadas sem pergunta e podem mudar na montagem. O
> [design.md](../../design.md) continua descrevendo o sistema como está, e
> cada fase reescreve as seções que muda.

A produtividade mede quanto do plano foi cumprido, mas a tarefa vale tudo ou
nada: a de 5 h feita em 4 h conta como a feita inteira. E a Agenda não diz se
o que foi cumprido bastou. A v3.2 traz três coisas: a **duração na tarefa de
dia inteiro**, para ela entrar nas horas; o **tempo realizado**, que torna o
concluído proporcional ao que foi feito; e as **metas**, por semana ou por um
período, de produtividade, de vezes ou de horas.

## 1. A duração na tarefa de dia inteiro

- **A tarefa de dia inteiro ganha uma duração opcional** (design §2): "2 h de
  estudo na terça, na hora que der". Na criação (o popover rápido, design
  §5.5) e na página de edição (§5.7), com "Dia inteiro" marcado, aparece o
  campo **Duração**, vazio. Vazia, a tarefa é a de dia inteiro de hoje. De
  1 min a 23 h 59, como a duração da tarefa com hora *(proposta)*.
- **Na faixa "dia inteiro"** (§5.3), a duração vem depois do título:
  "Estudar · 2 h", no formato das horas da Análise (§5.11).
- **Conta nas horas:** a de dia inteiro com duração entra nas horas da
  Análise (§4.4) e na carga do dia (§4.3), inteira no dia dela. O que fica
  fora das horas passa a ser só a tarefa sem duração, e os textos do "2 de
  dia inteiro fora" passam a contar e a dizer isso (o texto exato, na
  montagem).
- **A duração segue a tarefa** entre a faixa e a grade. Marcar "Dia inteiro"
  na edição, ou arrastar o bloco de 14:00 a 16:30 para a faixa, guarda a
  duração (2 h 30). Desmarcar, ou arrastar da faixa para as 09:00, põe o
  término no início mais a duração (09:00 – 11:30). A de dia inteiro sem
  duração continua ganhando `DURACAO_PADRAO_MINUTOS` na grade, como hoje
  (§5.8).
- **Nos escopos** (§3.1), a duração anda como o término: campo da ocorrência
  em "Esta tarefa", da série nas outras *(proposta)*.
- **O Agendar do backlog** (§5.13), que repete os campos do popover rápido,
  ganha a Duração junto *(proposta)*.

## 2. O tempo realizado

- **Concluir continua igual.** Pelo ícone (§5.3) ou pelos detalhes (§5.6), a
  tarefa conclui com o tempo planejado, e vale o peso inteiro. Não há
  situação nova: a tarefa feita em menos tempo é uma concluída, riscada, com
  o tempo realizado. O "Não fiz" continua valendo zero.
- **Só na tarefa com duração:** a com hora, ou a de dia inteiro com duração
  (§1). A sem duração não tem com o que comparar e conclui inteira, como
  hoje. Para contar em horas (na Análise ou numa meta de horas, §3), ela
  precisa de duração.
- **Onde se informa:** nos detalhes da concluída com duração, a linha
  **"Feito em 5 h de 5 h"**. O clique no tempo o troca por um campo ("4 h"),
  e salvar recalcula na hora a produtividade, a Análise e as metas. A página
  de edição tem o mesmo campo, na concluída. De 1 min a 23 h 59
  *(proposta)*: zero é o "Não fiz".
- **Corrigir o tempo tem desfazer** (§5.9), como concluir, com o aviso no
  canto *(proposta: o texto, "Tempo alterado")*.
- **Desmarcar a conclusão apaga o tempo informado**, e marcar "Não fiz" numa
  concluída também, porque ela deixa de estar concluída.
- **Na repetida,** o tempo é da ocorrência, como a conclusão, sem perguntar o
  escopo, e anda com ela nos escopos (§3.1), como o "Não fiz" *(proposta: o
  andar nos escopos)*.
- **Mudar a duração planejada depois** mantém o tempo informado, e a
  proporção muda: 4 h de 5 h, com o término levado a 4 h, vira 4 h de 4 h
  *(proposta)*. A concluída sem tempo informado segue o planejado, qualquer
  que seja.

### 2.1 A conta

- **Pontos, com teto no peso.** O concluído de uma tarefa é o peso ×
  realizado ÷ planejado, e nunca passa do peso. Peso 5, planejado 5 h, feito
  em 4 h: 4 pontos concluídos de 5. Feito em 6 h: 5 de 5. A produtividade
  (§4.1) continua sendo o concluído sobre o que conta, e nunca passa de 100%.
- **Horas, sem teto.** O concluído em horas da Análise passa a ser o tempo
  realizado. A tarefa de 5 h feita em 6 h soma 6 h no concluído e 5 h no
  planejado e no que conta. Por isso o cumprimento em horas de uma categoria
  pode passar de 100% ("Carreira: 120%": você investiu mais tempo do que
  planejou). Os pontos respondem "cumpri o plano?"; as horas, "quanto tempo
  investi?".
- **O plano não muda:** o planejado, em pontos e em horas, e a carga dos dias
  (§4.3) continuam sendo o que foi planejado.
- **Pontos quebrados.** O concluído deixa de ser inteiro (peso 5 feito em 50
  de 60 min dá 4,166…). A API calcula, e a tela mostra uma casa decimal,
  arredondada para baixo, sem o ",0": "17,6 de 23 pontos", "4 pts". O
  percentual continua inteiro e para baixo (§4.1), tirado da conta exata,
  então 100% continua sendo tudo feito. Vale onde aparece o concluído em
  pontos: o painel Produtividade, o hover do indicador, o % do dia, a tabela,
  as pizzas e as barras da Análise.
- **A igualdade com o painel** (§4.4) continua: as categorias somam o "N de M
  pontos" do painel do mesmo período.

## 3. As metas

Uma meta diz se o que você cumpriu bastou. Toda meta combina três escolhas,
e qualquer combinação vale:

| Escolha | Opções |
|---|---|
| **Alvo** | todas as tarefas · uma categoria, com as subcategorias dela, como na Análise (§4.4) · uma subcategoria |
| **Medida** | produtividade (pelo menos X%) · vezes (pelo menos X tarefas concluídas) · horas (pelo menos X h de tempo realizado) |
| **Período** | toda semana, de domingo a sábado · um período fixo, de / até |

Por exemplo: "Todas · 80% · toda semana", "Saúde › Atividade física · 3
vezes · toda semana", "Tratamento da dor · 80% · de 01/11 a 31/12" e
"Carreira › Concursos · 10 h · toda semana".

### 3.1 As medidas

As ocorrências são as da Análise (§4.4): sem as excluídas, na data efetiva, e
a que atravessa a meia-noite conta inteira no dia do início.

- **Produtividade:** a do §4.1, restrita ao alvo, com os pontos proporcionais
  (§2.1). É o cumprimento em pontos da Análise, para o alvo e o período da
  meta.
- **Vezes:** cada tarefa concluída do alvo no período é uma vez, também a
  feita em menos tempo e a adiantada (futura já concluída). Duas no mesmo dia
  são duas. A "Não fiz" não conta.
- **Horas:** a soma do tempo realizado das concluídas do alvo no período, sem
  teto (§2.1). É o concluído em horas da Análise. A tarefa sem duração não
  soma.
- **Os valores:** a produtividade de 1 a 100%, as vezes a partir de 1 e as
  horas em horas e minutos. Os máximos viram constantes do design §9 na
  montagem *(proposta)*.

### 3.2 Quando a meta é atingida

- **O período que acabou** tem ✓ ou ✗.
- **Em andamento,** vezes e horas ganham o ✓ assim que chegam ao valor, porque
  só sobem. A produtividade sobe e desce, então mostra só o progresso ("72% de
  80%"), sem ✓ nem ✗, até o período acabar.
- **A meta de produtividade sem nada que conte** no alvo (o "—" do §4.1) fica
  **neutra**, "sem tarefas", nem ✓ nem ✗, durante o período e depois. Em
  vezes e horas, zero é zero, e a meta não foi atingida.
- **O resultado não se guarda.** A API o calcula das tarefas, com o hoje do
  navegador, como a produtividade. Por isso uma semana passada pode virar ✓
  quando você conclui depois uma tarefa atrasada dela (§4.1).

### 3.3 A meta semanal

- **Começa na semana em que é criada**, a de hoje, sem histórico para trás.
  Para olhar semanas passadas, existe a Análise.
- **Mudar o valor vale da semana de hoje em diante.** As semanas passadas
  continuam julgadas pelo valor de antes: a meta guarda os valores que teve e
  a semana em que cada um começou. Passar de 3 para 4 vezes não apaga os ✓
  que você já tinha.
- **Alvo e medida não se editam.** "3 vezes de Atividade física" e "5 h de
  Atividade física" são metas diferentes: para trocar, encerra-se uma e
  cria-se outra.
- **"Encerrar"** fecha a meta na semana anterior à de hoje. Ela vai para as
  Encerradas (§4.1), com o histórico, e não reabre: para voltar, cria-se
  outra.

### 3.4 A meta de período fixo

- **De e até,** os dois inclusos, com no máximo `PERIODO_MAXIMO_DIAS` entre
  eles, como o Personalizado da Análise. Pode começar antes de hoje
  *(proposta)*.
- **O valor e as datas se editam** e valem para a meta inteira, porque o
  período é um só.
- **Encerra sozinha** quando o "até" passa, com o resultado final.

### 3.5 Excluir, e as categorias

- **"Excluir"** pede confirmação e apaga a meta com o histórico. Nada nas
  metas tem desfazer, como em Categorias (decisão 22 da v2): encerrar se
  refaz criando de novo.
- **Excluir uma categoria com metas é recusado,** como já acontece com
  tarefas e itens do backlog, contando as encerradas *(proposta)*.
  **Arquivar** a categoria não mexe nas metas dela: se a categoria não vai
  mais ser usada, encerra-se a meta.

A regra (as medidas, o veredito, as vigências do valor, o histórico) é da API
(design §8.1), testada com Vitest. O app mostra e pede.

## 4. Onde as metas aparecem

### 4.1 A tela Metas

- **Uma tela nova, "Metas",** em `/metas`, a quinta da casca (design §5.2),
  com o link na gaveta entre Backlog e Análise: Agenda, Backlog, Metas,
  Análise, Categorias. No cabeçalho, só o título, sem período e sem
  indicador, como no Backlog e em Categorias *(proposta)*.
- **Em andamento:** as semanais e as de período fixo que ainda não acabaram.
  A que ainda não começou vem com "começa em 01/12" *(proposta)*. Cada meta
  traz o alvo, com a cor da categoria, o que ela pede ("3 vezes por semana",
  "80% · de 01/11 a 31/12") e o progresso do período atual, com uma barra:
  "2 de 3 vezes", "72% de 80%", "6 h 30 de 10 h".
- **O histórico da semanal,** só nesta tela: as semanas desde a criação, da
  mais recente para a mais antiga *(proposta: a ordem)*, cada uma com ✓, ✗ ou
  neutra e o número ("✓ 4–10 out. · 3 de 3").
- **Encerradas,** abaixo, recolhidas *(proposta)*, com o resultado final da
  de período fixo e o histórico da semanal.
- **"Nova meta"** abre um formulário com o alvo (o campo de categoria da
  tarefa, §5.5, com "Todas as tarefas" no topo), a medida, o valor e o
  período *(proposta: a forma)*. Editar abre o mesmo formulário, só com o que
  se edita (§3.3 e §3.4).

### 4.2 O painel "Metas da semana"

- **Na gaveta da Agenda,** abaixo da Produtividade, numa seção recolhível
  própria, com o mesmo cabeçalho e a mesma seta. Cada uma recolhe sozinha.
- **Segue a semana exibida,** como a Produtividade (no Dia, a semana do dia):
  - as **semanais** que valiam naquela semana, com o progresso dela e o valor
    que valia nela (voltando a uma semana em que a meta era de 3 vezes, o
    painel diz "de 3"). Numa semana anterior à criação, a meta não aparece;
  - as de **período fixo** que cruzam a semana, com o número do período
    inteiro ("76% de 80% · até 31/12"), o mesmo da tela Metas.
- Cada meta numa linha, com a barrinha e o número. A semana sem nenhuma diz
  "Nenhuma meta nesta semana." *(proposta)*.
- **Atualiza na hora,** como o resto da gaveta (§4.3), depois de criar,
  concluir, corrigir o tempo, editar, mover, excluir e desfazer.
- **Só na Agenda,** como a Produtividade: no Backlog, nas Metas, na Análise e
  em Categorias, a gaveta continua só com os links (decisão 23 da v2).

### 4.3 Recolher a Produtividade inteira

Hoje, recolher o painel "Produtividade" esconde só o percentual, a barra e o
"46 de 69 pontos": o "Planejado", a pizza e a legenda ficam à vista. É que a
pizza é montada ao lado do painel
([RotaAgenda.tsx](../../../app/src/routes/agenda/RotaAgenda.tsx)), e não
dentro do conteúdo recolhível
([PainelProdutividade.tsx](../../../app/src/features/produtividade/ui/PainelProdutividade.tsx)).
Na v3.2, recolher a Produtividade recolhe a seção inteira, com o planejado e
a pizza.

## 5. No celular

No compacto (abaixo de `LARGURA_LAYOUT_LARGO_PX`, design §5), tudo o que é
novo segue o que as outras telas já fazem:

- o campo Duração e o "Feito em" ficam nas folhas pela base da criação, dos
  detalhes e do Agendar (design §5.5), e na página de edição, que cabe na
  largura;
- a tela Metas fica com 16 px de margem dos lados, sem rolar na horizontal, e
  o formulário da meta e as confirmações abrem como folha pela base;
- o painel "Metas da semana" fica na folha da gaveta, abaixo da
  Produtividade.

Nenhum gesto novo (decisão 9 da v3).

## 6. Fica como está

- **O "Não fiz":** vale zero e entra no divisor (§4.1).
- **A grade.** O bloco é o plano: o tempo realizado não muda o desenho.
  Nenhum gesto novo (decisão 18 da v2).
- **O backlog,** fora a Duração no Agendar (§1). O item nunca conta, e a
  tarefa ligada conta como qualquer outra, com o tempo realizado.
- **A Análise,** fora o concluído proporcional e as horas realizadas (§2.1):
  ela não ganha coluna de meta nem de tempo real.
- **O planejado e a carga dos dias**, fora a duração de dia inteiro (§1).

## 7. Fora da v3.2

- O cronômetro da ideia 11: o tempo se digita.
- O tempo realizado na tarefa sem duração, e na "Não fiz" (o tempo gasto sem
  concluir).
- Uma situação "parcial", separada da concluída.
- A razão entre o real e o planejado ("estimou 10 h, levou 12 h 30"), e a
  carga do dia passado com o real.
- As metas na Análise, da ideia 10: a coluna Meta, a linha nas barras e as
  três leituras (não planejou o suficiente, planejou e não fez, fez). Também
  o planejado contra a meta enquanto se monta a semana.
- Metas mensais ou anuais que se repetem, metas de pontos e metas de "no
  máximo".
- A sequência de semanas cumpridas.
- O painel das metas fora da Agenda, e o histórico no painel.
- Desfazer nas metas, e reabrir uma encerrada.
- As outras mudanças sem plano.

## 8. Fases

Nove fases, da 53 à 61. As três migrações só acrescentam, sem guarda, e
rodam direto no banco de desenvolvimento de uso real: a `012` (fase 53, a
duração), a `013` (fase 54, as metas) e a `014` (fase 55, o tempo
realizado). O migrador aplica as que faltam na ordem do número, então as
fases com migração podem rodar ao mesmo tempo.

| # | Fase | Depende de | O que entrega |
|---|---|---|---|
| 53 | [API: a duração na tarefa de dia inteiro](fases/53-api-duracao-dia-inteiro.md) | — | A migração `012`; a duração na tarefa e na ocorrência, nos escopos e no desfazer; ir e voltar da faixa com a duração; a Análise, a carga e o "fora" contando a duração |
| 54 | [API: as metas, modelo e cadastro](fases/54-api-metas-cadastro.md) | — | A migração `013`; criar, editar (o valor da semanal com vigência; o valor e as datas da de período fixo), encerrar e excluir; a recusa de excluir categoria com meta |
| 55 | [API: o tempo realizado](fases/55-api-tempo-realizado.md) | 53 | A migração `014`; o tempo na conclusão da avulsa e da ocorrência, corrigir com desfazer, andar nos escopos; os pontos proporcionais com teto na produtividade e na Análise; as horas realizadas sem teto |
| 56 | [App: a duração na tela](fases/56-duracao-na-tela.md) | 53 | O campo Duração no popover rápido, na edição e no Agendar do backlog; a faixa com a duração; os textos do "fora"; largo e compacto |
| 57 | [API: o progresso das metas](fases/57-api-progresso-metas.md) | 54, 55 | As três medidas, o veredito, a neutra, o histórico das semanais e as metas de uma semana |
| 58 | [App: o tempo realizado na tela](fases/58-tempo-realizado-na-tela.md) | 55, 56 | "Feito em" nos detalhes e na edição, com desfazer; os pontos com uma casa decimal; largo e compacto |
| 59 | [App: a tela Metas](fases/59-tela-metas.md) | 57 | `/metas`, o link na gaveta, as seções, o histórico, criar, editar, encerrar e excluir; largo e compacto |
| 60 | [App: o painel "Metas da semana"](fases/60-painel-metas-da-semana.md) | 57 | A seção na gaveta da Agenda; recolher a Produtividade inteira (§4.3) |
| 61 | [Jornada de ponta a ponta e entrega](fases/61-entrega.md) | 58, 59, 60 | A jornada E2E da v3.2, o `design.md`, o `README.md`, o `CLAUDE.md` e a tag `v3.2` |

O grafo permite paralelismo: a 53 e a 54 começam juntas; com a 53 na `main`,
a 55 e a 56; depois a 57 e a 58; e, com a 57, a 59 e a 60. O caminho mais
longo é 53 → 55 → 57 → 59 → 61.

## 9. Registro de decisões (30/10 a 02/11/2026)

As 17 primeiras foram perguntadas ou pedidas pelo usuário. As 18 a 27 foram
ditas na conversa como suposições, sem objeção. As *propostas* do texto
ficam marcadas onde aparecem.

| # | Decisão |
|---|---|
| 1 | A tarefa sem horário já existe (a de dia inteiro); o que entra é uma duração opcional nela, que a põe nas horas. |
| 2 | A duração segue a tarefa entre a faixa e a grade, no arraste e na edição. |
| 3 | A tarefa feita em outro tempo é uma concluída com o tempo realizado. Não há situação nova. |
| 4 | O concluído em pontos é proporcional ao tempo realizado, com teto no peso: a produtividade nunca passa de 100%. |
| 5 | O concluído em horas é o tempo realizado, sem teto; o cumprimento em horas pode passar de 100%. |
| 6 | Concluir registra o tempo planejado; o tempo diferente se corrige nos detalhes da concluída e na edição. |
| 7 | Uma meta combina alvo (todas, categoria, subcategoria), medida (produtividade, vezes, horas) e período (toda semana, período fixo). |
| 8 | Uma vez é uma tarefa concluída, também a feita em menos tempo; duas no mesmo dia são duas; a "Não fiz" não conta. |
| 9 | As metas têm tela própria, e a gaveta da Agenda tem o painel "Metas da semana". |
| 10 | O histórico das semanas aparece só na tela Metas. |
| 11 | Mudar o valor da semanal vale da semana de hoje em diante; alvo e medida não se editam. |
| 12 | A produtividade só tem veredito no fim do período; vezes e horas ganham o ✓ ao chegar ao valor. |
| 13 | A meta de produtividade sem nada que conte fica neutra, nem ✓ nem ✗. |
| 14 | A semanal se encerra ou se exclui, sem pausa e sem desfazer. |
| 15 | O painel segue a semana exibida, e a meta de período fixo mostra nele o número do período inteiro. (Um painel "Metas atuais", preso a hoje, foi pensado e descartado.) |
| 16 | Recolher a Produtividade recolhe também o planejado e a pizza. |
| 17 | As fases do §8. |
| 18 | O campo Duração começa vazio, e a tarefa sem duração é a de dia inteiro de hoje. |
| 19 | A faixa mostra a duração depois do título ("Estudar · 2 h"), e o "fora" das horas conta só as sem duração. |
| 20 | O tempo realizado só existe na tarefa com duração. |
| 21 | Na repetida, o tempo é da ocorrência, sem perguntar o escopo; desmarcar a conclusão o apaga. |
| 22 | Os pontos aparecem com uma casa decimal, arredondada para baixo, sem o ",0"; o percentual continua inteiro. |
| 23 | As medidas valem as três, em qualquer alvo e período, sem exceção. |
| 24 | A meta semanal começa na semana em que é criada, sem histórico para trás. |
| 25 | Excluir uma categoria com metas é recusado; arquivá-la não mexe nas metas. |
| 26 | "Metas da semana" é uma seção recolhível própria, abaixo da Produtividade. |
| 27 | O painel fica só na gaveta da Agenda. |
