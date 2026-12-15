# Agenda — Documento de Design

> Uma agenda pessoal no molde do Google Agenda, só com tarefas, e com um
> número sempre à vista: a produtividade do período que você está olhando.

Documento gerado a partir da sessão de grill de 06/10/2026, reescrito ao fim
da v2 (categorias, término e Análise, grill de 12/10/2026) e conferido ao fim
da v3 (o celular, montagem de 27/10/2026), ao fim da v3.1 (o backlog,
montagem de 29/10/2026) e ao fim da v3.2 (a duração na tarefa de dia
inteiro, o tempo realizado e as metas, conversa de 30/10 a 02/11/2026). É a
fonte da verdade sobre **o que o sistema faz**. Decisões tomadas durante a construção
ficam no `decisoes.md` de cada versão do plano (`docs/plano/vN/`, como
[plano/v1/decisoes.md](plano/v1/decisoes.md)); se uma delas mudar este
documento de forma permanente, este documento é atualizado junto.

**Stack:** monorepo TypeScript — `api/` (Node + Express + PostgreSQL) e `app/`
(React + Vite + Tailwind + shadcn) · **Uso:** pessoal, um usuário, pelo
`pnpm dev` desta máquina, aberto nela e no celular, pela tailnet

---

## 1. O que este sistema é

Uma cópia do Google Agenda, **bastante fiel** na aparência e no
comportamento, restrita a **tarefas**. A diferença é a medida: cada tarefa tem
um **peso**, e a tela mostra a **produtividade**, quanto do peso das tarefas
do período foi concluído (§4).

Cada tarefa fica numa **categoria** ou numa subcategoria dela ("Saúde",
"Saúde › Sono"), obrigatória, e a cor da categoria pinta a tarefa na agenda.
As categorias começam com uma lista inicial e se ajustam numa tela própria
(§5.10). A tarefa com hora tem um **término**, que dá o tamanho do bloco na
grade e pode atravessar a meia-noite (§2); a de dia inteiro pode ter uma
**duração** ("2 h de estudo na terça, na hora que der"), que a põe nas horas.
Concluída, a tarefa com duração guarda o **tempo realizado** (§2): concluir
registra o planejado, e o tempo diferente se corrige nos detalhes ("Feito em
4 h de 5 h", §5.6). Ele torna o concluído proporcional: a tarefa de 5 h feita
em 4 h vale quatro quintos do peso, e nunca mais que ele (§4.1). A tela de
**Análise** (§5.11) mostra
no que você tem se empenhado mais: por categoria e por subcategoria, o
planejado, o concluído e o cumprimento de um período, em pontos (o peso) ou
em horas (a duração; no concluído, o tempo realizado), em pizzas, barras
empilhadas e numa tabela. O
**Backlog** (§5.13) é um quadro com uma lista por categoria, onde espera o
que se quer fazer sem saber quando: agendar um item cria na agenda uma
tarefa ligada a ele, e concluí-la conclui o item. O item nunca conta na
produtividade; a tarefa ligada conta, como qualquer outra.

As **metas** (§4.5 e §5.14) dizem se o que foi cumprido bastou. Cada uma
combina um alvo (todas as tarefas, uma categoria ou uma subcategoria), uma
medida (produtividade, vezes ou horas) e um período (toda semana ou um
período fixo): "Saúde › Atividade física · 3 vezes por semana". A API as
julga a cada consulta, com ✓ ou ✗ no período que acabou, e a tela **Metas**
as cria, mostra o progresso e guarda o histórico das semanais; a gaveta da
Agenda mostra as da semana exibida (§4.3).

São cinco telas, numa casca comum com a gaveta de navegação: **Agenda** (Dia
e Semana), **Backlog** (§5.13), **Metas** (§5.14), **Análise** e
**Categorias** (§5.2). O menu do usuário abre as
**Preferências**, um diálogo onde se escolhe a visão em que a agenda abre
(§5.12).

A agenda roda nesta máquina, pelo `pnpm dev`, e se usa nela e **no
celular**, pela tailnet do Tailscale (§7): é o mesmo app, na mesma URL, sem
app nativo e sem build de produção. A largura da janela escolhe o layout
(§5): o **largo**, o do PC, e o **compacto**, o do celular, com a mesma
agenda arrumada para a tela estreita e para o toque (o Dia como a visão
principal, as janelas da tarefa como folhas pela base e o arraste pelo toque
longo).

Fica de fora, de propósito: vários calendários (a lista "Os meus
calendários"), eventos, feriados, pesquisa, atalhos de teclado e uma tela de
configurações (as preferências são só o diálogo, §5.12). O que pode voltar um
dia está em "Para depois" (§12).

## 2. A tarefa

| Campo | Regra |
|---|---|
| título | obrigatório, 1 a 200 caracteres depois de tirar os espaços das pontas |
| descrição | opcional, em **Markdown**, até 8000 caracteres |
| data | obrigatória, data civil (sem fuso) |
| hora | opcional, `HH:mm`; sem hora a tarefa é de "dia inteiro" |
| término | `HH:mm`; **existe se e só se há hora**, e diferente dela. Menor que a hora quer dizer **no dia seguinte** (23:00 – 07:00). Sem informar, a hora + `DURACAO_PADRAO_MINUTOS` (23:30 → 00:30) |
| duração | opcional, **só na de dia inteiro** (v3.2, fase 53): de 1 min a 23 h 59, em minutos. Vazia, a tarefa fica fora das horas. Na tarefa com hora, a duração é a do término (abaixo). Na tela, o campo Duração, no lugar do Início e do Término (§5.5, fase 56) |
| peso | número positivo (aceita decimais com até 3 casas, sem limite superior), padrão **5** |
| categoria | **obrigatória**, sem padrão: uma categoria ou subcategoria do usuário (§8.3). Escolher uma arquivada é recusado; a que já é a da tarefa continua valendo depois de arquivada |
| repetição | opcional (§3) |
| item do backlog | opcional: o item do backlog de que a tarefa veio (§5.13). Só na avulsa: a tarefa ligada não se repete |
| concluída | sim ou não; guarda o instante da conclusão |
| tempo realizado | opcional, **só na concluída com duração** (v3.2, fase 55): de 1 min a 23 h 59, em minutos. Vazio, vale o planejado |
| "Não fiz" | sim ou não, **nunca junto com concluída**; guarda o instante da marca (v2.1, fase 33) |

- **Duração** = término − hora, dando a volta na meia-noite: de 1 min a
  23 h 59. A tarefa que atravessa a meia-noite **pertence ao dia do início**,
  inteira: é nele que ela conta na produtividade (§4.1). A tarefa sem hora
  fica na faixa "dia inteiro", sem término. Com duração ("2 h de estudo na
  terça, na hora que der"), ela entra nas horas (§4.3 e §4.4), inteira no
  dia dela; sem duração, fica fora delas. A duração segue a tarefa entre a
  faixa e a grade (§5.8): levar ao dia inteiro guarda a duração que ela
  tinha, e voltar à grade põe o término na hora mais essa duração. Como a
  grade desenha a tarefa com hora está no §5.3.
- **Atrasada** (data antes de hoje, pendente) continua no dia dela. Nunca
  rola para hoje. Marcada "Não fiz", ela fica fechada no dia dela, e deixa
  de ser atrasada.
- **Concluída** continua visível, riscada.
- **Tempo realizado** (v3.2, fase 55): concluir registra o planejado, e o
  tempo diferente se corrige depois, na concluída com duração (com hora, ou
  de dia inteiro com duração); a sem duração conclui inteira. Ele torna o
  concluído proporcional (§4.1 e §4.4). Desmarcar a conclusão, marcar "Não
  fiz" numa concluída e a edição que deixa a tarefa sem duração o apagam;
  mudar a duração planejada o mantém, e a proporção muda. Na repetida, vale
  por ocorrência, sem perguntar o escopo, e o desfazer cobre a correção.
- **"Não fiz"** fecha a tarefa sem concluí-la: ela fica no dia dela e conta
  como não concluída, como a pendente; futura, já conta (§4.1). Desmarcar a
  devolve à pendente. Os dois estados não convivem: concluir uma "Não fiz"
  a deixa concluída, e marcar "Não fiz" numa concluída tira a conclusão.
  Na repetida, vale por ocorrência, como a conclusão, sem perguntar o
  escopo. O desfazer cobre a ação (§5.9).
- **Excluir** apaga, com desfazer (§5.9).
- **Ligada ao backlog** (v3.1, fase 47): a avulsa que o Agendar, o
  "Concluir" ou o "Não fiz e agendar de novo" de um item do backlog cria
  guarda o item de que veio e **não se repete** (pôr repetição nela é
  recusado). Fora isso, é uma tarefa como as outras: conta na
  produtividade, se conclui, se marca "Não fiz", se move, se edita e se
  exclui, e editá-la não muda o item, nem editar o item muda a tarefa já
  agendada. Excluir o item deixa as tarefas dele na agenda, sem a ligação.
  A **situação do item segue as
  tarefas ligadas**, na mesma alteração: com alguma ligada concluída, o
  item fica concluído; sem nenhuma, volta ao quadro, no lugar em que
  estava; o descartado não muda, e restaurá-lo aplica a mesma regra.
  Concluir a ligada conclui o item;
  desmarcá-la, marcar "Não fiz" nela concluída ou excluí-la o devolve. O
  "Não fiz" na pendente deixa o item sem agenda, com a tentativa no
  histórico; excluir a tentativa a tira dele. Um agendamento pendente por
  item: desmarcar uma ligada quando o item já tem outra pendente é
  recusado.

## 3. Repetição

Como no Google. O seletor de repetição oferece atalhos calculados a partir da
data da tarefa. Para uma terça-feira, 06/10/2026:

- Não se repete
- Diariamente
- Semanal: cada terça-feira
- Mensal na primeira terça-feira (quando a data cai na última semana do mês,
  aparece também "na última"; na quinta ocorrência do dia da semana no mês,
  só "na última")
- Anual em 6 de outubro
- Todos os dias úteis (segunda a sexta-feira)
- Personalizar…

Os textos são os desta lista.

**Personalizar:** repetir a cada *N* dias, semanas, meses ou anos. Na semana,
escolhe os dias (D S T Q Q S S). No mês, "no dia 6" ou "na primeira terça"
(ou "na última"). Termina: nunca, em uma data, ou após *N* ocorrências.

**Semântica** — a do RFC 5545, que é a do Google:

- Mensal no dia 31: os meses sem dia 31 ficam sem ocorrência. Anual em 29/02:
  só nos anos bissextos.
- "Termina em" uma data inclui essa data.
- A semana começa no domingo (`WKST=SU`). Isso define como "a cada 2 semanas"
  conta as semanas.
- **A data da tarefa é a primeira ocorrência.** Se a regra não casa com ela
  (ex.: terça com "semanal às segundas e quartas"), a data passa a ser a
  primeira data posterior que casa, ao salvar.
- "Após *N* ocorrências" conta a partir da primeira.

**Cada ocorrência** é identificada pela tarefa mais a sua data original. Ela é
concluída sozinha, e pode ser editada, movida ou excluída sozinha.

### 3.1 Escopos

Editar, mover ou excluir uma ocorrência pergunta, como no Google: **"Esta
tarefa"**, **"Esta e as seguintes"** ou **"Todas as tarefas"**.

Os campos que os escopos carregam são o título, a descrição, a data, a hora,
o **término**, a **duração** da de dia inteiro, o peso e a **categoria**. O
término segue os escopos como a hora: em "Esta tarefa" ele é um campo da
ocorrência; em "Esta e as seguintes" e "Todas", da série. Mudar a hora sem
mudar o término mantém a duração da ocorrência que você editou ou arrastou
(§5.8). A duração da de dia inteiro (v3.2) anda como o término: da
ocorrência em "Esta tarefa", da série nas outras; levar ao dia inteiro guarda
a da ocorrência que você editou ou arrastou, e pôr e tirar a repetição a
levam junto. A categoria segue os escopos
como o peso: "Esta tarefa" a muda só na ocorrência, e "Esta e as seguintes" e
"Todas", na série. "Esta e as seguintes" leva a categoria da série para a
série nova, mesmo arquivada.

- **Esta tarefa:** muda só essa ocorrência. Mudar a repetição não oferece
  este escopo.
- **Esta e as seguintes:** a série original termina na véspera, e nasce uma
  série nova a partir dessa ocorrência, com os valores novos. As conclusões e
  exclusões da série original, dessa data em diante, passam para a série nova
  sempre que a data correspondente existir nela. Se a data andou *d* dias, a
  data correspondente também anda *d*. As edições individuais dessas
  ocorrências são descartadas. Sem repetição nova, a regra anda junto com a
  ocorrência; uma repetição escolhida vale como veio, a partir da data nova,
  mesmo igual à da série quando a data muda. Na primeira ocorrência, este
  escopo é o mesmo que "Todas".
- **Todas as tarefas:** muda a série. A regra fica ancorada na ocorrência
  que você editou ou arrastou, na data nova dela. O dia do mês, o dia da
  semana da mensal, o dia e o mês da anual e a contagem do "a cada *N*" saem
  dela (ou da primeira data seguinte que casa com a regra, como no início de
  uma série). Uma repetição escolhida vale como veio, mesmo igual à da série
  quando a data muda: "Todos os dias úteis" continua de segunda a sexta. Sem
  repetição nova, a regra da série anda junto com a ocorrência. A série
  continua desde o começo, na primeira data dessa regra a partir do início
  (andado *d* dias, se a ocorrência andou *d*), e o "após *N* ocorrências"
  conta dali. Por isso, um "após *N*" pode terminar a série antes da
  ocorrência editada, e ela some. Numa diária desde 01/10, "Anual em 6 de
  outubro" pedida na de 06/10 começa em 06/10, e as de 01 a 05/10 somem, com
  as conclusões delas.
  As edições individuais são descartadas. As conclusões e exclusões andam *d*
  e ficam onde a data continua existindo na regra. Mudar só o título, a
  hora, o término, o peso ou a descrição, sem mudar a data nem a
  repetição, deixa a
  regra e o início como estão.
- **Excluir:** "Esta" faz a ocorrência sumir; "Esta e as seguintes" termina
  a série na véspera; "Todas" apaga a série.
- **Série sem ocorrência visível é apagada.** Se uma operação deixa a série
  sem nenhuma ocorrência que apareça (todas as que sobraram estão excluídas,
  ou o término cortou todas), a série é apagada, como em "Todas". Uma
  ocorrência movida ou editada conta como visível. Uma **edição** que
  deixaria assim a série que continua (a de "Todas" ou a nova de "Esta e as
  seguintes") é recusada, sem mudar nada: editar não faz a tarefa sumir.
- **Mover com "Todas":** a regra anda junto com a ocorrência: os dias da
  semana da regra andam *d* dias, e o dia do mês, o dia e o mês da anual e
  a contagem do "a cada *N*" saem da data nova. A hora e o término
  novos valem para todas. A ocorrência arrastada fica onde foi solta, a menos que o "após
  *N*" termine a série antes dela: na mensal no dia 15, arrastar 15/11 para
  05/12 põe a série no dia 5. Na diária e na semanal de toda semana, as
  outras andam exatamente *d* dias. Na mensal, na anual e na semanal a cada
  *N* semanas, podem não andar: na semanal, a contagem das semanas passa a
  partir da semana da data nova, e um dia da regra que, andado *d* dias,
  passa do sábado muda de semana. Uma conclusão cuja data andada não existe
  na regra nova some.
- **Tirar a repetição** ("Não se repete"): com "Esta e as seguintes", a série
  termina na véspera e a ocorrência vira tarefa avulsa. Com "Todas", a série
  vira uma tarefa avulsa na data de início dela.
- **Pôr repetição numa avulsa:** ela vira a primeira ocorrência da série.
  Se estava concluída, a primeira ocorrência nasce concluída.
- **O "Não fiz" anda como a conclusão** (v2.1), em todo escopo: "Esta e as
  seguintes" o passa para a série nova, "Todas" o anda *d* dias e ele fica
  onde a data continua existindo, e mover a tarefa ou a ocorrência o leva
  junto. Pôr repetição numa avulsa "Não fiz" faz a primeira ocorrência
  nascer "Não fiz"; tirar a repetição faz a avulsa nascer "Não fiz" se a
  ocorrência de onde ela vem estava. Excluir com "Esta tarefa" guarda a
  marca na linha da ocorrência, como guarda a conclusão.
- **O tempo realizado anda com a conclusão** (v3.2), como o "Não fiz": "Esta
  e as seguintes" o passa para a série nova, "Todas" o anda *d* dias, e
  mover, pôr e tirar a repetição o levam junto. Onde a ocorrência fica sem
  duração (a série nova sem ela, ou a edição "Esta tarefa" descartada que a
  dava), ela continua concluída, sem o tempo. Excluir com "Esta tarefa"
  guarda o tempo na linha, com a conclusão.

O motivo de preservar as conclusões em "Esta e as seguintes" é a
produtividade: editar uma tarefa diária a partir de uma data no passado não
pode apagar o que já foi feito.

## 4. Produtividade

### 4.1 A regra

Para um período de `de` a `até` (os dois inclusos) e o **agora** do
navegador (o dia de hoje e a hora):

1. **Ocorrências do período:** as tarefas avulsas e as ocorrências de
   repetidas, menos as excluídas, cuja data efetiva cai no período. A data
   efetiva de uma ocorrência movida é a data nova.
2. **Contam:** as que **já terminaram** no agora, em qualquer estado:
   pendentes, concluídas ou marcadas "Não fiz" (§2). A com hora termina no
   término: a das 14:00 às 14:30 conta a partir das 14:30, e a que atravessa
   a meia-noite (ou termina às 00:00) conta no término do dia seguinte,
   ainda no período do dia do início. A sem hora, com ou sem duração,
   termina no fim do dia dela e conta a partir do dia seguinte. A que ainda
   não terminou não conta, nem concluída: concluir cedo só aparece no % quando
   o término chega. *(Ajuste de 11/11/2026, §11: até ele, contavam as de data
   até hoje, inclusive, e as futuras já concluídas ou marcadas "Não fiz".)*
3. **Produtividade** = soma dos pesos das concluídas que contam ÷ soma dos
   pesos de todas as que contam. A "Não fiz" entra só no divisor. A
   concluída com tempo realizado (§2, v3.2) soma, no lugar do peso, o peso ×
   realizado ÷ planejado, com teto no peso: peso 5 em 5 h feita em 4 h vale
   4; em 6 h, 5. A API soma em milésimos inteiros (o de cada ocorrência,
   arredondado para baixo), e os pontos concluídos saem com até três casas
   (`4.166`). A tela os mostra com uma casa, arredondada para baixo, sem o
   ",0" ("4,1 de 5 pontos", "4 de 5 pontos"; fase 58).
4. Nenhuma conta → **"—"**.
5. O percentual é inteiro, **arredondado para baixo**: 100% só quando tudo o
   que conta está concluído inteiro.

Uma tarefa atrasada concluída depois conta normalmente no período dela. A
produtividade de um período passado pode subir quando você limpa as
pendências dele.

**Exemplo.** Semana de 04 a 10/10/2026, agora é terça, 06/10, 10:00:

| Dia | Tarefa | Peso | Situação | Conta? |
|---|---|---|---|---|
| dom 04 | A | 5 | concluída | sim |
| seg 05 | B | 3 | pendente (atrasada) | sim |
| ter 06 | C | 8 | concluída, sem hora | não (o dia não acabou) |
| ter 06 | D | 2 | pendente, 14:00–14:30 | não (termina às 14:30) |
| qua 07 | E | 5 | concluída (adiantada) | não |
| qui 08 | F | 10 | pendente | não (futura) |

Concluídas 5; total 5 + 3 = 8; 5 ÷ 8 = 62,5%, exibido como **62%**. Às
14:30, a D passa a contar: 5 ÷ 10 = **50%**. Na quarta, à 00:00, a C entra:
13 ÷ 18 = 72,22%, **72%**; na quinta, a E: 18 ÷ 23 = 78,26%, **78%** (o
número da terça até o ajuste de 11/11/2026). Esse exemplo é a massa de
teste (fases 06 e 11).

**O "Não fiz" no exemplo** (v2.1). Marcar "Não fiz" na F (quinta, peso 10,
futura) não muda nada até ela terminar, no fim da quinta: na sexta, a
semana vai a 18 ÷ 33 = 54,55%, **54%**. Marcar "Não fiz" na B (segunda,
peso 3, atrasada) deixa a semana em **62%**: ela já contava. O % por dia
(§4.3) aparece só nos dias antes de hoje, com o que já terminou neles: a
futura "Não fiz" não aparece no dia dela até ele passar.

### 4.2 Os períodos

| Onde | Período |
|---|---|
| visão Dia | o dia |
| visão Semana | de domingo a sábado da semana exibida |
| Análise, Semana e Mês | a Semana, a mesma da agenda; o Mês, do dia 1 ao último dia do mês |
| Análise, Ano | de 01/01 a 31/12 |
| Análise, Personalizado | `de` e `até` escolhidos nos campos dela (§5.11), os dois inclusos, com no máximo `PERIODO_MAXIMO_DIAS` entre eles |

### 4.3 Onde aparece

- **Cabeçalho:** um "78%" compacto ao lado do título do período, sempre
  visível, mesmo com a gaveta de navegação recolhida. Na Agenda, o do
  período da visão; na Análise, o do período dela (§5.11).
- **Painel "Produtividade"** na gaveta da Agenda, abaixo dos links das telas,
  no lugar que no Google é de "Os meus calendários". Mostra o percentual, uma
  barra e "18 de 23 pontos" do período exibido (o concluído com uma casa,
  para baixo: "17,6 de 23 pontos", fase 58; o singular segue o total) e,
  abaixo deles, a pizza do planejado. É uma seção recolhível, que começa
  aberta: o título com a seta recolhe e mostra a seção inteira, com o
  percentual, a barra, os pontos, o "Planejado", a pizza e a legenda (v3.2,
  fase 60); o indicador do cabeçalho fica. O período personalizado não fica
  mais aqui: é o Personalizado da Análise (§5.11), com as mesmas validações
  da calculadora que o painel tinha.
- **Pizza do planejado**, dentro do painel, abaixo dos pontos: o planejado
  do período exibido, por categoria, só em pontos, com o rótulo "Planejado ·
  4–10 out." ("6 out." no Dia), o detalhe no hover ("Todas as tarefas da semana,
  inclusive as futuras.") e a legenda embaixo, com o nome e os pontos de cada
  categoria. As fatias são as da Análise (§5.11: o nome acessível, o tooltip,
  a parte da pizza e a cor), sem detalhe ao clicar, e o vão entre elas é o
  fundo da gaveta. Sem tarefas no período: "Nenhuma tarefa neste período.".
- **Painel "Metas da semana"** na gaveta da Agenda, abaixo da Produtividade
  (v3.2, fase 60): uma seção recolhível própria, com o mesmo cabeçalho e a
  mesma seta, que começa aberta e recolhe sozinha. Mostra as metas da semana
  exibida (no Dia, a semana do dia), de `GET /metas/semana` (§4.5), na ordem
  da API: primeiro as semanais que valiam naquela semana, com o número dela e
  o valor que valia nela (numa semana anterior à criação, a meta não
  aparece); depois as de período fixo que cruzam a semana, com o número do
  período inteiro e o fim. Cada meta numa linha: o alvo, com o quadradinho da
  cor da categoria ("FAR › Habilidades sociais"; "Todas as tarefas", sem cor),
  o veredito à direita ("✓" na atingida, "✗" na não atingida, "Sem tarefas"
  na neutra, nada em andamento nem na que ainda não começou), a barrinha (o número sobre o valor, cheia no
  valor, na cor do alvo) e o número na unidade da medida: "72% de 80%" ("— de
  80%" sem nada que conte), "2 de 3 vezes" ("1 de 1 vez"), "6 h 30 de 10 h"
  (as durações da Análise, §5.11); na fixa, com o fim, "76% de 80% · até
  31/12" (com o ano quando não é o de hoje: "até 15/01/2027"; a mesma semana
  diz o mesmo em qualquer dia dela, também na que vira o ano). A tela
  não conta nem julga nada. Sem metas: "Nenhuma meta nesta semana."; se a
  carga falha, "Não foi possível carregar as metas.", sem as metas de outra
  semana. O histórico das semanais fica só na tela Metas.
- **Por dia, nas grades:** no canto do cabeçalho de cada coluna do Dia e da
  Semana, um número discreto, que depende do dia:
  - **antes de hoje**, o % do dia, se ele tem alguma tarefa que conta, com
    "8 de 10 pontos" no hover;
  - **de hoje em diante**, a **carga planejada** do dia (escopo v2.1 §2):
    "12 pts · 5 h". Os números são o planejado da Análise (§4.4), dia a dia,
    de `GET /analise/dias`: os pontos somam os pesos de todas as tarefas do
    dia, concluídas ou não; as horas, as durações das que têm horário e das
    de dia inteiro com duração (v3.2), e a que atravessa a meia-noite conta
    inteira no dia do início. A de dia inteiro sem duração entra nos pontos
    e fica fora das horas. As horas vêm no formato
    da Análise (§5.11: "5 h 30", "45 min"), e um ponto é "1 pt". O dia em
    que nenhuma tarefa tem duração (só as de dia inteiro sem duração) mostra
    só os pontos ("3 pts"), e o dia sem tarefa não mostra nada. O hover diz o que a carga soma: "Planejado: 12
    pontos e 5 h. Horas: só tarefas com duração (2 sem duração fora).",
    sem o parêntese quando todas têm duração, e sem a segunda frase
    quando nenhuma tem (fase 56). Quando não cabe numa linha ao lado do nome
    do dia (a Semana numa tela comum de notebook, com a gaveta aberta),
    quebra em duas: os
    pontos em cima e as horas embaixo, sem cobrir o nome nem o número. Nunca
    passa de duas linhas (o "·" some na quebra e não desce sozinho): na
    coluna mais estreita do largo (a Semana a 1024 px, com a gaveta aberta)
    ela continua acima do número, e a parte que não cabe na largura é
    cortada pela direita, com reticências ("10 …" sobre "30 …" a 1024 px),
    nunca pela esquerda
    (que mostraria outro número); o nome e o hover continuam com a carga
    inteira.

  **No compacto** (§5.2, fase 41), o Dia tem o canto do largo, com a carga
  inteira. Na Semana, as colunas têm uns 50 px e o canto não cabe ao lado do
  nome: ele desce para baixo do número (que fica menor), centrado, e mostra
  só o % (antes de hoje) ou os pontos da carga ("12 pts", sem as horas), com
  o mesmo nome acessível e o mesmo hover do largo (a carga inteira).

  A Análise não mostra nem o % por dia nem a carga, e não os pede.

Tudo atualiza na hora (a pizza do planejado, a carga e as metas da semana
também), depois de criar, concluir, corrigir o tempo realizado (§5.6), editar,
mover, excluir e desfazer. E a cada `CADENCIA_RELOGIO_MS`, com a tela
aberta, a produtividade, o % por dia, as metas e os números da Análise são
pedidos de novo com a hora nova (ajuste de 11/11/2026): a tarefa que termina
entra na conta em até um minuto, sem recarregar a página, e o número de antes
fica até o novo chegar. Também na virada do dia com a agenda aberta (à meia-noite, ou quando
a máquina volta da suspensão num dia novo), o hoje muda sozinho: em até
`CADENCIA_RELOGIO_MS`, ou na hora em que a página volta a ficar visível. Mudam
o destaque de hoje, a produtividade, o % por dia, as metas da semana
(consultadas de novo com o hoje novo), os números da Análise e o destino do
"Hoje". No Dia e na Semana, o dia que acabou passa da carga ao %,
e o novo hoje passa a mostrar a carga. A visão exibida fica onde está: quem olha a semana que
acabou continua nela, e o "Hoje" leva à nova.

### 4.4 Por categoria

A Análise (escopo v2 §2 e §5) separa a produtividade por categoria, para
mostrar no que você tem se empenhado mais. Para um período e o dia de hoje, as
ocorrências são as da regra do §4.1 (1): sem as excluídas, na data efetiva. A
tarefa que atravessa a meia-noite pertence inteira ao dia do início: a da
véspera do período não entra, e a do último dia entra inteira, mesmo com a
manhã no período seguinte.

| Número | Pontos | Horas |
|---|---|---|
| **planejado** | soma dos pesos de **todas** as ocorrências do período, inclusive as futuras pendentes | soma das durações das que têm duração: com hora, ou de dia inteiro com ela |
| **concluído** | soma dos pesos das concluídas que já terminaram (§4.1, 2), proporcionais ao tempo realizado, com teto no peso (§4.1) | soma do tempo realizado das concluídas com duração que já terminaram, **sem teto** (a duração, sem tempo informado) |
| **contam** | soma dos pesos das que contam (§4.1, 2: as que já terminaram, em qualquer estado) | o mesmo, em duração |
| **cumprimento** | concluído ÷ contam, inteiro arredondado para baixo, e "—" quando nada conta: é a produtividade da categoria | o mesmo, em duração; passa de 100 quando o realizado passa do planejado |

- **Horas:** a duração vai do início ao término (§2), em minutos inteiros, e
  conta inteira no dia do início. A de dia inteiro com duração (v3.2) entra
  com ela, inteira no dia dela. A de dia inteiro sem duração conta nos pontos
  e fica fora das horas, e a Análise diz quantas ficaram fora (o campo
  `diaInteiro` da API, que guardou o nome de quando toda tarefa de dia
  inteiro ficava fora).
- **Categoria e subcategoria**, na árvore atual: mover uma subcategoria leva o
  histórico junto. A categoria soma o que está nela e nas subcategorias; o que
  está direto nela é a linha "geral" do detalhe ("Saúde (geral)"). As
  arquivadas com tarefas no período aparecem normalmente; as categorias sem
  nenhuma ocorrência no período não aparecem.
- **O "Não fiz"** (v2.1) conta como não concluída: quando termina, entra no
  contam e fica fora do concluído. O planejado e as fatias não mudam, e o
  efeito aparece só no cumprimento.
- **Igualdade com o painel:** as categorias somam exatamente o "N de M pontos"
  do painel do mesmo período: o concluído delas é o N, e o contam é o M. Com
  o tempo realizado (v3.2), a soma é a dos milésimos, a mesma do painel.
- **O tempo realizado** (v3.2, fase 55) muda só o concluído: em pontos,
  proporcional, com teto no peso; em horas, o realizado, sem teto (a tarefa
  de 5 h feita em 6 h soma 6 h no concluído e 5 h no planejado e no
  contam). O planejado, o contam e a carga continuam o planejado.
- **Num período que já passou,** o planejado e o contam são iguais.
- **Fatias** (as barras empilhadas do concluído): o período se fatia pelo
  tamanho, em dias contando as pontas: até `FATIA_DIARIA_MAXIMA_DIAS`, por dia
  (a Semana: 7 fatias); até `FATIA_SEMANAL_MAXIMA_DIAS`, por semana de domingo
  a sábado (o Mês: as semanas, a primeira e a última cortadas nas bordas);
  acima, por mês (o Ano: 12). O Personalizado segue a mesma regra. Cada fatia
  traz o concluído de cada categoria, em pontos e em minutos (com o tempo
  realizado e só o que já terminou, como na tabela); no detalhe de uma categoria, o de cada
  subcategoria dela e o da "geral".
- **Carga por dia** (escopo v2.1 §2): o planejado, dia a dia. Para cada dia
  do período com alguma ocorrência, as ocorrências são as do planejado: todas
  as do dia, de qualquer estado (as concluídas inclusive), sem as excluídas,
  na data efetiva. Os **pontos** somam os pesos; os **minutos**, as durações
  das que têm hora, inteiras no dia do início (a da véspera não entra, e a do
  último dia entra inteira), e as das de dia inteiro com duração, no dia
  delas; e **dia inteiro** conta as sem duração, que entram nos pontos e
  ficam fora das horas. O dia sem nada não vem, e a carga
  não depende de hoje. **Igualdade com a Análise:** no mesmo período, os dias
  somam o planejado do total, em pontos e em horas, e a contagem de dia
  inteiro dele.

**Exemplo.** Semana de 04 a 10/10/2026, agora é quarta, 07/10, de manhã.
Carreira tem 100 pontos na semana, 80 deles já terminados (os de domingo a
terça), e 50 concluídos: planejado **100**, contam **80** ("Até agora" na
tabela), concluído **50**, cumprimento **62%** (50 de 80). A tarefa de quinta
entra no planejado e fica fora do cumprimento até terminar, concluída ou não.

### 4.5 As metas (v3.2)

Uma meta (escopo v3.2 §3) combina um alvo (todas as tarefas, uma categoria
com as subcategorias dela, ou uma subcategoria), uma medida (produtividade,
vezes ou horas) e um período (toda semana, de domingo a sábado, ou um
período fixo, `de` e `até`). O progresso é da API (fase 57): sai das
tarefas a cada consulta, com o agora do navegador (o dia julga os períodos;
a hora diz o que já terminou, §4.1), e nada dele se guarda.
Por isso uma semana passada muda de veredito quando se conclui depois uma
tarefa atrasada dela.

- **As ocorrências** são as da Análise (§4.4): sem as excluídas, na data
  efetiva, a que atravessa a meia-noite inteira no dia do início, só as do
  período. O alvo filtra na árvore atual: mover uma subcategoria leva o
  histórico junto.
- **As medidas**, num período e com o agora, pelas mesmas somas da Análise,
  só com o que já terminou (§4.1, 2):
  - **produtividade:** o cumprimento em pontos do alvo (§4.1, com os pontos
    proporcionais ao tempo realizado), inteiro, para baixo, ou nada ("—")
    quando nada conta;
  - **vezes:** quantas ocorrências do alvo estão concluídas e já terminaram,
    também a feita em menos tempo e a adiantada (quando ela termina); duas
    no mesmo dia são duas, e a "Não fiz" não conta;
  - **horas:** os minutos de tempo realizado das concluídas do alvo que já
    terminaram, sem teto (o concluído em horas da Análise); a sem duração
    não soma.
- **O valor** de um período é o da última vigência que começou até o
  primeiro dia dele. Na semanal, a primeira vigência é a do `de`; na fixa, há
  uma só.
- **O veredito** de um período, contra o valor dele:
  - **futura**, enquanto o período não começou (`de` depois de hoje);
  - **depois de acabar** (`até` antes de hoje), **atingida** se o número
    chega ao valor e **não atingida** se não;
  - **em andamento**, vezes e horas que já chegaram ao valor são
    **atingida** (só sobem), e o resto **em andamento**; a produtividade
    sobe e desce e fica em andamento até o fim;
  - a produtividade sem nada que conte é **neutra**, durante e depois. Em
    vezes e horas, zero é zero.
- **A situação:** encerrada (a semanal com `até`, ou a fixa com o `até`
  antes de hoje), futura (a que começa depois de hoje) ou em andamento.
- **O período atual:** na semanal em andamento, a semana de hoje; na
  encerrada, a última semana; na que começa depois de hoje, a primeira; na
  fixa, o período dela.
- **O histórico da semanal:** uma entrada por semana, do domingo do `de` até
  a semana anterior à do período atual (a de hoje, ou a última, na
  encerrada), da mais recente para a mais antiga, cada uma com o valor que
  valia nela. O período atual e o histórico dão juntos todas as semanas da
  meta, sem repetir nenhuma: a encerrada de uma semana só fica com o
  histórico vazio.
- **O painel "Metas da semana"** (escopo v3.2 §4.2): na semana de domingo a
  sábado que contém o dia pedido, primeiro as semanais que valiam nela (o
  `de` até o sábado e o `até` vazio ou a partir do domingo), com o número e
  o veredito daquela semana e o valor que valia nela; depois as fixas que
  cruzam a semana, com o número e o veredito do período inteiro, contados
  com o que já terminou no agora, os mesmos da tela Metas. Cada grupo na ordem de criação.
- **A montagem:** as ocorrências de todas as metas do usuário se montam de
  uma vez, nos períodos juntos onde se cruzam, em pedaços de no máximo
  `PERIODO_MAXIMO_DIAS`, e se repartem por semana e por período fixo. A
  semanal com mais de dez anos traz o histórico inteiro.

**Exemplo** (escopo v3.2 §3.1). "Atividade física · 3 vezes · toda semana",
na semana de 01 a 07/11/2026: segunda, Corrida e Alongamento concluídas;
quarta, Corrida concluída em 20 dos 40 min; sexta, Musculação "Não fiz".
São 3 vezes: a meta está **atingida** desde quarta.

## 5. Telas

Dois layouts, pela largura da janela (escopo v3 §1): de
`LARGURA_LAYOUT_LARGO_PX` (1024 px) em diante, o **largo**, que é o que este
documento descreve; abaixo, o **compacto**, o do celular (em pé ou deitado) e
o de uma janela estreita no PC. É o mesmo app, na mesma URL: a largura
decide, e cruzá-la muda a arrumação na hora, sem recarregar. No compacto, a
casca se rearruma (§5.2), e a página não rola na horizontal. Texto em pt-BR,
com acento.

Depois do login (§5.1), as telas são cinco, todas na casca (§5.2): a
Agenda (§5.3 a §5.9), o Backlog (§5.13, desde a v3.1), as Metas (§5.14,
desde a v3.2), a Análise (§5.11) e Categorias (§5.10).

O que muda com o **toque** depende do tipo do ponteiro (o dedo), e não da
largura. O toque simples faz o que o clique faz, e o único gesto do toque é o
toque longo, que arrasta uma tarefa (§5.8) ou um cartão do backlog (§5.13):
não há deslizar para trocar de
dia, pinça nem puxar para atualizar. O detalhe que mora no hover (o "8 de 10
pontos" do % do dia, o que a carga soma, o detalhe das colunas da Análise)
não tem equivalente no toque: no celular, ficam os números à vista (escopo
v3 §1).

### 5.1 Login

E-mail e senha. Não imita tela do Google. Sem cadastro: o usuário é criado por
`pnpm usuario:criar`. Se a sessão expira no meio do uso, o app volta ao login
e, depois de entrar, retorna à tela em que estava.

### 5.2 Casca

A moldura comum das cinco telas, **Agenda**, **Backlog** (§5.13, desde a
v3.1), **Metas** (§5.14, desde a v3.2), **Análise** e **Categorias**:
cabeçalho, gaveta de navegação e o painel principal. Trocar de tela não a
remonta.

- **Cabeçalho:** em todas as telas, ≡ (recolhe e mostra a gaveta), ícone e
  nome "Agenda" e o menu do usuário (o avatar), com "Preferências" (§5.12) e
  "Sair". Entre eles, os controles da
  tela aberta. Na Agenda: "Hoje", ‹ ›, título do período no formato do Google
  ("outubro de 2026", "set. – out. de 2026", "6 de outubro de 2026"),
  indicador de produtividade e seletor Dia / Semana. Na Análise, o
  mesmo molde: "Hoje", ‹ ›, o título do período ("4 – 10 de out. de 2026",
  "outubro de 2026", "2026", "1 – 6 de out. de 2026"), o indicador de
  produtividade do período e o seletor Semana / Mês / Ano / Personalizado no
  lugar do Dia / Semana; no Personalizado, sem "Hoje" e sem ‹ › (§5.11).
  No Backlog, nas Metas e em Categorias, só o título da tela ("Backlog",
  "Metas", "Categorias"), sem período e sem indicador.
- **Gaveta de navegação:** no lugar da barra lateral do Google. Começa aberta,
  empurrando o conteúdo; o ≡ a recolhe e mostra, e o estado vale para todas
  as telas (trocar de tela, de visão ou de data não o perde; recarregar a
  página a mostra de novo). No topo, os links **Agenda**, **Backlog**,
  **Metas** (com o ícone de alvo), **Análise** e **Categorias**, nessa ordem,
  com o da tela aberta marcado. Na Agenda, abaixo deles, o painel
  Produtividade, com a pizza do planejado do período exibido dentro dele, e,
  abaixo, o painel Metas da semana (§4.3), cada um uma seção que recolhe
  sozinha; no Backlog, nas Metas, na Análise e em Categorias, só os links.
  - **Agenda** volta à última visão e data da agenda aberta na aba (em
    memória), ou à raiz;
  - **Backlog** abre `/backlog`;
  - **Metas** abre `/metas`;
  - **Análise** abre a semana do dia ou da semana exibida. Do Backlog, das
    Metas e de Categorias, a da última agenda aberta, ou a semana de hoje;
  - **Categorias** abre `/categorias`.
- **URL:** reflete a tela, a visão e a data. Agenda: `/dia/2026/10/6` e
  `/semana/2026/10/6`; a raiz `/` abre a visão inicial das
  Preferências no dia de hoje (a Semana, se nada foi escolhido; §5.12).
  `/mes/2026/10/6`, da visão Mês que saiu na v3, leva à semana da mesma
  data (`/semana/2026/10/6`), sem ficar no histórico; sem data, ou com uma
  que não vale, à raiz.
  Backlog: `/backlog`. Metas: `/metas`. Categorias: `/categorias`. Análise: `/analise/semana/2026/10/6`,
  `/analise/mes/2026/10/6` e `/analise/ano/2026/10/6` (a data de referência,
  como na agenda) e `/analise/personalizado/2026-10-01/2026-10-06`; sem
  período, ou com um que não vale (data que não existe, `de` depois de `até`,
  mais de `PERIODO_MAXIMO_DIAS`), vai para a semana de hoje. Voltar e avançar
  do navegador funcionam.
- **No compacto** (abaixo de `LARGURA_LAYOUT_LARGO_PX`; escopo v3 §2):
  - o **cabeçalho** tem duas linhas. Na primeira, ≡, o título da tela, o
    indicador de produtividade e, à direita, o avatar, sem o ícone e sem o
    nome "Agenda". Na Agenda, o título é o curto: "6 de out. de 2026" no Dia;
    "out. de 2026", "set. – out. de 2026" e "dez. de 2026 – jan. de 2027" na
    Semana. Na Análise, os títulos de sempre. Se o título não couber na
    primeira linha (a semana que vira o ano, numa tela estreita), é cortado
    com reticências, e o indicador e o avatar continuam nela. Na segunda
    linha, "Hoje", ‹ › e, à direita, o seletor (na Análise, o de período). No
    Backlog, nas Metas e em Categorias, só a primeira linha;
  - a **gaveta** é uma folha sobre o conteúdo, pela esquerda, com o fundo
    escurecido, **fechada por padrão**. No topo dela, o ≡ e o nome "Agenda",
    no mesmo lugar em que estariam no cabeçalho. O ≡ a abre e a fecha; tocar
    num link, no fundo ou Esc também a fecham. O conteúdo é o do largo: os
    links e, na Agenda, o painel Produtividade (com a pizza do planejado) e
    o painel Metas da semana, abaixo dele, sem rolar na horizontal. O
    estado da folha não é o da gaveta do largo: cruzar a largura não leva um
    para o outro, e quem volta ao compacto encontra a folha fechada;
  - o **painel principal** ocupa a largura toda, sem as margens e os cantos
    arredondados do largo;
  - nem a casca nem o login rolam na horizontal.

### 5.3 Visões Dia e Semana

Faixa "dia inteiro" no topo, para as tarefas sem hora. A que tem duração
(§2) a mostra depois do título, no formato da Análise (§5.11): "Estudar ·
2 h", "Ler · 45 min" (fase 56); o nome acessível continua o título, e na
Semana compacta o texto é cortado pela largura, como o título. Ela cresce até
`LINHAS_FAIXA_RECOLHIDA` linhas; num dia com mais, mostra as primeiras e
"+N mais", que expande a faixa inteira (e um botão na calha a recolhe), como a
Semana do Google. Grade de 00 h a 24 h. A tarefa com hora é um bloco do
início ao término, como no Google; abaixo de `MINUTOS_MINIMOS_BLOCO`, o bloco
fica com essa altura, para caber o título (a tarefa de 10 min ocupa 30 na
grade). O bloco nunca passa de 24:00: perto da meia-noite, a altura mínima
não atravessa para o dia seguinte (a noite de 23:50 – 00:20 é desenhada com
10 min, e a manhã, de 00:00 às 00:30, com 30). O texto do bloco também segue o Google: o título e o intervalo
("14:00 – 16:30") quando cabem em duas linhas; no bloco curto, o título e o
início numa linha só. Blocos **desenhados** que se cruzam ficam lado a lado e
dividem a largura, salvo os que se juntam no bloco agrupado (abaixo); encostar
não sobrepõe (14:00 – 15:00 e 15:00 – 16:00 ficam cada um com a largura toda,
e 14:00 – 14:10 fica ao lado da das 14:15 de outra categoria, porque é
desenhada até 14:30). A tarefa que atravessa a meia-noite (23:00 – 07:00)
aparece nas duas colunas, quando as duas estão na tela: de 23:00 a 24:00 na
do dia do início e de 00:00 a 07:00 na do dia seguinte, as duas com o
intervalo inteiro e cada uma no lado a lado da sua coluna. A manhã do
primeiro dia da tela vem da véspera, que `GET /ocorrencias` traz (a semana de
11 a 17/10 mostra, no domingo 11, a manhã da tarefa de sábado 10/10 às
23:00). Clicar em qualquer das partes abre os detalhes; a manhã não se
arrasta (§5.8). A que termina à
00:00 em ponto fica inteira no dia do início. Isso revoga o bloco de altura
fixa da v1.
Cada tarefa tem a cor da categoria dela, e a subcategoria usa a da categoria
(escopo §1): o bloco com hora, as duas partes da que atravessa a meia-noite
e a tarefa da faixa "dia inteiro" têm o fundo da cor e o texto em contraste
(§6). A concluída continua riscada, com a cor esmaecida. A "Não fiz" (§2)
fica em contorno, sem riscado: o fundo vazio (aparece a grade), a borda na
cor da categoria e o ✕ como ícone, antes do título, com o texto e o
✕ na cor de texto do tema (§6). Vale para o bloco, para as duas partes da
meia-noite e para a faixa "dia inteiro". O bloco que anda no arraste (§5.8)
tem a cor da tarefa (em contorno, na "Não fiz"); o fantasma da criação
(§5.5) fica com a cor neutra, porque não espera a escolha da categoria.

**O ícone da tarefa** (ajuste da v2.1, 16/10/2026), antes do título, diz em
que pé ela está e a alterna: o círculo vazio na pendente, o círculo com o ✓
na concluída e o ✕ na "Não fiz". Um clique nele leva a pendente a
concluída, a concluída a "Não fiz" e a "Não fiz" de volta a pendente, sem
abrir os detalhes (§2: marcar "Não fiz" numa concluída tira a conclusão). Na
repetida, vale só para a ocorrência, sem perguntar o escopo, como nos
detalhes (§5.6). Cada passo tem o aviso de desfazer (§5.9), e a falha vai
para o mesmo canto ("Não foi possível alterar a tarefa."). Enquanto um passo
espera a API, outro clique na mesma tarefa não faz nada. O clique no resto
da tarefa continua abrindo os detalhes, e pressionar e arrastar pelo ícone
move a tarefa, como no resto dela (§5.8). Vale para o bloco, para as duas
partes da meia-noite e para a faixa "dia inteiro".

**O bloco agrupado** (ajuste da v2.1, 27/10/2026) junta num bloco só as
tarefas curtas que a altura mínima espremeria lado a lado. Juntam-se as
tarefas com hora da mesma categoria (a subcategoria conta como a categoria
dela, que lhe dá a cor) cujos blocos desenhados se cruzam sem que os
horários coincidam: no horário, uma termina antes de a outra começar, ou
quando ela começa (Alongar 06:00 – 06:10, Vitaminas 06:15 – 06:20 e Meditar
06:25 – 06:40, de Saúde). A junção vale em cadeia. As que coincidem de
verdade no horário continuam lado a lado (Faxina 09:00 – 12:00 e Ligar para
a mãe às 10:00, de FAR), e as partes da que atravessa a meia-noite não se
juntam. O bloco vai do início da primeira ao fim do desenho que vai mais
longe e entra no lado a lado como qualquer outro. O texto traz os títulos
ligados por " + ", na ordem do início, cada um com a situação da tarefa
(riscado na concluída, com o ✕ antes na "Não fiz"), e segue a regra de uma
ou duas linhas: "Alongar + Vitaminas + Meditar, 06:00", ou os títulos e,
embaixo, o intervalo do grupo, do início da primeira ao término da que
termina por último ("06:00 – 06:40"). A cor é a da categoria: esmaecida
quando todas estão concluídas, em contorno quando todas são "Não fiz", e
cheia no resto. O bloco não tem ícone e não se arrasta (§5.8). O clique
abre um popover ao lado dele, com o intervalo, o Fechar e uma linha por
tarefa ("Alongar, 06:00"), na cor e com o ícone dela. O ícone alterna a
situação com o popover aberto; o clique no resto da linha fecha o popover
e abre os detalhes, ao lado do bloco, como os de uma tarefa sozinha; e
arrastar a linha move a tarefa (o popover fecha quando o arraste começa).
Esc e o clique fora também o fecham. No compacto, ele é uma folha pela base,
como a criação (§5.5), e os detalhes de uma linha tomam o lugar dela.

Linha vermelha da hora atual na coluna de hoje. Rolagem inicial perto da hora
atual, como no Google (`MINUTOS_ACIMA_NA_ROLAGEM` acima dela). Clicar no
número do dia abre a visão Dia.

**A grade compacta e o toque simples** (v3, fase 41; [escopo
v3](plano/v3/escopo.md) §3). Abaixo de `LARGURA_LAYOUT_LARGO_PX` (§5.2), a
calha das horas fica mais estreita (2,75rem no lugar de 4,5rem, no
`index.css`). O Dia, a visão principal do celular, é o do largo: o cabeçalho
com o dia da semana e o número, o canto com o % ou a carga inteira (§4.3), os
blocos com o texto de sempre e o ícone, a faixa "dia inteiro" com o "+N
mais", a linha da hora e a rolagem inicial. A Semana mantém os sete dias, de
uns 50 px cada num celular de 412 px: o número do dia é menor, o canto fica
embaixo dele, só com o % ou os pontos (§4.3), e os blocos e as tarefas da
faixa ficam sem o ícone, com o texto que couber (a largura corta). Ela serve
para ver a carga dos dias e abrir um deles; a alternância da situação é no
Dia ou nos detalhes.

O dedo só arrasta pelo toque longo (§5.8): o `pointerdown` de toque não
começa o arraste na hora nem a vigia da manhã e do bloco agrupado. O toque
simples faz o que o clique faz: numa tarefa, abre os detalhes (no bloco
agrupado, a janela dele, que no compacto é a folha); num horário vazio ou no espaço livre da faixa, a
criação; no número do dia, o Dia; no "+N mais", expande a faixa. O dedo que
começa sobre uma tarefa rola a grade, sem abrir nem mover nada, e o toque que
anda menos que a folga do navegador continua sendo toque (abre os detalhes,
também na manhã que não se arrasta). Com o dedo (o ponteiro grosso,
`pointer: coarse`), o ícone da situação tem área de toque de 40 px
(`--area-toque`), centrada nele e cortada pela tarefa, sem mudar o desenho;
no celular, é o ícone do Dia (os blocos e a faixa da Semana compacta não
têm ícone). O que
depende do dedo olha o tipo do ponteiro, não a largura: com o mouse, nada
muda, numa janela estreita ou larga.

### 5.4 Visão Mês

Removida na v3 ([escopo v3](plano/v3/escopo.md) §8); a Análise continua com
o período Mês (§5.11).

### 5.5 Criar

Clicar num horário vazio ou na faixa "dia inteiro" (Dia e Semana) abre o
**popover rápido**: título, data, **Início** e **Término** ou "dia inteiro"
com a **Duração**, **repetição** (atalhos e "Personalizar…"),
**categoria**, peso (padrão 5, decimal positivo sem limite superior), descrição
(Markdown com alternância Escrever/Visualizar), "Mais opções" e "Salvar". "Mais
opções" leva à página de edição com o que já foi digitado, o término, a
repetição e a categoria incluídos. O clique na
grade cria do começo do trecho de `MINUTOS_TRECHO_CLIQUE` clicado até
`DURACAO_PADRAO_MINUTOS` depois (15:40 → 15:30 – 16:30); na faixa "dia
inteiro", sem hora, e tirar o "Dia inteiro" põe o próximo horário
cheio de hoje e o término 1 h depois. Enquanto o popover está aberto, um
bloco fantasma mostra na grade onde a tarefa vai ficar, do início ao término
digitados (passando da meia-noite, também na manhã do dia seguinte, como a
tarefa gravada). No compacto (abaixo de `LARGURA_LAYOUT_LARGO_PX`), o
popover é uma folha que sobe pela base da tela, na largura toda e com o fundo
escurecido, de até 90 % da altura e com rolagem própria, com o mesmo
conteúdo; o fantasma fica na grade, atrás, e o toque fora só fecha a folha,
sem abrir outra criação no horário tocado.

- **Início e Término**, como no Google: mudar o início leva o término junto,
  mantendo a duração (15:30 – 17:15 com o início em 16:00 dá 16:00 – 17:45);
  mudar o término muda só a duração. O término menor que o início é no dia
  seguinte, e o campo mostra "(dia seguinte)" ao lado dele (o término às 00:00
  em ponto fecha o próprio dia, sem o aviso). O término igual ao início não
  salva: "Salvar" fica desabilitado, e o aviso "O término precisa ser
  diferente do início." diz por quê. Nada disso é regra que grava: é o
  formulário, e quem decide o que vale é a API (§2).
- O `POST` leva o término sempre que há hora.
- **Duração** (fase 56): com "Dia inteiro", no lugar do Início e do Término,
  duas caixas, horas e minutos, que começam vazias. Vazia, a tarefa fica fora
  das horas (§2); preenchida, vai de 1 min a 23 h 59
  (`DURACAO_MAXIMA_MINUTOS`), e fora disso "Salvar" fica desabilitado, com o
  aviso "Entre 1 min e 23 h 59.". Só uma das caixas preenchida vale com a
  outra em zero ("2" nas horas é 2 h). Na criação, marcar "Dia inteiro" não
  leva a duração do horário (a tarefa é nova, e o campo aparece vazio);
  desmarcar com uma duração põe o término no início mais ela. O `POST` leva a
  `duracaoMinutos` (nula sem ela e com hora), e "Mais opções" leva a duração
  digitada.
- **Categoria**, obrigatória e sem padrão: o campo começa vazio, com
  "Escolha a categoria", e "Salvar" fica desabilitado sem ela, como sem
  título. É uma caixa de combinação: o clique abre a lista das categorias e
  subcategorias **ativas**, na ordem da árvore ("Saúde", "Saúde › Sono", …),
  cada uma com a cor, e um filtro em cima. Digitar filtra por um trecho em
  qualquer parte do caminho, sem diferença de maiúsculas e acentos: "sau"
  traz "Saúde" e as filhas; "so" traz "Saúde › Sono", e também "FAR ›
  Habilidades sociais" e "Carreira › Concursos". O clique, as setas e o Enter
  escolhem (o Enter que escolhe não salva o popover); Esc fecha só a lista.
  As arquivadas não estão na lista, e criar uma categoria se faz só na tela
  Categorias (§5.10).

### 5.6 Detalhes

Clicar numa tarefa abre o **popover de detalhes**: título, data e horário,
repetição em texto, categoria, peso e descrição (renderizada em Markdown). O quadradinho ao lado do
título tem a cor da tarefa (§5.3), e fica vazado (só a borda, na cor) na
"Não fiz". A "Não fiz" diz "Não fiz", numa linha com o ✕, antes da
categoria, e o título não é riscado. A categoria vem numa linha com o
quadradinho da cor e o caminho, "Saúde › Sono", ou só "Saúde" na tarefa
direto na categoria; a categoria arquivada aparece com o nome dela, sem
marca. A tarefa agendada de um item do backlog (§5.13) tem, depois da
categoria, a linha "Do backlog · entrou em 06/09/2026", com o dia em que o
item entrou. O horário é o intervalo,
"terça-feira, 6 de outubro · 14:00 – 16:30", com "(dia seguinte)" quando
atravessa a meia-noite ("quarta-feira, 24 de junho · 23:00 – 07:00 (dia
seguinte)"); sem hora, a data e a duração, na de dia inteiro que tem uma
("terça-feira, 6 de outubro · 2 h", fase 56), ou só a data. Aberta pela parte da manhã (§5.3), é a
mesma tarefa, com o mesmo texto: a data é a do início. A concluída com
duração (com hora, ou de dia inteiro com duração) tem, antes da categoria,
a linha **"Feito em 5 h de 5 h"** (fase 58): o tempo realizado (o
planejado, sem tempo informado) e o planejado, no formato da Análise
(§5.11). O clique no tempo o troca pelo campo de duração (o da Duração,
§5.5, de 1 min a 23 h 59), aberto com ele, com "Cancelar" e "Salvar".
Salvar grava o tempo, só da ocorrência na repetida, sem perguntar o
escopo, como a conclusão; os detalhes fecham, como nas outras ações, e o
aviso "Tempo alterado" oferece o desfazer (§5.9). A pendente, a "Não fiz"
e a de dia inteiro sem duração não têm a linha, e a grade não muda: o
bloco é o plano. As ações são marcar
como concluída (ou desmarcar), o "Não fiz", corrigir o tempo, editar (abre
a página) e excluir. Embaixo, a pendente e a concluída têm **"Não fiz"** ao lado do botão
da conclusão ("Marcar como concluída" ou "Marcar como não concluída"); a
"Não fiz" tem **"Desmarcar 'Não fiz'"** e "Marcar como concluída". Marcar
"Não fiz" numa concluída tira a conclusão, e concluir uma "Não fiz" tira a
marca (§2). Na repetida, o "Não fiz" vale só para a ocorrência, sem
perguntar o escopo, como a conclusão. A situação também se alterna sem
abrir os detalhes, pelo ícone da tarefa nas grades (§5.3). Esc fecha. No
compacto, os detalhes são uma folha pela base, como a criação (§5.5).

### 5.7 Página de edição

Todos os campos, inclusive a repetição (atalhos e Personalizar). Salvar numa
repetida pergunta o escopo (§3.1). A tarefa agendada de um item do backlog
não se repete: no lugar do seletor, "Tarefas do backlog não se repetem.".

- O início e o término são o mesmo par do popover rápido (§5.5), com o mesmo
  comportamento. A página abre com o término da ocorrência (o da edição "Esta
  tarefa", se houver), e ele anda nos escopos como a hora: mudar só o término
  numa repetida oferece os três escopos. O `PATCH` leva a hora e o término
  **juntos** quando qualquer um dos dois mudou, para o que a tela mostra ser o
  que fica: só o término, em "Esta e as seguintes" ou "Todas", juntaria a
  hora da série ao término novo. Levar ao dia inteiro manda os dois nulos,
  com a duração (abaixo).
- A **Duração** da de dia inteiro é o campo do popover rápido (§5.5), e a
  página abre com a da ocorrência (fase 56). Marcar "Dia inteiro" numa
  tarefa que já existe põe nela a duração do horário (14:00 – 16:30 dá 2 h
  30), e desmarcar põe o término no início mais a duração (a sem duração
  volta com 1 h depois do início sugerido, como antes). O `PATCH` leva a
  hora, o término e a `duracaoMinutos` **os três juntos** quando qualquer um
  mudou (com hora, a duração nula; no dia inteiro, a hora e o término
  nulos): só a duração, em "Esta e as seguintes" ou "Todas", juntaria a hora
  da série a ela, e a API a recusaria. Numa repetida, mudar só a duração
  oferece os três escopos, como o término.
- Os atalhos são refeitos quando a data muda, e o atalho escolhido acompanha
  a data, como no Google: "Semanal: cada terça-feira" com a data numa quinta
  vira "cada quinta-feira". Uma regra do Personalizar mantém a estrutura,
  mas o que ela não guarda (o dia do mês, o dia da semana da mensal, o dia e
  o mês da anual) sai da data: "Mensal no dia 6" levada a 08/10 vira "no dia
  8". A regra com que a tarefa abriu, quando não é atalho, também anda com a
  data, como a API a anda (§3.1): os dias da semana andam os mesmos dias que
  a data, o ordinal da mensal, o dia do mês e o dia e o mês da anual saem da
  data nova, e o "Termina em" anda junto. "Mensal no dia 6, 3 vezes", com a
  de 06/11 levada a 08/11, vira "Mensal no dia 8, 3 vezes". Numa ocorrência
  que já tinha sido movida, a regra anda a partir da data original dela.
  Voltar à data de antes devolve o texto de antes.
- A repetição mostrada é a que "Esta e as seguintes" e "Todas as tarefas"
  gravam; com "Esta tarefa", só a ocorrência muda. A ressalva: em "Esta e
  as seguintes", o "após *N*" da regra com que a tarefa abriu conta as
  ocorrências que faltavam, e não *N* de novo.
- Só a repetição que o **usuário** mudou tira "Esta tarefa" do escopo. Mudar
  só a data (e com ela o atalho ou a regra da série) oferece os três; com
  "Esta tarefa", só essa ocorrência anda e a regra da série não muda.
- A categoria é o mesmo campo do popover rápido (§5.5). A página abre com a
  da ocorrência (a da edição "Esta tarefa", se houver); na tarefa nova, vazia,
  e "Salvar" espera por ela. A categoria que foi arquivada depois aparece como
  valor, "Saúde › Sono (arquivada)", mas não está na lista: salvar outro campo
  a mantém, e trocar só se troca por uma ativa. Numa repetida, mudar a
  categoria oferece os três escopos, como o peso (§3.1), e o `PATCH` só leva a
  `categoriaId` quando ela mudou: com "Esta e as seguintes" e "Todas", a que
  não vai é a da série.
- Na concluída com duração, o campo **"Feito em"** (o dos detalhes, §5.6,
  fase 58), logo abaixo da data e do horário, com o tempo feito. Mudá-lo
  conta como mudança, e o vazio não salva. Salvar o manda pela rota do
  tempo (só a ocorrência, na repetida, sem escopo), antes do `PATCH` dos
  outros campos, se houver: só o tempo não pergunta o escopo, e nos escopos
  "Esta e as seguintes" e "Todas" o tempo anda com a conclusão. Como a
  edição, não tem desfazer. Com "Dia inteiro" e a Duração vazia, o campo
  some (a API apaga o tempo da que fica sem duração).
- Sem mudança nenhuma, "Salvar" só sai. Sair com mudança não salva (mudar só
  o término, a duração, o "Feito em" ou a categoria também conta; com "Dia inteiro", o
  início e o término dos campos não contam, e sem ele, a duração) pergunta se
  descarta.
- Depois de salvar, volta à visão de onde veio, na data da tarefa.
- No celular (412 px), a página, o diálogo de escopo, o Personalizar e o
  "descartar" cabem na largura, sem rolagem horizontal, e a lista da
  categoria não passa das bordas da tela.

### 5.8 Arrastar e soltar

- **Dia e Semana:** muda dia e hora, em passos de 15 min. A hora de destino
  é o passo de 15 min mais próximo do topo do bloco arrastado (a hora que o
  bloco mostra enquanto anda), então uma tarefa fora da grade (10:07) cai
  nela ao ser movida (10:00, 10:15…). **Mover mantém a duração:** o término
  anda junto com a hora. Arrastar para a faixa "dia inteiro" tira a hora e o
  término e guarda a duração na tarefa (a de 14:00 a 16:30 fica com 2 h 30,
  v3.2); da faixa para a grade, põe a hora do trecho sob o ponteiro e o
  término na hora mais a duração guardada (09:00 – 11:30), ou 1 h
  (`DURACAO_PADRAO_MINUTOS`) na que não tem duração. A API completa o
  término e a duração: o arraste manda só a hora (ou `hora: null`). O bloco
  que anda tem a altura da duração (vindo da faixa, a que ela guardou, ou a
  de `DURACAO_PADRAO_MINUTOS` na que não tem duração, fase 56), e o solto
  fica no destino com ela enquanto a API responde: a tarefa de 22:00 a 01:00
  arrastada para 23:00 vai até 02:00, nas duas colunas, e a de 2 h 30 levada
  à faixa já mostra "· 2 h 30". Na tarefa que atravessa a meia-noite, o arraste começa pela
  parte do dia do início; a manhã, no dia seguinte, não se arrasta (o ponteiro
  sobre ela é o de clique): pressioná-la, andar e soltar, em qualquer lugar,
  não move nada nem abre a criação, e o clique abre os detalhes. O bloco
  agrupado (§5.3) também não se arrasta, do mesmo jeito (o clique abre o
  popover dele); cada tarefa dele se arrasta pela linha do popover.
- Soltar com o mesmo dia e a mesma hora de origem não altera nada. Soltar
  fora da grade ou da faixa, ou apertar Esc durante o
  arraste, cancela: a tarefa volta para onde estava.
- Um clique simples continua abrindo os detalhes: o arraste só começa depois
  de o ponteiro andar `LIMIAR_ARRASTE_PX`.
- Tarefa repetida: ao soltar, pergunta o escopo. Cancelar devolve a tarefa
  para onde estava.
- **A rolagem automática:** com o ponteiro do arraste (o mouse ou o dedo) a
  menos de `BORDA_ROLAGEM_ARRASTE_PX` da borda de cima ou de baixo da grade
  que rola, ela rola sozinha naquela direção, a `ROLAGEM_ARRASTE_PX_POR_S`,
  enquanto o ponteiro fica ali; o bloco que anda e a hora de destino
  acompanham. Fora dessas faixas (e sobre a faixa "dia inteiro" ou o
  cabeçalho), não rola.
- **No toque** (o ponteiro é o dedo, em qualquer largura): pressionar e
  segurar uma tarefa por `TOQUE_LONGO_MS` começa o arraste, com o bloco que
  anda sob o dedo; dali em diante, a página não rola com o dedo, e andar e
  soltar fazem o que fazem com o mouse (o destino em passos de 15 min, a
  faixa, o escopo, soltar fora cancela; o navegador cancelar o toque também).
  Um dedo de cada vez: um segundo dedo na tela não move, solta nem cancela o
  arraste do primeiro, e segurar outra tarefa com ele não começa outro.
  Se o dedo andar `LIMIAR_ARRASTE_PX` antes do tempo, ou o navegador
  começar a rolar, nada se arrasta: o dedo rola a grade. O toque simples
  continua abrindo os detalhes, e segurar sem andar e soltar não faz nada.
  Não se arrastam no toque a manhã da que atravessa a meia-noite e o bloco
  agrupado (que já não se arrastam no mouse) e as linhas da janela do bloco
  agrupado (no largo, pelo mouse, elas continuam se arrastando).

### 5.9 Desfazer

Depois de **excluir**, **mover**, **concluir ou desmarcar**, **marcar ou
desmarcar o "Não fiz"** e **corrigir o tempo realizado** nos detalhes
(§5.6), um aviso no canto inferior esquerdo ("Tarefa
excluída · Desfazer") fica 8 s na tela. Corrigir o tempo avisa "Tempo
alterado" (fase 58). Marcar o "Não fiz" avisa "Tarefa
marcada como não feita", e desmarcá-lo, "Tarefa marcada como pendente";
concluir uma "Não fiz" é concluir, com "Tarefa concluída". No Backlog
(§5.13), concluir e excluir um item avisam "Item concluído" e "Item
excluído", no mesmo canto, e o "Desfazer" recarrega o quadro. Trocar entre a
Agenda e o Backlog pela gaveta não tira o aviso: o da conclusão de uma
tarefa ligada, feito na Agenda, se desfaz no Backlog, e o "Concluir" de um
item se desfaz na Agenda; o "Desfazer" recarrega a tela aberta.
"Desfazer" volta exatamente ao estado anterior, inclusive nos escopos de
repetida. Uma ação nova substitui o aviso. Só a última alteração pode ser
desfeita.

A criação e a edição não têm desfazer, mas fecham o aviso aberto: a
alteração delas passa a ser a última, e o desfazer da anterior seria recusado. O mesmo
canto mostra as falhas ("Não foi possível desfazer", "Não foi possível mover
a tarefa."), com "×" e pelo mesmo tempo, e há um aviso só por vez: o mais
novo substitui o anterior.

No compacto, o aviso ocupa a base da tela, de lado a lado (16 px das bordas),
por cima das folhas (§5.5). Enquanto ele está na tela, a folha aberta abre
espaço na base para ele (a altura dele, com a margem e um respiro), e a
última linha e os botões dela ficam acima do aviso. Tocar no aviso
("Desfazer" ou "×") não fecha a folha: ele está por cima dela, não fora.

O aviso não sobrevive à sessão: sair, ou a sessão acabar, o descarta, e ao
entrar de novo ele não volta.

### 5.10 Categorias

`/categorias`, com o título "Categorias" no cabeçalho, sem período e sem
indicador de produtividade. É onde a lista inicial se ajusta pelo uso.

- **A árvore das ativas,** na ordem da API (pt-BR, nos dois níveis): cada
  categoria com um círculo na cor dela e as subcategorias recuadas embaixo.
- **Nova categoria** (no topo): nome e cor, com a primeira cor da paleta que
  nenhuma categoria ativa usa já marcada. **Nova subcategoria** (no fim de
  cada categoria ativa): só o nome, porque a subcategoria usa a cor da
  categoria.
- **Em cada linha, o ⋮** com as ações que valem para ela: Renomear; Trocar a
  cor (só a categoria); Mover (só a subcategoria, para uma das outras
  categorias ativas); Arquivar ou Desarquivar; Excluir. Arquivar e
  desarquivar valem na hora; as outras abrem um diálogo.
- **Excluir pede confirmação,** e o diálogo diz quantas subcategorias saem
  junto ("3 subcategorias saem junto."), ativas e arquivadas.
- **Arquivadas (N),** abaixo da árvore: uma seção recolhida, que só aparece
  quando há alguma arquivada; N conta as categorias e as subcategorias. A
  categoria arquivada vem com as subcategorias dela; a subcategoria arquivada
  de uma categoria ativa vem sozinha, com o caminho ("Saúde › Sono"). As
  linhas são as mesmas, com Desarquivar no lugar de Arquivar.
- **Erros:** nome vazio, só com espaços ou com mais de
  `NOME_CATEGORIA_MAXIMO` caracteres não salva (Salvar fica desabilitado, e o
  longo avisa embaixo do campo). A recusa da API aparece como veio: junto do
  campo (nome repetido), no diálogo de excluir ("Sono" tem tarefas e não pode
  ser excluída., "Não é possível excluir uma categoria com itens no
  backlog." ou "Não é possível excluir uma categoria com metas.") e na linha
  (desarquivar a subcategoria de uma categoria arquivada). O diálogo recusado
  continua aberto.
- **Sem desfazer** e sem aviso no canto (decisão 22 da v2): arquivar se
  reverte desarquivando, e o resto se refaz à mão.

A árvore é carregada uma vez por sessão, acima das rotas, e de novo depois de
cada ação; a regra (dois níveis, arquivar levando as subcategorias, nome
repetido, excluir só sem tarefa) é da API (§8.1). Desde a v3.1, excluir
também exige que nenhuma delas tenha item no backlog, contando os concluídos
e os descartados, e mover a subcategoria leva os itens dela que estão no
quadro do backlog para o fim da lista da categoria nova, na ordem que
tinham, na mesma transação. Desde a v3.2, excluir exige também que nenhuma
delas seja alvo de uma meta, contando as encerradas (§4.5), e arquivar não
mexe nas metas dela.

**No compacto** (§5.2), a mesma tela, com 16 px de margem dos lados (24 no
largo): a árvore, "Nova categoria", "Nova subcategoria" e os diálogos cabem
na largura da tela e funcionam no toque, sem rolar na horizontal. Um nome que
não cabe na linha corta com reticências. O ⋮ de cada linha cresce para 40 px,
a altura da linha, para o dedo. Os diálogos são os mesmos, com 1 rem de folga
de cada lado.

### 5.11 Análise

`/analise/...` (URL no §5.2): no cabeçalho, o período; no painel, o
alternador Pontos | Horas, os gráficos e a tabela das categorias. Os números
são os do §4.4, todos da API: a tela só os formata, sem somar. As únicas
contas da tela são de apresentação: a parte de cada fatia na pizza (abaixo)
e, nas barras em Horas, a altura em horas (os minutos da API sobre 60, para
as marcas do eixo caírem em horas cheias).

- **O período** (§4.2): Semana, Mês, Ano ou Personalizado, no seletor do
  cabeçalho. Trocar guarda a data de referência (a do Personalizado é o
  começo dele: do Personalizado de 01/01 a 31/12/2026, a Semana é a de
  01/01/2026), e o Personalizado começa com os dias do período que estava na
  tela. "Hoje" e ‹ › andam uma semana, um mês ou um ano, como na agenda; o
  Personalizado não os tem. Cada troca vai para a URL do período, e voltar e
  avançar do navegador funcionam. A Análise abre no período da agenda (a
  gaveta, §5.2). Na virada do dia, o hoje muda como na agenda (§4.3), e os
  números são consultados de novo.
- **O Personalizado** é a calculadora que saiu do painel da Agenda: "De" e
  "Até", que se digitam (dd/mm/aaaa, dia e mês com um ou dois dígitos) ou se
  escolhem num seletor com o mês, como o do Google. Data inválida ou fora do
  intervalo exibível, `de` depois de `até` e mais de `PERIODO_MAXIMO_DIAS`
  entre as datas mostram um erro em texto, sem consultar, e a tela fica no
  último período válido. Período válido → a URL dele. Os campos mostram o
  período da URL, e voltar no navegador os devolve ao período anterior.
- **O indicador** do cabeçalho é o da Agenda, com a produtividade do período
  da Análise ("66%", e "59 de 89 pontos" no hover).
- **Pontos | Horas:** o alternador no topo, começando em Pontos, fora da URL.
  Trocar de período não o desfaz; sair da Análise, sim.
- **A tabela:** uma linha por categoria com tarefa no período, com o círculo
  da cor, e as subcategorias recuadas embaixo, sem cor: primeiro a "geral"
  ("Saúde (geral)", o que está direto na categoria), depois as outras, na
  ordem da API. As arquivadas com tarefa no período aparecem normalmente.
  Colunas **Planejado**, **Até agora** (só enquanto o período ainda não acabou —
  ou enquanto alguma tarefa do último dia atravessando a meia-noite ainda está em
  andamento —, mostrando o que já terminou e entra na conta do cumprimento),
  **Concluído** e **Cumprimento**; no fim, o
  **Total**, que em Pontos é o painel do mesmo período: o concluído é o N, o
  cumprimento é o percentual, e o detalhe do cumprimento é o "N de M pontos".
- **O que cada número diz:** o rótulo de cada coluna leva o período à vista
  ("Planejado · 4–10 out.", "Até agora · 4–10 out.", "Concluído · 4–10 out.",
  "Cumprimento · 4–10 out."; no Mês, "out. 2026"; no Ano, "2026"), e o detalhe
  vai no hover: "Todas as tarefas da semana, inclusive as futuras."; "As tarefas
  da semana que já terminaram, em qualquer estado."; "As tarefas
  concluídas da semana que já terminaram."; "O concluído sobre o que conta:
  só as tarefas que já terminaram, em qualquer estado." ("do mês", "do
  ano", "do período" nos outros). Em Horas, cada detalhe ganha "Só tarefas
  com duração (2 sem duração fora)." (sem o parêntese quando todas têm
  duração; fase 56). O cumprimento de cada linha tem no hover o concluído sobre o
  que conta: "50 de 80 pontos", "11 h 30 de 18 h"; quando nada conta,
  "Nenhuma tarefa conta neste período".
- **As durações**, em Horas: "12 h 30" (os minutos com dois dígitos: "1 h
  05"), "12 h" na hora cheia, "45 min" abaixo de uma hora e "0 min" quando
  nenhuma tarefa com duração entra.
- **Os pontos** concluídos chegam da API com até três casas (o tempo
  realizado, §4.4) e aparecem com uma casa, arredondada para baixo, sem o
  ",0" ("4,1", "4"): na tabela, nas legendas, nas fatias, nos segmentos e
  nos tooltips ("Saúde: 4,1 pontos, 100%"), e no detalhe do cumprimento
  ("4,1 de 5 pontos"). Fase 58.
- **O cumprimento:** "62%", ou "—" quando nada conta. Em Horas, ele passa
  de 100% quando o realizado passa do planejado ("125%", com "2 h 30 de 2
  h" no hover), e aparece como vem.
- **Sem tarefa no período:** "Nenhuma tarefa neste período.", sem gráficos e
  sem tabela. Se a carga falha, "Não foi possível carregar a Análise.", sem
  os números de outro período.
- **Os gráficos**, acima da tabela, no `Chart` do shadcn (Recharts), na
  unidade do alternador e sem animação:
  - duas **pizzas** lado a lado, **Planejado** e **Concluído**, com o rótulo
    da coluna da tabela ("Planejado · 4–10 out.", o detalhe no hover), uma
    fatia por categoria na cor dela, no sentido do relógio a partir do topo,
    e a legenda embaixo, em texto, com o nome e o valor de cada fatia;
  - as **barras** empilhadas do concluído pelo período ("Concluído por dia ·
    4–10 out.", "por semana", "por mês"): uma coluna por fatia da API
    (§4.4), com o rótulo dela embaixo ("dom 4" no dia; "4–10 out." na
    semana, e "1–3 out." na cortada; "out." no mês, "out. 2026" quando o
    período passa por mais de um ano), cada uma empilhada por categoria na
    ordem da tabela, com o eixo vertical, as linhas de grade e a legenda
    embaixo (as categorias que concluíram algo). Em Horas, as marcas do eixo
    caem em horas cheias ("2 h", "4 h").
- **O que cada marca diz:** a fatia diz o nome, o valor e a parte da pizza
  ("Saúde: 9 pontos, 8%"; em Horas, "Saúde: 2 h 15, 16%"). A parte é o valor
  da fatia sobre o total que a API dá para aquela pizza (o planejado ou o
  concluído do Total; no detalhe, os da própria categoria), arredondado ao
  inteiro mais próximo (por isso as partes podem não somar 100). O segmento diz a
  categoria, a fatia e o valor, sem a parte, que pediria somar a coluna
  ("Carreira, dom 4: 20 pontos"). Passar o mouse numa fatia ou num segmento
  mostra o mesmo texto no tooltip. Fatia ou segmento de valor zero não
  aparece. A pizza sem nada diz isso em texto, sem fatia: "Nada concluído
  neste período." (em Horas, "Nenhuma tarefa com horário concluída neste
  período."; no planejado em Horas, "Nenhuma tarefa com horário neste
  período."), e as barras dizem o mesmo que a pizza do concluído.
- **O vão:** entre as fatias e entre os segmentos empilhados, 2 px na cor da
  superfície onde o gráfico está: o fundo do painel aqui, o da gaveta na
  pizza da Agenda (§4.3). O texto dos gráficos fica nas cores de texto, e a
  cor da série só nas marcas e nos quadradinhos da legenda.
- **O detalhe:** clicar numa fatia, num segmento ou na linha de uma
  categoria na tabela troca as pizzas e as barras para as subcategorias dela,
  com a "geral" ("Carreira (geral)"), e as barras passam a vir das fatias
  daquela categoria. Acima dos gráficos, "‹ Todas as categorias" volta, ao
  lado do nome da categoria aberta, com a cor dela. A tabela continua com os
  dois níveis e marca a linha da categoria aberta. No detalhe, as fatias e
  os segmentos não se clicam. A categoria aberta fica fora da URL, ao lado
  do alternador e independente dele (trocar a unidade não a fecha). Trocar o
  período mantém o detalhe se a categoria aparece no período novo; senão,
  ele volta para todas, e voltar ao período anterior não o reabre. Sair da
  Análise o fecha.
- **Os tons das subcategorias:** a "geral" fica com a cor cheia da
  categoria; cada subcategoria, com um tom dela: a mesma cor (o matiz e o
  croma em OKLCH) em outra luminosidade, que anda 0,11 por subcategoria
  numa faixa de 0,35 a 0,90 e dá a volta no fim. O tom sai da posição da
  subcategoria entre as irmãs na árvore das categorias (a ordem de pt-BR,
  arquivadas inclusive), e não do lugar dela no período: trocar o período ou
  a unidade não repinta quem continua na tela. As dez cores ficam dentro da
  faixa nos dois temas, então os tons de uma categoria diferem entre si e
  da cor cheia em pelo menos um passo de luminosidade; da quinta
  subcategoria em diante, os tons se repetem (a legenda as separa).

**No compacto** (§5.2), a mesma tela, arrumada para a largura do celular,
com 16 px de margem dos lados, sem nada rolar na horizontal. Os campos De e
Até do Personalizado ficam numa linha própria, a primeira do painel, logo
abaixo do cabeçalho, e dividem a largura (o alternador desce para a linha
seguinte). As duas pizzas ficam uma abaixo da outra, cada uma com a legenda.
As barras ocupam a largura toda, com os rótulos das colunas em letra menor:
no Ano, as doze colunas afinam, e os doze meses aparecem. A tabela tem as
colunas só com o nome, "Planejado", "Até agora" (quando o período ainda não
acabou), "Concluído" e "Cumprimento", porque o
período está no título do cabeçalho (o detalhe continua no hover), com menos
espaço entre as colunas; um nome que não cabe quebra em mais de uma linha. O
alternador, o detalhe de uma categoria e a volta não mudam. No largo, numa
janela estreita (a 1024 px, a semana que vira o ano), o título do período
corta com reticências, para o seletor de período não passar por cima do
avatar; numa tela comum de notebook, ele cabe inteiro.

### 5.12 Preferências

No menu do usuário (o avatar do cabeçalho), "Preferências", com uma
engrenagem, fica acima de "Sair" e abre um diálogo, e não uma tela. O
diálogo é o lugar das preferências; por enquanto, há uma.

- **"Abrir a agenda em" Dia ou Semana**, já marcado com o que está
  gravado. Quem nunca salvou tem a Semana (`VISAO_INICIAL_PADRAO`). Quem
  tinha o Mês, que saiu na v3, passou à Semana (migração 010, §8.3).
- **A visão inicial vale onde a raiz vale:** a raiz `/` abre essa visão, na
  data de hoje. A raiz é o que abre o app, o link "Agenda" da gaveta quando
  nenhuma agenda foi aberta na aba e a volta do login sem tela guardada. Vale
  também na página de edição aberta pelo endereço (§5.7): sem origem, fechar
  ou salvar volta a essa visão, na data da tarefa. "Hoje", ‹ › e o seletor
  Dia / Semana não mudam.
- **"Salvar" grava e fecha, sem mudar a tela aberta:** a escolha vale na
  próxima vez que a agenda abrir. "Cancelar", Esc e o clique fora fecham sem
  gravar. Sem desfazer.
- **Se salvar falha,** o diálogo continua aberto, com "Não foi possível
  salvar as preferências.".
- **Fica guardada na API, com o usuário** (§8.3): vale em qualquer navegador
  e sobrevive a limpar os dados do navegador.

As preferências são carregadas uma vez por sessão, acima das rotas, como as
categorias, e de novo depois de salvar; sair as descarta. A raiz espera por
elas, para não abrir a semana e pular para o dia. Se a carga falha, a raiz
abre a Semana.

**No compacto** (§5.2), o diálogo é o mesmo: abre pelo avatar, cabe na
largura da tela, com 1 rem de folga de cada lado, e funciona no toque.

### 5.13 Backlog

`/backlog`, com o título "Backlog" no cabeçalho, sem período e sem indicador
de produtividade: o item do backlog nunca conta (escopo v3.1 §1). É um
quadro como o do Trello, onde espera o que se quer fazer sem saber quando.

- **O item do backlog** é uma coisa separada da tarefa: título, descrição,
  peso (1 a 10, padrão 5) e categoria ou subcategoria, com as regras da
  tarefa (§2), sem data, hora, término nem repetição. Ele nasce no quadro e
  guarda o instante em que entrou, carimbado pela API, que não se edita. A
  situação dele é uma de três, no quadro, concluído ou descartado, e, fora
  do descartado, segue as tarefas ligadas (§2). Nenhuma tarefa da agenda vai para o
  backlog: a que não foi feita fica no dia dela, atrasada ou "Não fiz".
- **Uma lista por categoria ativa,** lado a lado, na ordem da árvore
  (§5.10), como a API as dá: uma por categoria raiz, e o item de uma
  subcategoria fica na lista da categoria dela. No topo de cada lista, o
  círculo na cor da categoria, o nome e, embaixo, quantos itens ela tem e a
  soma dos pesos ("3 itens · 16 pts", "1 item · 1 pt", "0 itens · 0 pts"),
  números que vêm da API e contam só os do quadro. A categoria arquivada não
  tem lista, e os itens dela saem do quadro com ela.
- **Quando as listas não cabem,** o quadro rola na horizontal por dentro do
  painel, e a página não. Cada lista cresce com os cartões até a altura do
  quadro e, daí, rola por dentro.
- **O cartão** traz o título e, embaixo, a subcategoria como etiqueta
  ("Sono"; o item da própria categoria não tem), o peso ("5 pts", "1 pt") e
  a entrada, pelo dia civil local dela ("24/09/2026"), seguida de há quanto
  tempo o item espera, contra o hoje do navegador ("24/09/2026 · há 12
  dias"): "hoje" (também se a entrada é depois de hoje,
  com o relógio do navegador atrasado), "há 1 dia", "há 12 dias" (até 29),
  "há 1 mês", "há 3 meses" (de 30 dias, `DIAS_POR_MES_DA_ESPERA`, a 364, os
  dias divididos por 30, para baixo), "há 1 ano", "há 2 anos" (de 365,
  `DIAS_POR_ANO_DA_ESPERA`, em diante, por 365, para baixo). Os cartões vêm
  na ordem manual da lista, que a API guarda.
- **A marca da agenda,** embaixo, no cartão do quadro, pela situação que a
  API dá contra o hoje do navegador (o `GET /backlog` leva o `hoje`):
  agendado, a data da tarefa ligada pendente, em azul ("qui, 08/10", ou
  "qui, 08/10 · 14:00" com hora); atrasado, "Atrasado desde seg, 05/10", em
  vermelho e mais forte; sem agenda, nada, ou a última tentativa, "Não fiz em
  seg, 05/10", em cinza. O cartão concluído ou descartado não tem marca.
- **O clique no cartão** (do quadro, dos concluídos ou dos descartados) abre
  os **detalhes do item**, num diálogo ("Detalhes do item"; no compacto,
  numa folha pela base, como as janelas da tarefa, §5.5):
  - o título, a descrição, o peso (1 a 10) e a categoria ou subcategoria (o
    campo da tarefa, §5.5, com as ativas da árvore), editáveis. "Salvar" só
    se habilita com mudança e com o título válido (como o da criação), manda
    só o que mudou e fecha; trocar para outra categoria raiz leva o item ao
    fim da lista nova (a API). Com mudança não salva, as ações esperam o
    "Salvar" ("Salve as mudanças antes das ações."), e fechar descarta;
  - "Entrou em 24/09/2026 (há 12 dias)", a entrada pelo dia civil local,
    com a espera do cartão;
  - com uma tarefa ligada pendente, a marca dela e "Ver na agenda", que
    leva à visão inicial (§5.12) no dia da tarefa;
  - o **histórico**, que são as tarefas ligadas ao item (a API o monta a
    partir delas), o agendamento mais recente primeiro, cada um com o dia,
    o horário e como ficou: "qui, 08/10 · 14:00 às 15:30 · agendado", "seg,
    05/10 · atrasado", "seg, 05/10 · Não fiz", "sex, 02/10 · concluído"; sem
    nenhum, "Ainda não foi agendado.". A tarefa ligada excluída sai dele;
  - as ações, pela situação. No quadro: "Excluir", "Descartar", "Concluir"
    e "Agendar"; com a tarefa ligada atrasada, também "Não fiz e agendar de
    novo". Com uma tarefa ligada pendente, "Agendar" e "Descartar" ficam
    desabilitados, e embaixo: "Com uma tarefa agendada, o item não se
    descarta.". O descartado tem "Restaurar" e "Excluir"; o concluído,
    "Excluir". Esc, o clique fora e "Fechar" fecham. Se a API recusa uma
    ação, o aviso ("Não foi possível agendar o item.") fica na janela.
- **"Agendar"** troca os detalhes pelo formulário ("Agendar"): a data (hoje,
  ao abrir), "Dia inteiro" (marcado) com a Duração, vazia (fase 56), e, sem
  ele, o Início e o Término do popover rápido (§5.5), com as mesmas
  validações; "Cancelar" volta aos
  detalhes. "Salvar" cria a tarefa ligada (o título, a descrição, o peso e a
  categoria do item), fecha, e o cartão ganha a marca. Não tem aviso de
  desfazer, como criar uma tarefa (§5.9), e fecha o aviso aberto.
- **"Não fiz e agendar de novo"** abre o mesmo formulário, com esse nome;
  "Salvar" marca "Não fiz" na atrasada, que fica no dia dela, e agenda a
  nova, numa alteração só, sem aviso de desfazer.
- **"Concluir"** leva o item aos concluídos (sem tarefa pendente, a API cria
  a tarefa concluída hoje, que conta; com ela, conclui essa tarefa), com o
  aviso "Item concluído · Desfazer" (§5.9). "Desfazer" o devolve ao quadro,
  no lugar dele.
- **"Descartar"** leva o item aos descartados, sem aviso de desfazer:
  "Restaurar", nos detalhes do descartado, o devolve ao fim da lista (ou aos
  concluídos, se uma tarefa ligada foi concluída enquanto ele estava
  descartado; a API decide).
- **"Excluir"** pede confirmação ("Excluir item?": o item e o histórico dele
  saem do backlog, e as tarefas que ele teve na agenda ficam) e tira o item,
  com o aviso "Item excluído · Desfazer"; "Desfazer" o devolve no lugar.
- **"+ Adicionar um item",** no fim de cada lista, abre ali um campo de
  título. Enter ou "Adicionar" cria o item na categoria da lista, com peso 5
  (`PESO_PADRAO`); o item aparece no fim dela e o topo, com os números novos.
  O campo continua aberto e vazio, para o próximo. Esc ou o clique fora o
  recolhem sem criar. O título vazio ou só com espaços não cria ("Adicionar"
  fica desabilitado), e o campo não passa de `TITULO_MAXIMO` caracteres. Se a
  API recusa, o campo continua aberto, com o título, e avisa embaixo: "Não
  foi possível criar o item.".
- **No fim de cada lista,** abaixo do "+ Adicionar um item", "Concluídos (N)"
  e "Descartados (N)", recolhidos. Cada um mostra e esconde os cartões dos
  que saíram do quadro (o mais recente primeiro), esmaecidos, com o título
  riscado e sem a entrada e o tempo de espera. Com N = 0, o botão fica desabilitado, e
  a seção, recolhida.
- **Se a carga falha** (ao abrir a tela, ou ao recarregar depois de uma
  ação), "Não foi possível carregar o backlog." aparece acima das listas,
  que continuam com o último estado carregado. A carga seguinte que dá certo
  tira o aviso.
- **Arrastar um cartão,** com o mouse ou com o dedo (fase 51; quem decide é
  o ponteiro, e não a largura). Com o mouse, pressionar e andar
  `LIMIAR_ARRASTE_PX` começa o arraste; antes disso, soltar é um clique. Com
  o dedo, segurar o cartão parado por `TOQUE_LONGO_MS` começa o arraste, e
  dali em diante a página não rola com o dedo; se ele andar
  `LIMIAR_ARRASTE_PX` antes do tempo, ou o navegador começar a rolar, nada se
  arrasta, e o dedo rola a lista ou o quadro; o toque simples abre os
  detalhes, e segurar sem andar e soltar não faz nada. Um dedo de cada vez,
  como na grade (§5.8): um segundo dedo na tela não move nem solta o cartão
  do primeiro, e segurar outro cartão com ele não começa outro arraste.
  Enquanto anda, uma
  cópia do cartão,
  um pouco inclinada, segue o ponteiro, o original fica esmaecido no lugar,
  o cursor é o de arrastar, e uma linha no vão entre os cartões marca onde
  ele vai entrar, na lista sob o ponteiro (pela faixa dela na horizontal,
  também abaixo dos cartões). Com o ponteiro (o mouse ou o dedo) a menos de
  `BORDA_ROLAGEM_ARRASTE_PX` da borda esquerda ou da direita do quadro (e não
  da tela: no largo, a gaveta ocupa a esquerda), o quadro rola sozinho para
  aquele lado, trazendo a lista vizinha; perto da borda de cima ou de baixo
  da lista, ela rola sozinha; as duas a `ROLAGEM_ARRASTE_PX_POR_S`, como a
  grade (§5.8). Uma borda só rola quando o ponteiro anda na direção dela: ele
  tem de estar pelo menos `LIMIAR_ARRASTE_PX` mais perto dela do que no
  começo da pressão, e por isso o cartão pego já dentro da faixa e levado
  para baixo, ou para o outro lado, não rola nada. Soltar na mesma lista muda a ordem; soltar
  noutra põe o item na categoria dela, sem subcategoria. O cartão vai na
  hora para o lugar novo, e os números do topo das duas listas mudam pelo
  peso dele; a API grava a ordem e a lista (`POST /backlog/reordenar`, com
  todos os cartões das listas que mudaram) e o quadro recarrega. Se ela
  recusa, o quadro volta ao que estava e avisa, acima das listas: "Não foi
  possível mover o item.", até o próximo arraste que vai à API. Soltar no
  mesmo lugar, fora de uma lista ou do quadro, Esc e o navegador cancelar o
  ponteiro não mudam nada nem chamam a API. Enquanto a API não responde,
  outro arraste não começa. O clique do fim de um arraste não abre nada. Sem
  desfazer (decisão 15 da v3.1): arrasta-se de volta.

O quadro é carregado ao abrir a tela, com os concluídos e os descartados, e
de novo depois de cada ação e do "Desfazer" do aviso. A regra (as listas, a
ordem, os números do topo, a situação do item e a da agenda, o que cada ação
aceita) é da API (§8.1); o app mostra e pede. Concluir, desmarcar, o "Não
fiz", excluir e desfazer uma tarefa ligada na Agenda também mudam o item
(§2), e o quadro mostra isso ao abrir. O item novo sai do app com peso 5, e
a API também usa 5 quando o peso falta.

**Abaixo de `LARGURA_LAYOUT_LARGO_PX`** (§5.2), as listas continuam lado a
lado, cada uma com quase a largura da tela (a janela menos 48 px, e no mínimo
300 px), com um pedaço da seguinte à vista. O quadro rola na horizontal por
dentro do painel, e a página não; a rolagem para no começo de cada lista, a
16 px da borda (`scroll-snap`). Os detalhes, o Agendar e a confirmação de
excluir abrem numa folha pela base, de lado a lado, até 90 % da altura e com
rolagem própria; o toque fora, Esc e "Fechar" a fecham, e o aviso de desfazer
fica por cima dela, como nas janelas da tarefa (§5.5 e §5.9). Não há gesto
de deslizar para fechar a folha (decisão 9 da v3).

### 5.14 Metas

`/metas` (escopo v3.2 §4.1, fase 59), com o título "Metas" no cabeçalho, sem
período e sem indicador de produtividade, como o Backlog e Categorias; a
gaveta, aqui, só tem os links. A regra (as medidas, o veredito, a situação,
as vigências do valor, o histórico) é da API (§4.5): a tela mostra, formata e
pede, e relê a lista (`GET /metas?hoje&hora`) ao abrir, depois de cada ação e
a cada minuto do relógio (a virada do dia inclusive).

- **"Nova meta",** no topo.
- **Em andamento,** a lista principal: as metas em andamento e as que ainda
  não começaram, na ordem de criação. Cada uma é um cartão:
  - o **alvo**, o círculo na cor da categoria e o caminho ("Saúde ›
    Atividade física"), ou "Todas as tarefas", sem cor;
  - o que ela **pede**: "3 vezes por semana", "80% de produtividade por
    semana", "10 h por semana"; na de período fixo, "80% · de 01/10 a 31/12".
    Na semanal, o valor é o desta semana;
  - o **progresso** do período atual: a barra, na cor da categoria (a de
    destaque em "Todas as tarefas"), cheia quando o número chega ao valor, e
    o número contra o valor, "2 de 3 vezes", "72% de 80%", "6 h 30 de 10 h"
    (as horas no formato da Análise, §5.11), "— de 80%" sem nada que conte;
  - o **veredito** como a API dá: "✓ Atingida", "✗ Não atingida", "Sem
    tarefas" na neutra, nada em andamento; a que ainda não começou diz
    "Começa em 01/12";
  - na semanal com semanas passadas, o **histórico**, recolhido
    ("Histórico (3 semanas)"): uma linha por semana, da mais recente, com a
    marca do veredito, nas cores do cartão (✓, ✗ ou, na neutra, "Sem
    tarefas"), a semana e o número contra o valor que valia nela ("✓ 20–26
    set. · 2 de 2", "✗ 27 set.–3 out. · 50% de 80%", "Sem tarefas 4–10 out. ·
    — de 80%"). O período atual não se repete nele;
  - o **⋮** com Editar, Encerrar (só a semanal) e Excluir. Na semanal que
    começou nesta semana, "Encerrar" fica desabilitado, e o menu diz "Uma
    meta desta semana se exclui." (a API recusaria).
- **Encerradas (N),** abaixo, recolhidas, só quando há alguma: os mesmos
  cartões, esmaecidos, só com "Excluir" no ⋮. A fixa mostra o resultado
  final; a semanal, a última semana (o pedido diz "· até 26/09") e, no
  histórico, as de antes.
- **O ano** sai em toda data que não é do ano de hoje, data a data, como no
  painel da gaveta (§4.3): com hoje em 2026, "de 01/11 a 31/01/2027" e "27
  dez.–2 jan. 2027"; com hoje em 2027, "de 01/12/2026 a 31/01", "20–26 dez.
  2026" e "27 dez. 2026–2 jan.". As duas pontas de uma semana do mesmo ano o
  dizem uma vez só, no fim ("29 nov.–5 dez. 2026").
- **O formulário "Nova meta"** (um diálogo; no compacto, uma folha pela
  base): o campo "Categoria" da tarefa (§5.5, só as ativas, com o filtro),
  com "Todas as tarefas" no topo, vazio ao abrir; a **medida**
  (Produtividade, Vezes, Horas; abre em Produtividade); o **valor**, em %
  (1 a 100), em vezes (1 a `META_VEZES_MAXIMA`) ou em horas e minutos (de
  1 min a `META_HORAS_MAXIMAS` h), que avisa a faixa quando sai dela; e o
  **período**, Toda semana (o padrão) ou Período fixo, com "De" e "Até", os
  campos de data do Personalizado da Análise (§5.11), com as mesmas
  validações e os mesmos erros. "Salvar" fica desabilitado até tudo valer.
  Trocar a medida esvazia o valor.
- **Editar** abre o mesmo formulário, só com o que se edita: na semanal, o
  valor, com "Vale a partir desta semana." embaixo; na fixa, o valor e as
  datas. O alvo, a medida e o período aparecem como texto. "Salvar" só se
  habilita com uma mudança que vale.
- **Encerrar** pede confirmação ("Encerrar a meta?": "A meta fica nas
  encerradas, com o histórico. Não dá para reabrir."); **Excluir** também
  ("Excluir a meta?": "A meta e o histórico dela saem."). Nenhum dos dois tem
  desfazer nem aviso no canto, como em Categorias.
- **Erros:** a carga que falha mostra "Não foi possível carregar as metas."
  acima da lista, que fica com o último estado carregado; a recusa da API
  (`A categoria "FAR" está arquivada.`) aparece na janela, que continua
  aberta, como em Categorias.
- **Sem nenhuma meta,** "Nenhuma meta ainda." e o "Nova meta"; só com
  encerradas, "Nenhuma meta em andamento.".

**No compacto** (§5.2), a mesma tela, com 16 px de margem dos lados (24 no
largo), sem rolar na horizontal; o ⋮ de cada cartão cresce para 40 px; o
formulário e as confirmações abrem numa folha pela base, de lado a lado, até
90 % da altura e com rolagem própria, como os detalhes do item do backlog
(§5.13).

## 6. Visual

- **Parecido com o Google** em layout, espaçamentos, cores, tipografia,
  popovers e estados (hover, foco, seleção), sem exigir fidelidade de pixel.
  Não há prints de referência: o comportamento segue este documento, e a
  aparência segue o Google Agenda de forma geral.
- **Sem marca do Google:** nada de logo, de nome "Google" nem da fonte
  proprietária Google Sans. A fonte é **Roboto** (licença Apache 2.0). No
  lugar do logo vai um ícone do lucide e o nome "Agenda".
- **Tema claro e escuro, seguindo o sistema** (`prefers-color-scheme`), com as
  cores em tokens CSS, no padrão do shadcn.
- **Paleta das categorias** (`PALETA_CATEGORIAS`): dez cores, guardadas por
  nome, sem seletor livre. Cada uma tem dois tokens por tema,
  `--categoria-<cor>` (o fundo do bloco, da amostra e da fatia) e
  `--categoria-<cor>-foreground` (o texto sobre ele). No claro, tons escuros
  com texto branco (o amarelo, com texto escuro); no escuro, tons claros com
  texto escuro, como os eventos do Google. O contraste entre o texto e o
  fundo é de 4,5:1 ou mais em todas, nos dois temas. A cor nunca é a única
  pista: o seletor de cor dá o nome de cada uma.

  | Cor | Nome | Claro (fundo / texto) | Contraste | Escuro (fundo / texto) | Contraste |
  |---|---|---|---|---|---|
  | `vermelho` | Vermelho | `#c5221f` / `#ffffff` | 5,8 | `#f28b82` / `#1f1f1f` | 6,9 |
  | `laranja` | Laranja | `#b95000` / `#ffffff` | 5,0 | `#fcad70` / `#1f1f1f` | 8,9 |
  | `amarelo` | Amarelo | `#f6bf26` / `#1f1f1f` | 9,7 | `#fdd663` / `#1f1f1f` | 11,8 |
  | `verde` | Verde | `#0b8043` / `#ffffff` | 5,0 | `#81c995` / `#1f1f1f` | 8,4 |
  | `turquesa` | Turquesa | `#00796b` / `#ffffff` | 5,3 | `#78d9c6` / `#1f1f1f` | 9,8 |
  | `azul` | Azul | `#1967d2` / `#ffffff` | 5,4 | `#8ab4f8` / `#1f1f1f` | 7,8 |
  | `anil` | Anil | `#3f51b5` / `#ffffff` | 6,9 | `#a8aef5` / `#1f1f1f` | 7,9 |
  | `roxo` | Roxo | `#8e24aa` / `#ffffff` | 7,0 | `#d7aefb` / `#1f1f1f` | 8,9 |
  | `rosa` | Rosa | `#c2185b` / `#ffffff` | 5,9 | `#ff8bcb` / `#1f1f1f` | 7,7 |
  | `cinza` | Cinza | `#616161` / `#ffffff` | 6,2 | `#bdc1c6` / `#1f1f1f` | 9,1 |
- **A cor na agenda** (§5.3, §5.6): a tarefa usa a cor da categoria
  dela (na subcategoria, a da categoria), lida pela busca por id das
  categorias carregadas. O bloco tem o fundo `--categoria-<cor>` e o texto
  `--categoria-<cor>-foreground`, com o contraste da tabela acima. A
  concluída fica riscada, com a cor esmaecida: o fundo é
  `color-mix(in srgb, <cor> 25%, var(--background))`, que segue o tema (um
  tom pastel no claro, um tom apagado no escuro), e o texto é o
  `--tarefa-concluida-foreground` de antes; o contraste entre eles vai de
  4,95 (amarelo, no escuro) a 9,15 (amarelo, no claro), 4,5:1 ou mais nas dez
  cores, nos dois temas. Antes de as categorias chegarem (ou se a carga
  delas falhou), a tarefa fica com a cor neutra de antes (`--tarefa`, e
  `--tarefa-concluida` na concluída), como o fantasma da criação.
- **A "Não fiz" em contorno** (§5.3, §5.6, v2.1): o fundo vazio, que é a
  superfície da grade (`--background`, que cobre as linhas das horas), a
  borda `--categoria-<cor>` e o texto e o ✕ na cor de texto do tema
  (`--foreground`), sem riscado. Vale para o bloco, a faixa "dia inteiro", o
  bloco que anda no arraste e a linha do popover do bloco agrupado, que leva
  o mesmo `--background` sobre a superfície do popover. O texto
  não fica na cor da categoria porque, como texto sobre o branco, o amarelo
  do claro daria cerca de 1,7:1. O contraste do texto com a superfície é de
  16,5 no claro e de 14,5 no escuro. No popover de detalhes, o quadradinho
  vazado (§5.6) só tem a borda, e nele aparece a superfície do popover
  (`--popover`). Antes de as categorias chegarem, a borda fica na cor neutra
  (`--tarefa`).
- **Sem conferência por print:** nenhuma fase compara a tela com prints, e
  ninguém confere o visual à mão durante a construção. O que é comportamento
  (o tema aplicado, a posição do bloco, os textos) é testado no E2E. Se algo
  visual incomodar no uso, vira fase nova.

## 7. Usuário e sessão

- **Um usuário**, com o login que o template já tem (JWT em cookie
  `httpOnly`, `SameSite=strict`). A API não cadastra nem exclui usuário: o
  único nasce por `pnpm usuario:criar`.
- **Só o loopback, e a tailnet pelo `serve`.** API e app escutam em
  `127.0.0.1`; a Agenda não fica aberta à rede local (o Wi-Fi). O celular
  chega pela tailnet do Tailscale: o `tailscale serve` publica as portas
  4710 e 4711 só na interface do Tailscale e repassa para o loopback
  (README, "No celular"). O tráfego entre o celular e o PC vai cifrado pelo
  WireGuard, em HTTP (`COOKIE_SECURE=false`); HTTPS é opção do `serve`, sem
  mudar o código.
- **A API no host da página.** O app chama a API em
  `${location.protocol}//${location.hostname}:${VITE_API_PORTA}`:
  `http://localhost:4711` no PC, `http://<maquina>.<tailnet>.ts.net:4711`
  no celular. Sem `VITE_API_PORTA` (`app/.env.development`), não há porta
  padrão: nenhuma requisição sai, e o console e a tela de login dizem o que
  falta e onde. O Vite só atende os nomes de `HOSTS_PERMITIDOS`, além de
  `localhost` e IPs (`.ts.net` libera as máquinas da tailnet).
- **O cookie e o CORS.** O `strict` funciona porque app e API dividem o host
  (`localhost` no PC, o da tailnet no celular), e a porta não entra na
  comparação de site. A `ORIGIN` da API lista as origens do app:
  `http://localhost:4710` e a do celular,
  `http://<maquina>.<tailnet>.ts.net:4710`.
- **Papel só de DML.** A API conecta ao banco como `agenda_api`, que só lê e
  escreve linhas das tabelas da agenda: não cria tabela nem tem direitos em
  outros bancos. As migrações (`pnpm db:migrar`) usam o par
  `DB_MIGRACAO_USER`/`DB_MIGRACAO_PASSWORD`, e as tabelas que elas criam já
  nascem com os direitos do papel (`api/sql/papel-api.sql`).
- As falhas de segurança conhecidas, e para qual cenário cada uma conta,
  estão em [seguranca.md](seguranca.md).
- Toda rota de tarefa, categoria, produtividade, Análise, backlog, metas,
  preferências e desfazer exige sessão. Cada tarefa e cada categoria pertencem a um usuário.
  Tarefa ou categoria de outro usuário responde 404, como se não existisse. Na
  criação e na edição de uma tarefa, a `categoriaId` de outro usuário é
  entrada inválida (422), como a de uma categoria que não existe. As
  preferências valem sempre para o usuário da sessão.
- **Sessão longa por configuração:** `JWT_EXPIRACAO=30d` e
  `COOKIE_MAX_AGE_MS=2592000000` (30 dias) no `.env.development`, sem
  renovação. Vale o mais curto dos dois, então os dois precisam dos 30 dias.

## 8. Arquitetura

### 8.1 Onde mora cada regra

- **API:** validação, repetição (expansão e escopos), produtividade, a
  árvore das categorias (dois níveis, arquivar, excluir), a Análise (as somas
  por categoria e as fatias), o backlog (as listas, a ordem, os números do
  topo, a situação do item, a marca da agenda e o histórico), as metas (as
  medidas, as vigências do valor, o veredito e o histórico, §4.5) e desfazer. É o único lugar com teste de unidade (Vitest), por regra do
  `CLAUDE.md`, e por isso toda regra com borda difícil mora aqui.
- **App:** mostra e pede. Não expande repetição, não calcula produtividade e
  não decide escopo, nem soma a Análise. Faz só cálculo de apresentação:
  montar a grade de datas, posicionar blocos, formatar textos, listar os
  atalhos de repetição de uma data, filtrar a lista de categorias do campo e,
  nos gráficos, a parte de cada fatia e os tons das subcategorias (§5.11);
  no Backlog, o tempo de espera do cartão e o quadro rearranjado enquanto o
  reordenar não volta (§5.13); nas metas, a largura da barra (o número sobre
  o valor, §4.3 e §5.14) e as horas do valor em minutos. Os pontos
  concluídos chegam com até três casas, e a tela só os arredonda para uma,
  sem somá-los (§4.1).
- **"Hoje" vem do navegador.** O app manda `hoje` (data civil local) nas
  consultas de produtividade e nas do backlog (a marca da agenda, os
  detalhes e o "Concluir", §5.13), e nas rotas das metas (criar, mudar o
  valor e encerrar, a lista e o painel da semana, §4.5). Nas que contam (a
  produtividade e o % por dia, a Análise e as fatias, a lista das metas e o
  painel da semana), manda também a `hora` local (`HH:mm`): com o `hoje`, ela
  diz o que já terminou (§4.1, ajuste de 11/11/2026). A API não lê o relógio para decidir regra. Ela
  só o lê para carimbar instantes (`concluida_em`, `criado_em`). Nos testes
  E2E, o Playwright fixa o relógio do navegador.

### 8.2 Datas

- Data civil `AAAA-MM-DD` como **string** em toda a fronteira: JSON, query
  string e SQL (`date`). Hora `HH:mm` (`time`).
- Nunca usar `Date` do JS para data civil. `new Date('2026-10-06')` é meia-noite
  **UTC**, e em São Paulo isso ainda é 05/10. A aritmética de datas fica num
  módulo `DataCivil` por pacote.
- Por padrão, o `pg` converte `date` em `Date` local. A conexão registra um
  parser que devolve a string (OID 1082).
- Sem fuso no servidor. O fuso do usuário é o do navegador
  (`America/Sao_Paulo`).

### 8.3 Modelo de dados (fechado pelas fases 02, 04, 07, 20, 21, 22, 27, 33, 37, 38, 46, 47, 53, 54 e 55)

```
tarefa                      uma tarefa avulsa ou uma série
  id, usuario_id
  titulo, descricao
  data            date      avulsa: a data; série: a primeira ocorrência
  hora            time      nula = dia inteiro
  hora_fim        time      o término; nulo se e só se a hora é nula, e
                            diferente dela; menor que ela = dia seguinte
  duracao_minutos smallint  a duração da de dia inteiro, 1..1439; só com a
                            hora nula; nula = sem duração (012)
  peso            smallint  1..10
  regra           text      RRULE (subconjunto, §3); nula = avulsa
  concluida_em    timestamptz  só avulsa
  nao_feita_em    timestamptz  o "Não fiz"; só avulsa, nunca com concluida_em (008)
  minutos_realizados smallint  o tempo realizado, 1..1439; só avulsa e só com
                            concluida_em; nulo = o planejado (014)
  categoria_id              a categoria ou subcategoria; obrigatória (007)
  item_backlog_id           o item do backlog de que veio; nulo = nenhum; só
                            avulsa (011)
  criado_em, atualizado_em

ocorrencia                  o que difere da série, por ocorrência
  tarefa_id, data_original  (chave)
  excluida        boolean
  concluida_em    timestamptz
  nao_feita_em    timestamptz  o "Não fiz"; nunca com concluida_em (008)
  minutos_realizados smallint  o tempo realizado, 1..1439, só com concluida_em
                            (014)
  editada         boolean   true = os campos abaixo valem no lugar da série
  titulo, descricao, data, hora, hora_fim, duracao_minutos, peso,
  categoria_id              (hora_fim e duracao_minutos com as mesmas regras
                            da tarefa; categoria_id obrigatória na editada,
                            007)

categoria                   dois níveis: categoria e subcategoria (v2, fase 20)
  id, usuario_id
  nome            text      1..NOME_CATEGORIA_MAXIMO; único entre irmãs, sem
                            diferença de maiúsculas, contando as arquivadas
  cor             text      um nome de PALETA_CATEGORIAS; só e sempre na categoria
  pai_id                    nula = categoria; a categoria da subcategoria
  arquivada_em    timestamptz  nula = ativa
  criado_em, atualizado_em

item_backlog                um item do backlog (v3.1, fase 46)
  id, usuario_id
  titulo          text      não vazio sem os espaços
  descricao       text      '' por padrão
  peso            smallint  1..10, 5 por padrão
  categoria_id              a categoria ou subcategoria; obrigatória
  ordem           integer   a posição manual na lista da categoria raiz
  situacao        text      quadro, concluido ou descartado
  descartado_em   timestamptz  só e sempre no descartado
  concluido_em    timestamptz  só e sempre no concluído
  criado_em       timestamptz  a entrada, carimbada pela API
  atualizado_em   timestamptz

meta                        uma meta (v3.2, fase 54)
  id, usuario_id
  categoria_id              o alvo: a categoria (com as subcategorias) ou a
                            subcategoria; nula = todas as tarefas
  medida          text      produtividade, vezes ou horas
  periodo         text      semanal ou fixo
  de              date      semanal: o domingo da semana em que foi criada;
                            fixa: o primeiro dia
  ate             date      semanal: nula em andamento, e o sábado da última
                            semana depois de encerrada; fixa: o último dia
  criado_em, atualizado_em

meta_valor                  as vigências do valor da meta (v3.2, fase 54)
  meta_id, desde  (chave)   desde: na semanal, o domingo da semana em que o
                            valor começou; na fixa, o `de` (uma linha só)
  valor           integer   na unidade da medida: percentual, vezes ou minutos

alteracao                   diário do desfazer (fase 07)
  id, usuario_id, criada_em, desfeita_em
  antes           jsonb     imagem das linhas tocadas e ids criados:
                            tarefas, ocorrencias  linhas cruas, como estavam
                            chaves   ocorrências tocadas uma a uma
                            criadas  ids das tarefas que a operação criou
                            itensBacklog  linhas cruas de item_backlog (v3.1)
                            ligacoesBacklog  { tarefaId, itemBacklogId } das
                                     tarefas ligadas a esses itens

preferencia                 as preferências do usuário (v2.1, fase 37)
  usuario_id                a chave; apagar o usuário apaga a linha
  visao_inicial   text      dia ou semana: a visão em que a raiz abre
  atualizado_em   timestamptz
```

A linha de `preferencia` nasce no primeiro salvar (`PATCH /preferencias`).
Sem ela, valem os padrões da API (`VISAO_INICIAL_PADRAO`): por isso a
migração 009 não cria linha para ninguém, e o `pnpm usuario:criar` também
não. Que a visão seja uma das duas, o banco garante (a restrição
`preferencia_visao_inicial_valida`);
a API grava sempre as preferências inteiras. A migração 010 (v3, fase 38)
tirou o `mes`: primeiro passou a `semana` a linha que o tinha, depois refez
a restrição só com `dia` e `semana`, sem mexer em mais nada.

A categoria é obrigatória em `tarefa` e na `ocorrencia` editada (migração
007), e só existe na editada. Ela tem chave estrangeira `on delete
restrict`: o banco não deixa apagar uma categoria em uso. A API grava a
categoria da ocorrência em toda linha editada, como o peso. Excluir a ocorrência com "Esta tarefa" tira dela a edição (a linha
fica só excluída, com a conclusão), para a ocorrência que não aparece não
prender a categoria. Que a categoria seja do usuário, a API confere (a chave
é simples). Desfazer uma alteração cuja imagem aponta para uma categoria
excluída depois esbarra na chave e é recusado, sem mudar nada. Apagar a
categoria apaga as subcategorias, e apagar o usuário apaga as categorias
dele. Que a subcategoria não tenha filhas, a API garante. Todo
usuário nasce com a lista inicial, pela função `criar_categorias_iniciais`
(migração 005), que o `pnpm usuario:criar` chama na transação do insert.

A migração 007 (fase 27) só roda na agenda sem tarefas (a v2 começa vazia,
com as categorias prontas): com qualquer tarefa no banco, ela falha com uma
mensagem que diz quantas há e o que fazer, e não muda nada. Sem tarefas, ela
torna a categoria obrigatória e apaga o diário `alteracao`, cujas imagens
antigas podiam ter tarefas sem categoria.

A migração 008 (fase 33) acrescenta o "Não fiz", `nao_feita_em`, nulo, em
`tarefa` e em `ocorrencia`. As restrições garantem que ele nunca convive com
`concluida_em` e que, na `tarefa`, só existe na avulsa: o da série mora na
linha de cada ocorrência, como a conclusão. O instante é carimbado pela API.
Ela só acrescenta, e o diário fica: uma imagem gravada antes dela volta com
`nao_feita_em` nulo, que era o estado da tarefa naquela época.

A migração 011 (v3.1, fase 46) cria `item_backlog` e acrescenta
`tarefa.item_backlog_id`, sem mexer em nada que existia. Em `item_backlog`,
as restrições garantem o título não vazio (`item_backlog_titulo_nao_vazio`),
o peso de 1 a 10, a situação numa das três e os instantes coerentes com ela
(`item_backlog_descartado_coerente`, `item_backlog_concluido_coerente`); a
categoria tem chave `on delete restrict` (`item_backlog_categoria_fk`), e
apagar o usuário apaga os itens. Os índices são `(usuario_id,
categoria_id)` e `(categoria_id)`. Em `tarefa`, a chave
`tarefa_item_backlog_fk` é `on delete set null`: excluir o item deixa as
tarefas dele sem a ligação. A restrição `tarefa_do_backlog_sem_repeticao`
deixa a ligação só na avulsa, o índice único parcial
`tarefa_item_backlog_pendente` admite uma tarefa pendente (sem
`concluida_em` nem `nao_feita_em`) por item, e o índice
`tarefa_item_backlog` serve à busca pelas tarefas do item.

A migração 012 (v3.2, fase 53) acrescenta a duração da de dia inteiro,
`duracao_minutos`, nula, em `tarefa` e em `ocorrencia`. As restrições
`tarefa_duracao_minutos_dia_inteiro` e `ocorrencia_duracao_minutos_dia_inteiro`
deixam a coluna só com a hora nula e de 1 a 1439. A tarefa com hora
continua tirando a duração de `hora` e `hora_fim`, e nenhuma regra que olha
o término muda de sentido. Ela só acrescenta, sem guarda: as linhas que
existiam ficam sem duração, e o diário fica (uma imagem gravada antes dela
volta com a duração nula). Excluir a ocorrência com "Esta tarefa" tira a
duração da linha, com a edição.

A migração 013 (v3.2, fase 54) cria `meta` e `meta_valor`, sem mexer em nada
que existia. Em `meta`, as restrições garantem a medida e o período numa das
listas, `ate` nunca antes de `de` (`meta_ate_nao_antes_de_de`), a fixa sempre
com `ate` (`meta_fixa_com_ate`) e, na semanal, `de` num domingo e `ate`, se
houver, num sábado (`meta_semanal_de_domingo_a_sabado`). A categoria tem
chave `on delete restrict` (`meta_categoria_fk`), e apagar o usuário apaga
as metas; os índices são `(usuario_id)` e `(categoria_id)`. Em `meta_valor`,
a chave é `(meta_id, desde)`, o valor é positivo (`meta_valor_positivo`), e
apagar a meta apaga as vigências. A faixa do valor de cada medida é da API.
Nada nas metas grava no diário `alteracao`, e o progresso não se guarda: a
API o calcula das tarefas a cada consulta (§4.5).

A migração 014 (v3.2, fase 55) acrescenta o tempo realizado,
`minutos_realizados`, nulo, em `tarefa` e em `ocorrencia`. As restrições
`tarefa_minutos_realizados_concluida` e
`ocorrencia_minutos_realizados_concluida` deixam a coluna só com
`concluida_em` e de 1 a 1439, e `tarefa_minutos_realizados_so_avulsa`, só na
avulsa, como a conclusão. Ser só da tarefa com duração fica com a API (na
linha da ocorrência, a duração pode ser a da série). Ela só acrescenta, sem
guarda: as linhas que existiam ficam sem tempo informado, e o diário fica
(uma imagem gravada antes dela volta com o tempo nulo).

Desfazer apaga as tarefas criadas e devolve as linhas da imagem com os mesmos
ids. Os itens do backlog voltam primeiro, por cima da linha que ainda existe
(`on conflict` em vez de apagar e inserir, para não desligar as tarefas), e
depois das tarefas as `ligacoesBacklog` religam as que ainda existem, são
avulsas e não se ligaram a outro item. O item excluído volta inteiro; o que
ainda existe volta só na situação (`situacao`, `concluido_em`,
`descartado_em` e `atualizado_em`), porque editar o item não grava no
diário e a edição feita depois fica (fase 47). Toda alteração que toca uma
tarefa ligada guarda também o item dela, e o desfazer devolve o par. A
tarefa da imagem ligada a um item que saiu depois, ou que voltaria pendente
num item que já tem outra pendente, é recusada, sem mudar nada. Só a última alteração do usuário,
ainda não desfeita, pode ser desfeita, e a API guarda as
`ALTERACOES_GUARDADAS` mais recentes.

A regra é gravada como RRULE (padrão, legível e útil para importar do Google
um dia). Na fronteira HTTP ela viaja **estruturada**:

```
repeticao: {
  frequencia: "diaria" | "semanal" | "mensal" | "anual",
  intervalo: 1..99,
  diasSemana?: [0..6],                       // semanal; 0 = domingo
  mensal?: { tipo: "diaDoMes" }
         | { tipo: "diaDaSemana", ordinal: 1..4 | -1 },
  termino: { tipo: "nunca" }
         | { tipo: "em", data: "AAAA-MM-DD" }
         | { tipo: "apos", ocorrencias: 1..999 }
}
```

### 8.4 API (rascunho; o contrato é o `api/docs/openapi.yaml`)

| Rota | Faz |
|---|---|
| `GET /ocorrencias?de&ate` | ocorrências do intervalo, já expandidas e com as exceções aplicadas; antes delas, as da véspera de `de` que atravessam a meia-noite para dentro dele, com a data da véspera (a grade desenha a parte da manhã; nenhuma soma as conta no período) |
| `GET /tarefas/:id` | a tarefa, com a repetição estruturada |
| `POST /tarefas` | cria (avulsa ou repetida) |
| `PATCH /tarefas/:id` | edita ou move; numa repetida exige `escopo` e `dataOriginal`; a hora nova sem `horaFim` mantém a duração, e `hora: null` sem `duracaoMinutos` a guarda na de dia inteiro (§5.8) |
| `DELETE /tarefas/:id` | exclui; numa repetida exige `escopo` e `dataOriginal` |
| `PUT /tarefas/:id/conclusao` | conclui ou desmarca (`dataOriginal` numa repetida); concluir tira o "Não fiz", e desmarcar apaga o tempo realizado |
| `PUT /tarefas/:id/nao-feita` | marca ou desmarca o "Não fiz" (`{ naoFeita }`, `dataOriginal` numa repetida); marcar tira a conclusão e o tempo realizado |
| `PUT /tarefas/:id/tempo-realizado` | corrige o tempo realizado da concluída com duração (`{ minutos }`, de 1 a 1439, ou `null` para voltar ao planejado; `dataOriginal` numa repetida), sem escopo; a pendente, a "Não fiz" e a sem duração são 422 |
| `GET /produtividade?de&ate&hoje&hora` | `{ pontosConcluidos, pontosTotais, percentual \| null }`; `pontosConcluidos` com até três casas, proporcional ao tempo realizado |
| `GET /produtividade/dias?de&ate&hoje&hora` | o mesmo por dia, só os dias com algo que já terminou |
| `GET /analise?de&ate&hoje&hora` | a Análise do período (§4.4): por categoria e subcategoria (com a "geral"), o planejado, o concluído, o que conta e o cumprimento, em pontos e em minutos; o total; e quantas ficaram fora das horas (`diaInteiro`: as de dia inteiro sem duração) |
| `GET /analise/fatias?de&ate&hoje&hora[&categoria]` | o tipo de fatia (`dia`, `semana` ou `mes`) e, em cada fatia do período, o concluído por categoria em pontos e em minutos, só o que já terminou; com `categoria`, por subcategoria dela, com a "geral" |
| `GET /analise/dias?de&ate` | a carga planejada de cada dia com alguma ocorrência (§4.4), sem `hoje`: os pontos, os minutos das que têm duração (com hora ou de dia inteiro com ela) e quantas ficaram fora deles (`diaInteiro`: as sem duração) |
| `POST /alteracoes/:id/desfazer` | desfaz a última alteração do usuário |
| `GET /categorias` | as categorias do usuário em árvore, ativas e arquivadas, em ordem de pt-BR |
| `POST /categorias` | cria uma categoria (`{ nome, cor }`) ou subcategoria (`{ nome, paiId }`) |
| `PATCH /categorias/:id` | renomeia, troca a cor, move a subcategoria (`paiId`), arquiva e desarquiva (`arquivada`) |
| `DELETE /categorias/:id` | exclui a categoria, com as subcategorias, se nenhuma tem tarefa nem item no backlog nem é alvo de meta (também a encerrada) |
| `GET /backlog[?incluirConcluidos&incluirDescartados&hoje]` | uma coluna por categoria raiz ativa, na ordem da árvore (o item da subcategoria vai na coluna da raiz, com a etiqueta): o cabeçalho, os itens do quadro em ordem, `totalItens` e `somaPesos`, as contagens de concluídos e descartados e, se pedidas, as listas deles (o mais recente primeiro). Todo item traz a marca da agenda (`tarefaAgendada`, a ligada pendente, e `ultimaNaoFeita`); com `hoje`, a `situacaoAgendamento` (`sem_agenda`, `agendado` ou `atrasado`) |
| `GET /backlog/itens/:id?hoje` | o item, a `situacaoAgendamento` e o histórico: as tarefas ligadas, da data mais recente para a mais antiga, cada uma `agendada`, `atrasada`, `concluida` ou `nao_feita` |
| `POST /backlog/itens` | cria um item (`{ titulo, descricao?, peso?, categoriaId }`) no fim da lista da raiz |
| `PATCH /backlog/itens/:id` | edita título, descrição, peso e categoria; trocar de raiz leva o item ao fim da lista nova; a categoria atual vale mesmo arquivada |
| `POST /backlog/reordenar` | grava `{ itens: [{ id, categoriaId, ordem }] }` numa transação; `categoriaId` é a lista de destino, e a raiz da categoria atual mantém a subcategoria; só itens do quadro |
| `POST /backlog/itens/:id/descartar` | do quadro para Descartados, sem tarefa ligada pendente |
| `POST /backlog/itens/:id/restaurar` | de Descartados para o fim da lista; com alguma tarefa ligada concluída (concluída com o item descartado), para Concluídos |
| `DELETE /backlog/itens/:id` | exclui o item, com desfazer, que religa as tarefas dele |
| `POST /backlog/itens/:id/agendar` | cria a avulsa ligada ao item (`{ data, hora?, horaFim?, duracaoMinutos?, peso?, categoriaId? }`, com o título, a descrição, o peso e a categoria dele no que não vier); só no quadro e sem outra ligada pendente |
| `POST /backlog/itens/:id/concluir?hoje` | conclui a ligada pendente, no dia dela, ou cria a ligada já concluída em `hoje`, sem hora; o item fica concluído |
| `POST /backlog/itens/:id/reagendar-atrasada?hoje` | marca "Não fiz" na ligada atrasada e cria a nova, como o agendar, numa alteração só |
| `GET /preferencias` | as preferências do usuário, inteiras (`{ visaoInicial }`), com os padrões onde nada foi salvo |
| `PATCH /preferencias` | grava só os campos enviados, criando a linha se ela não existe, e responde as preferências inteiras; valor fora da lista (também `mes`, desde a v3) ou campo desconhecido é 422 |
| `GET /metas?hoje&hora` | as metas do usuário, em andamento e encerradas, em ordem de criação: o alvo (`categoriaId`, nulo = todas), a medida, o período, `de`, `ate` e as vigências do valor (`valores: [{ desde, valor }]`, em ordem); e o progresso (§4.5, fase 57): a `situacao` (`em_andamento`, `futura` ou `encerrada`), o `periodoAtual` e, na semanal, o `historico` (vazio na fixa), cada período com `{ de, ate, valor, numero, veredito }` (`atingida`, `nao_atingida`, `em_andamento`, `neutra` ou `futura`; `numero` em percentual, nulo sem nada que conte, em vezes ou em minutos) |
| `GET /metas/semana?data&hoje&hora` | o painel "Metas da semana" (§4.5): as semanais que valiam na semana de domingo a sábado de `data`, com o `progresso` dela, e depois as fixas que a cruzam, com o do período inteiro; cada uma com a definição e as vigências, como em `GET /metas`, e o `progresso` (`{ de, ate, valor, numero, veredito }`) |
| `POST /metas?hoje` | cria (`{ categoriaId, medida, periodo, valor, de?, ate? }`): a semanal começa no domingo da semana de `hoje`, sem `ate` e sem aceitar datas; a fixa exige `de` e `ate`, com no máximo `PERIODO_MAXIMO_DIAS` entre eles. O alvo é do usuário e ativo (o arquivado é 409, como na tarefa) |
| `PATCH /metas/:id?hoje` | na semanal, só `{ valor }`, que vale desde o domingo da semana de `hoje` (as vigências de antes ficam; a encerrada não se edita); na fixa, `{ valor?, de?, ate? }`, com a vigência única desde `de`. Alvo, medida e período são 422 |
| `POST /metas/:id/encerrar?hoje` | só a semanal em andamento: `ate` vira o sábado da semana anterior à de `hoje`, e a vigência que começaria depois dele sai; a que começou na semana de `hoje`, a fixa e a encerrada são 409 |
| `DELETE /metas/:id` | apaga a meta e as vigências |

Toda rota que altera tarefas responde com o `alteracaoId`. As de categoria,
as de preferências e as de metas não têm desfazer. No backlog, excluir, agendar, concluir
e reagendar têm. A tarefa (`GET /tarefas/:id` e as respostas que a trazem) e
a ocorrência trazem `itemBacklogId` e `origemBacklog` (`{ id, criadoEm }`,
a entrada do item), nulos sem ligação, `duracaoMinutos` (v3.2), a duração
da de dia inteiro, nula na com hora e na sem duração, e `minutosRealizados`
(v3.2), o tempo realizado da concluída, nulo sem tempo informado (e sempre
na série: o de cada ocorrência vem em `GET /ocorrencias`). Os pontos
concluídos (`/produtividade`, `/produtividade/dias`, `/analise` e
`/analise/fatias`) vêm com até três casas; os planejados e os que contam
continuam inteiros. O `duracaoMinutos` vai
também no `POST /tarefas`, no `PATCH /tarefas/:id` e no agendar e no
reagendar do backlog; com hora, ou fora de 1 a 1439, é 422.

### 8.5 Bancos e migrações

- **Dois bancos:** o de desenvolvimento, que é o seu de uso real (o
  `pnpm dev` usa ele), e o de testes (`.env.test`), descartável.
- O schema vem de **migrações numeradas** em `api/sql/migracoes/NNN-nome.sql`,
  aplicadas por `pnpm db:migrar`, que registra cada uma numa tabela
  `migracao`. Uma migração que chegou à `main` nunca muda. Mudança de schema
  é migração nova.
- No banco de desenvolvimento, os agentes só rodam `pnpm db:migrar`. Nunca
  rodam seed, testes, `truncate`, `drop` ou `delete` ali.

### 8.6 Portas

| Uso | API | App |
|---|---|---|
| desenvolvimento (`pnpm dev`) | 4711 | 4710 |
| testes (Vitest e Playwright) | 4001 | 4173 |
| testes numa vaga do plano (1, 2 e 3) | 4011, 4021, 4031 | 4183, 4193, 4203 |

As de desenvolvimento, 4710 e 4711, são também as publicadas na tailnet
pelo `tailscale serve`, com o mesmo número (§7); as de teste ficam só no
loopback.

As portas são separadas para que os testes rodem com a sua agenda aberta. As
de teste vêm do `api/.env.test` (`PORT` e `PORTA_APP_TESTE`, a partir da fase
01b). Cada vaga do plano de construção tem as suas e um banco de testes
próprio, para que fases em paralelo testem ao mesmo tempo
(`docs/plano/README.md`).

## 9. Constantes

Número de comportamento mora numa constante com nome, não solto na lógica. Na
API, em `api/src/config/constantes.ts`. No app, em
`app/src/shared/config/constantes.ts`. Os valores que os dois usam são
iguais, e a API é a autoridade.

| Nome | Valor | De onde vem |
|---|---|---|
| `PESO_CASAS_DECIMAIS` / `PESO_PADRAO` | 3 / 5 | §2 (peso positivo sem limite superior) |
| `DURACAO_PADRAO_MINUTOS` | 60 | §2 e §5.8, o término de uma tarefa com hora que não o informa (criar, ou mover da faixa "dia inteiro" para a grade a de dia inteiro sem duração; com duração, o término é a hora mais ela, v3.2); no app, é o término que o formulário põe com o início (§5.5: o clique na grade, 15:40 → 15:30 – 16:30, e o "Dia inteiro" desmarcado) e o do fantasma da criação enquanto o término está incompleto, e a altura do arraste vindo da faixa da que não tem duração (§5.8; a com duração anda com ela, fase 56) |
| `DURACAO_MAXIMA_MINUTOS` | 1439 | §2, a maior duração da de dia inteiro (23 h 59, um minuto a menos que o dia, o maior término possível de uma tarefa com hora); de 1 a ela. Na API desde a fase 53; a fase 55 a usa no tempo realizado e a 56 a repete no app, no campo de duração |
| `TITULO_MAXIMO` | 200 | §2 |
| `DESCRICAO_MAXIMA` | 8000 | §2 |
| `INTERVALO_REPETICAO_MAXIMO` | 99 | §3, Personalizar |
| `OCORRENCIAS_MAXIMAS` | 999 | §3, "após N" |
| `META_VEZES_MAXIMA` / `META_HORAS_MAXIMAS` | 999 / 999 | escopo v3.2 §3.1, o maior valor da meta de vezes e o da de horas, em horas (a API grava as horas em minutos, até 999 × 60); a produtividade vai de 1 a 100%. Na API desde a fase 54; o app os repete desde a fase 59, no valor do formulário da meta (§5.14) |
| `PERIODO_MAXIMO_DIAS` | 3660 | consultas e período personalizado (~10 anos); medido na fase 01: de 28 a 79 ms para expandir 300 séries com o laço sobre dias inteiros |
| `PRIMEIRO_DIA_SEMANA` | domingo | §4.2 |
| `FATIA_DIARIA_MAXIMA_DIAS` | 14 | §4.4, as barras da Análise fatiam por dia o período de até 14 dias, contando as pontas (a Semana); só na API (fase 29) |
| `FATIA_SEMANAL_MAXIMA_DIAS` | 92 | §4.4, acima da fatia diária e até 92 dias, por semana de domingo a sábado (o Mês); acima, por mês (o Ano); só na API (fase 29) |
| `PASSO_ARRASTE_MINUTOS` | 15 | §5.8 |
| `LIMIAR_ARRASTE_PX` | 5 | §5.8, clique × arraste (só no app; medido na fase 01); no toque, o dedo que anda isto antes do toque longo não arrasta |
| `TOQUE_LONGO_MS` | 500 | §5.8, quanto tempo o dedo fica parado numa tarefa para o arraste começar no toque (só no app; fase 44); também num cartão do backlog (§5.13, fase 51) |
| `BORDA_ROLAGEM_ARRASTE_PX` | 48 | §5.8, a que distância da borda de cima ou de baixo da grade o ponteiro do arraste a faz rolar sozinha (só no app; fase 44); no Backlog, da borda esquerda ou direita do quadro e da de cima ou de baixo da lista (§5.13, fase 51) |
| `ROLAGEM_ARRASTE_PX_POR_S` | 480 | §5.8, a velocidade da rolagem automática do arraste, em px por segundo (dez horas da grade por segundo; só no app; fase 44); também a do quadro e da lista do Backlog (§5.13, fase 51) |
| `DURACAO_AVISO_DESFAZER_MS` | 8000 | §5.9 |
| `ALTERACOES_GUARDADAS` | 50 por usuário | §5.9, poda do diário |
| `LARGURA_LAYOUT_LARGO_PX` | 1024 | §5, de onde a janela usa o layout largo; abaixo, o compacto. O `--breakpoint-largo` do `index.css` repete o valor, como a paleta repete as cores (só no app; fase 39, no lugar da largura mínima que a casca exigia até a v2.1) |
| `SEMANAS_SELETOR_DATA` | 6 | §5.11, o seletor de data do Personalizado da Análise tem sempre seis linhas, como no Google (só no app; fase 08) |
| `MINUTOS_MINIMOS_BLOCO` | 30 | §5.3, a altura mínima do bloco de tarefa com hora, para caber o título; o lado a lado conta o bloco desenhado, e as da mesma categoria que só se cruzam por ela viram o bloco agrupado (só no app; fase 09, renomeada na fase 24; o bloco agrupado é ajuste da v2.1) |
| `LINHAS_FAIXA_RECOLHIDA` | 3 | §5.3, a faixa "dia inteiro" recolhida cresce até três linhas; com mais, duas tarefas e "+N mais" (só no app; fase 09) |
| `MINUTOS_ACIMA_NA_ROLAGEM` | 60 | §5.3, a rolagem inicial deixa a hora atual uma hora abaixo do topo da grade (só no app; fase 09) |
| `MINUTOS_TRECHO_CLIQUE` | 30 | §5.5, o clique num horário vazio cria no começo do trecho de meia hora clicado, como no Google (só no app; fase 12) |
| `NOME_CATEGORIA_MAXIMO` | 40 | escopo v2 §1, o nome da categoria, sem os espaços das pontas (fase 20) |
| `PALETA_CATEGORIAS` | `vermelho`, `laranja`, `amarelo`, `verde`, `turquesa`, `azul`, `anil`, `roxo`, `rosa`, `cinza` | escopo v2 §1, as cores da categoria, guardadas por nome; o app dá a cada uma um token por tema (fase 20) |
| `CADENCIA_RELOGIO_MS` | 60000 (um minuto) | §4.3 e §5.3, a tela relê o relógio do navegador: o hoje muda na virada do dia, a linha da hora anda e o que conta é pedido de novo com a hora nova (só no app; fase 17; o pedido a cada minuto é do ajuste de 11/11/2026) |
| `VISAO_INICIAL_PADRAO` | `semana` | escopo v2.1 §3 e §5.12, a visão em que a raiz abre enquanto o usuário não escolhe outra; no app, também quando as preferências não carregam (fase 37) |
| `DIAS_POR_MES_DA_ESPERA` / `DIAS_POR_ANO_DA_ESPERA` | 30 / 365 | §5.13, o tempo de espera do cartão do backlog: de 30 dias em diante, em meses (os dias divididos por 30, para baixo); de 365 em diante, em anos (por 365, para baixo) (só no app; fase 48) |

## 10. Testes

- **API:** Vitest. As regras puras (repetição, produtividade, Análise,
  `DataCivil`) têm testes de exemplo e um **teste de referência**: uma
  implementação ingênua, dia a dia, só nos testes, comparada com a real em
  dados aleatórios com semente fixa. O progresso das metas (§4.5, fase 57)
  também: a lista e o painel da semana, contra semanas e medidas somadas dia a
  dia (`spec/modulos/meta/referenciaDoProgresso.ts`).
- **App:** Playwright E2E, com relógio fixo (`page.clock`), fuso
  `America/Sao_Paulo`, locale `pt-BR` e massa SQL em `api/sql/teste/`,
  ancorada em outubro de 2026. Cinco jornadas usam o sistema de ponta a
  ponta: a da v1 (`jornada.spec.ts`), a da v2 (`jornada-v2.spec.ts`), a da
  v3, no celular (`jornada-celular.spec.ts`), e a da v3.2
  (`jornada-metas.spec.ts`), do planejar ao cumprir uma meta (o tempo
  corrigido nos detalhes e desfeito, o ✓, as horas realizadas na Análise, o
  valor novo da semanal com o histórico, encerrar e excluir), no computador e
  no celular, com o usuário da massa que não tem tarefa nenhuma; e a da v3.1
  (`jornada-backlog.spec.ts`), o backlog do quadro à agenda e de volta, no
  computador e no celular, com o usuário do backlog.
- **O celular:** os cenários do compacto rodam no Pixel 7 emulado do
  Playwright (412 × 839, `isMobile`, com toque), em specs próprios
  (`*-celular.spec.ts`: a casca, a grade, as janelas da tarefa, a Análise,
  Categorias, o arraste, o Backlog, as Metas e a jornada), que começam com
  `test.use(CELULAR)` (de `spec/e2e/suporte/celular.ts`), na mesma suíte e no
  mesmo projeto; as jornadas do backlog e das metas, e os specs que juntam o
  largo e o compacto, põem o mesmo aparelho num `describe`, sem o
  `defaultBrowserType`, que lá não vale. Os
  specs de sempre continuam a 1440 × 900 e são a prova de que o largo não
  mudou. As conferências padrão do compacto são `semRolagemHorizontal(page)`
  (a página não passa da largura da janela) e
  `semRolagemHorizontalNoPainel(page)` (nada rola na horizontal dentro do
  painel, `suporte/painel.ts`). O toque simples é o `tap()` do Playwright; o
  dedo que anda, o toque longo e os dois dedos são o
  `Input.dispatchTouchEvent` do CDP (`suporte/dedo.ts` e `suporte/toque.ts`),
  com o relógio parado da página andando o tempo do toque longo.
- **A massa tem categorias:** cada usuário recebe a lista inicial pela mesma
  função da migração 005 (`007-categorias.sql`, doze ids seguidos por
  usuário, na ordem da função), e toda tarefa da massa tem uma, achada pelo
  usuário e pelo nome (`select id from categoria where usuario_id = 1 and
  nome = 'Sono'`). As do usuário 1 ficam fora de Carreira, das filhas dela e
  de Sono, que o E2E da tela Categorias exclui esperando sucesso. A duração na
  grade, com a meia-noite, tem a sua (`040-grade-duracao.sql`, junho de
  2026), e a Análise tem um usuário só dela (`050-analise.sql`, o usuário 5,
  com Trabalho e FAR arquivadas), onde o exemplo do §4.4 é literal. O
  Backlog também (`070-backlog.sql`, o usuário 6, com Casa, Lazer e Antigos,
  arquivada, além da lista inicial), com a entrada dos itens fixa contra o
  hoje dos specs; e as Metas (`080-metas.sql`, o usuário 7, fase 59), com
  tarefas de setembro e outubro de 2026 (com duração, tempo realizado e "Não
  fiz") e oito metas das três medidas e dos dois períodos, cujos números o
  cabeçalho do arquivo conta. Por elas, a primeira categoria criada pela API
  é a 89.
- **Prints:** o projeto Playwright `prints`, fora da suíte padrão, gera PNG das
  telas nos dois temas em `app/prints/`, que o git ignora: a página inicial e,
  no Pixel 7, o Dia, a Semana, a Análise e Categorias
  (`spec/prints/celular.prints.ts`). É ferramenta avulsa: nenhuma fase
  depende dele.

## 11. Registro de decisões

### v1 (sessão de grill de 06/10/2026)

As três marcadas com *(v2)* foram revistas pela v2, na tabela seguinte; as
marcadas com *(v2.1)*, pela v2.1 ([escopo](plano/v2.1/escopo.md)); e as
marcadas com *(v3)*, pela v3 (a última tabela).

| # | Decisão |
|---|---|
| 1 | Um usuário, com o login do template. Sem cadastro. |
| 2 | Tarefa: título, descrição, data, hora opcional, peso e concluída. *(v2: a tarefa com hora ganhou o término, e toda tarefa, a categoria; v2 3, 4 e 15.)* |
| 3 | Peso de 1 a 10, padrão 5. |
| 4 | Repetição completa como no Google: atalhos, Personalizar e os três escopos. |
| 5 | Visões: só Dia, Semana e Mês. O período personalizado existe só para a produtividade, sem visualização. *(v2: ele mora na Análise, que o mostra por categoria; v2 11.)* *(v3: o Mês saiu; escopo §8)* |
| 6 | Na visão Mês, só os dias do mês contam. *(v3: a visão Mês saiu; a regra vale para o Mês da Análise, §4.2)* |
| 7 | Contam as tarefas até hoje e as futuras já concluídas. *(v2.1: e as futuras marcadas "Não fiz"; v2.1 2.)* *(Ajuste de 11/11/2026: só as que já terminaram, em qualquer estado.)* |
| 8 | Produtividade no cabeçalho e num painel ao lado da agenda, com a calculadora de período. *(v2: o painel fica na gaveta, e a calculadora foi para a Análise; v2 8 e 9.)* |
| 9 | A atrasada fica no dia dela e, concluída depois, conta normalmente. |
| 10 | Extras: arrastar e soltar e desfazer. Sem atalhos de teclado e sem pesquisa. |
| 11 | Tema claro e escuro, seguindo o sistema. |
| 12 | Aparência parecida com a do Google, sem fidelidade de pixel nem prints de referência (revista em 06/10/2026; antes, prints comparados pelo agente). Sem checkpoint humano. |
| 13 | Sem tela de configurações: valores fixos (domingo, 24 h, pt-BR). *(v2.1: o menu do usuário abre as Preferências, com a visão inicial.)* |
| 14 | Uso diário por `pnpm dev`. Sem fase de build de produção nem instalação. |
| 15 | Os bancos e os `.env` completos são criados pelo usuário antes da fase 00. |
| 16 | Sessão longa pelo `.env` (30 dias), sem código. |
| 17 | A produtividade por dia nas grades entra na primeira versão. |
| 18 | Orquestração do Nudge, com um commit por fase na `main` e push. |

As decisões técnicas da montagem do plano, que não foram perguntadas, estão
em [plano/v1/decisoes.md](plano/v1/decisoes.md).

### v2 (sessão de grill de 12/10/2026)

As 20 primeiras são as do [escopo da v2](plano/v2/escopo.md) (§9); as 21 a 24,
as perguntas de produto que o usuário respondeu na montagem do plano
([plano/v2/decisoes.md](plano/v2/decisoes.md)). As marcadas com *(v3)* foram
revistas pela v3, as com *(v3.1)*, pela v3.1, e as com *(v3.2)*, pela v3.2.

| # | Decisão |
|---|---|
| 1 | O empenho se mede por pontos: planejado, concluído e cumprimento por categoria, com pizzas do planejado e do concluído lado a lado. *(v3: no compacto, uma abaixo da outra; §5.11)* |
| 2 | O planejado é o período inteiro, inclusive as futuras pendentes. O cumprimento usa a regra da produtividade (só o que venceu). |
| 3 | Dois níveis. A tarefa fica numa categoria ou numa subcategoria. |
| 4 | Categoria obrigatória, sem valor padrão no popover. |
| 5 | A lista inicial entra como o usuário escreveu e se ajusta pelo uso. |
| 6 | As categorias se mantêm numa tela própria, com arquivar. Excluir só sem tarefas. *(v3.1: e sem itens no backlog; v3.1 21)* *(v3.2: e sem metas, mesmo encerradas; v3.2 25)* |
| 7 | Cor só na categoria, de uma paleta fixa. Ela pinta os blocos da agenda. |
| 8 | O ≡ vira a gaveta de navegação (Agenda, Análise, Categorias). *(v3.1: e o Backlog, entre a Agenda e a Análise; v3.1 13)* *(v3.2: e as Metas, entre o Backlog e a Análise; v3.2 9)* |
| 9 | Saem da lateral da agenda o botão de criar, o calendário pequeno e a calculadora. Entra a pizza do planejado. |
| 10 | Todo número diz o que calcula e de que período, com o detalhe no hover. |
| 11 | Análise com Semana, Mês, Ano e Personalizado. Abre no período da agenda. |
| 12 | Barras empilhadas do concluído, fatiado pelo período. |
| 13 | Clicar numa categoria mostra as subcategorias dela nos gráficos. |
| 14 | O término desenha o bloco e soma horas, com o alternador Pontos \| Horas na Análise. *(v3.2: no concluído, as horas são o tempo realizado; v3.2 5)* |
| 15 | Término obrigatório quando há hora, com padrão de 1 h. |
| 16 | As tarefas de dia inteiro ficam fora das horas. *(v3.2: as de dia inteiro com duração entram; v3.2 1)* |
| 17 | O término pode atravessar a meia-noite, e a tarefa conta inteira no dia do início. |
| 18 | Nenhum gesto novo na grade (nem esticar o bloco, nem arrastar para criar). *(v3: continua; no toque, o arraste é pelo toque longo, e nenhum outro gesto entra; v3 7 e 9)* |
| 19 | A migração para se houver tarefas no banco. |
| 20 | Antes desta versão, as correções da meia-noite e da repetição com "Todas" (a v1.1). O desfazer fora de ordem fica para depois. |
| 21 | Excluir uma categoria leva as subcategorias junto, desde que nenhuma tenha tarefa; senão, a recusa diz quais têm. *(v3.1: nem item no backlog; v3.1 21)* *(v3.2: nem meta; v3.2 25)* |
| 22 | A tela Categorias não tem desfazer. Excluir pede confirmação; arquivar se reverte desarquivando. |
| 23 | A gaveta funciona como a barra lateral da v1: começa aberta, o ≡ a recolhe e mostra, e o estado vale para as três telas. Na Análise e em Categorias, só a lista de telas. *(v3: no compacto, é uma folha sobreposta, fechada por padrão; v3 4)* *(v3.1: são quatro telas, e no Backlog também só a lista; v3.1 13)* *(v3.2: são cinco, e nas Metas também só a lista; v3.2 9 e 27)* |
| 24 | A categoria "Família, amigos e relacionamentos" da lista inicial se chama "FAR". |

As decisões técnicas da montagem e da construção da v2 estão em
[plano/v2/decisoes.md](plano/v2/decisoes.md).

### v2.1 (decisões de 15/10/2026)

As do [escopo da v2.1](plano/v2.1/escopo.md) (§6). As marcadas com *(v3)*
foram revistas pela v3.

| # | Decisão |
|---|---|
| 1 | A v2.1 traz o "Não fiz", a carga planejada nos dias e as preferências, começando pela visão em que a agenda abre. |
| 2 | A futura marcada "Não fiz" conta já, como a futura concluída. *(Ajuste de 11/11/2026: as duas esperam o término.)* |
| 3 | Sem "Adiar": mover é adiar, e a tarefa pesa uma vez. Uma cópia a faria pesar duas vezes. |
| 4 | Mover e excluir a atrasada continuam como estão, sem aviso. |
| 5 | A Análise não muda: o "Não fiz" aparece só no cumprimento. |
| 6 | A "Não fiz" aparece em contorno: fundo vazio, borda na cor da categoria e ✕ antes do título. |
| 7 | Hoje mostra a carga planejada, não o %. O % por dia fica nos dias até ontem. *(O ajuste de 11/11/2026 não muda isso: o % de ontem conta só o que já terminou.)* |
| 8 | A carga mostra pontos e horas ("12 pts · 5 h"), só no Dia e na Semana. *(v3: na Semana compacta, só os pontos; v3 5)* |
| 9 | As preferências ficam num diálogo aberto pelo menu do avatar. A primeira é a visão em que a agenda abre. |
| 10 | *(ajuste de 16/10/2026, depois da entrega)* O ícone da tarefa nas grades alterna a situação: pendente → concluída → "Não fiz" → pendente, sem abrir os detalhes. A pendente deixa de mostrar o ✓. |

As decisões técnicas da montagem e da construção da v2.1 estão em
[plano/v2.1/decisoes.md](plano/v2.1/decisoes.md).

### v3 (montagem de 27/10/2026)

As do [escopo da v3](plano/v3/escopo.md) (§12), tomadas na montagem do plano,
sem pergunta, a partir de um pedido de duas linhas: tornar a agenda usável no
celular, possivelmente pelo Tailscale, e, se coubesse, tirar a visão Mês.

| # | Decisão |
|---|---|
| 1 | A v3 torna a Agenda usável no celular, pela tailnet, sem app nativo e sem build de produção: o mesmo `pnpm dev` desta máquina. |
| 2 | Dois layouts pela largura: largo (de 1024 px) e compacto (abaixo). O celular usa o compacto; uma janela estreita no PC também. A largura mínima da casca sai. |
| 3 | A visão Mês sai da Agenda; a Análise continua com o Mês. `/mes/...` leva à Semana da data; nas Preferências, quem tinha Mês passa a Semana. |
| 4 | No compacto, o cabeçalho tem duas linhas (título e % em cima; Hoje, ‹ › e o seletor embaixo), sem o nome "Agenda"; a gaveta é uma folha sobreposta, fechada por padrão. |
| 5 | A Semana compacta mantém os sete dias: blocos sem ícone e com o texto cortado pela largura, e o canto só com o % ou os pontos. O Dia é a visão principal do celular. |
| 6 | Criação, detalhes e o popover do bloco agrupado abrem como folhas pela base da tela no compacto, com o mesmo conteúdo. |
| 7 | Arrastar no toque é pressionar e segurar; a grade rola sozinha perto das bordas. |
| 8 | O detalhe do hover não ganha equivalente no toque nesta versão. |
| 9 | Nenhum gesto além do toque longo (a decisão 18 da v2 continua). |
| 10 | O app chama a API no host da página, na porta `VITE_API_PORTA`. |
| 11 | O acesso pelo celular é por `tailscale serve`, com API e app ainda só no loopback, em HTTP (cifrado pelo WireGuard). HTTPS é opção documentada. |
| 12 | O E2E do celular roda no Pixel 7 emulado, em specs próprios na mesma suíte; os specs de sempre provam que o largo não mudou. |

As decisões técnicas da montagem e da construção da v3 estão em
[plano/v3/decisoes.md](plano/v3/decisoes.md).

### v3.1 (montagem de 29/10/2026)

As do [escopo da v3.1](plano/v3.1/escopo.md) (§10): as 12 primeiras foram
perguntadas ou pedidas pelo usuário, e as 13 a 21 são as propostas do
escopo, tomadas sem pergunta e mantidas na construção. A marcada com
*(v3.2)* foi revista pela v3.2.

| # | Decisão |
|---|---|
| 1 | O backlog é uma tela própria: um quadro como o do Trello, com uma lista por categoria. |
| 2 | Guardar quando o item entrou é essencial. Guarda-se o histórico completo: a entrada, cada agendamento e a saída. *(Os detalhes mostram a entrada e os agendamentos; a saída, `concluido_em` e `descartado_em`, fica guardada sem aparecer neles, §5.13.)* |
| 3 | Agendar não tira o item do backlog: cria uma tarefa ligada na agenda, e o cartão mostra se ele está agendado. |
| 4 | Nenhuma tarefa da agenda vai para o backlog. A que não foi feita fica no dia dela, atrasada ou "Não fiz". |
| 5 | Agendar é pelos detalhes do item. Nada de arrastar para a grade. |
| 6 | Concluir a tarefa ligada conclui o item. Um agendamento pendente por vez; "Não fiz" devolve o item a sem agenda. |
| 7 | "Concluir" direto no quadro cria a tarefa concluída hoje, e ela conta. |
| 8 | Descartar guarda o registro, e o item pode voltar. Excluir apaga, com desfazer. |
| 9 | A ordem é manual, como no Trello. Arrastar entre listas troca a categoria. |
| 10 | O item pode ter uma subcategoria, opcional, mostrada como etiqueta no cartão. |
| 11 | No celular, as listas ficam lado a lado, e o quadro rola para o lado. |
| 12 | A entrada é sempre o instante da criação, sem edição. A v3.1 é só o backlog. |
| 13 | O link "Backlog" fica na gaveta entre Agenda e Análise, e o cabeçalho tem só o título. *(v3.2: as Metas entram entre o Backlog e a Análise, com o mesmo cabeçalho; v3.2 9)* |
| 14 | O topo da lista mostra a contagem e a soma dos pesos, calculadas pela API. |
| 15 | Reordenar, trocar de lista, editar e descartar não têm desfazer. Excluir e concluir têm. |
| 16 | O item se cria pelo título, no fim da lista, com peso 5. |
| 17 | "Concluídos" e "Descartados" ficam recolhidos no fim de cada lista. |
| 18 | A tarefa ligada não se repete, e item e tarefa se editam independentes depois do Agendar. |
| 19 | Nos detalhes do item atrasado, "Não fiz e agendar de novo". |
| 20 | Com tarefa ligada pendente, "Concluir" conclui essa tarefa, e "Descartar" é recusado. |
| 21 | A categoria arquivada leva a lista junto, e excluir uma categoria exige que ela não tenha itens. |

Duas coisas do texto do escopo ficaram de fora na construção: o Agendar não
troca o peso nem a subcategoria (a tarefa leva os do item, que se trocam
antes, nos detalhes, ou na agenda, depois; a API aceita os dois, e a tela
não os pede), e a folha dos detalhes no celular não fecha deslizando
(decisão 9 da v3). As decisões técnicas da montagem e da construção da v3.1
estão em [plano/v3.1/decisoes.md](plano/v3.1/decisoes.md).

### v3.2 (conversa de 30/10 a 02/11/2026)

As do [escopo da v3.2](plano/v3.2/escopo.md) (§9): as 17 primeiras foram
perguntadas ou pedidas pelo usuário, e as 18 a 27 foram ditas na conversa
como suposições, sem objeção, e mantidas na construção.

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
| 17 | As fases do escopo (§8): da 53 à 61. |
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

As *propostas* do texto do escopo foram mantidas, entre elas o limite de
1 min a 23 h 59, a duração e o tempo realizado andando nos escopos, a
Duração no Agendar, mudar a duração mantendo o tempo informado, os máximos
das metas como constantes, a meta fixa que começa antes de hoje, o texto
"Tempo alterado", o "Começa em" da meta que ainda não começou, a tela
Metas com só o título no cabeçalho, a ordem do histórico, as Encerradas
recolhidas, a forma do formulário, "Nenhuma meta nesta semana." e a recusa
de excluir a categoria com metas.
A construção acrescentou duas bordas que o escopo não previa: a semanal que
começou na semana de hoje não se encerra (exclui-se, porque ficaria sem
semana nenhuma), e encerrar apaga a vigência do valor que só começaria
depois do fim (§8.4). As decisões técnicas da montagem e da construção da
v3.2 estão em [plano/v3.2/decisoes.md](plano/v3.2/decisoes.md).

### Ajustes pós-v3.2 (14–15/12/2026, sem plano)

Registrados em [mudancas-sem-plano/](mudancas-sem-plano/README.md) (`15` a `18`):

- **Peso decimal e sem limite superior** ([15](mudancas-sem-plano/concluidas/15-peso-decimal-sem-limite.md)):
  `peso` aceita qualquer número positivo com até 3 casas decimais (`PESO_CASAS_DECIMAIS = 3`), sem teto, na tarefa, na ocorrência e no backlog (migração `015`).
- **Descrição em Markdown** ([16](mudancas-sem-plano/concluidas/16-descricao-em-markdown.md)):
  a descrição passa a ser editada com pré-visualização (**Escrever / Visualizar**) e renderizada em Markdown seguro (GFM + quebras simples) nos detalhes da tarefa.
- **Periodicidade no modal de criação** ([17](mudancas-sem-plano/concluidas/17-periodicidade-no-modal-de-criacao.md)):
  o seletor de repetição (atalhos e **Personalizar…**) entra direto no popover/folha de criação, sem precisar abrir **Mais opções** (que continua preservando a escolha).
- **Coluna "Até agora" na tabela da Análise** ([18](mudancas-sem-plano/concluidas/18-coluna-ate-agora-na-analise.md)):
  em períodos ainda em aberto (`fim >= hoje`, ou com tarefa do último dia atravessando a meia-noite ainda em andamento), a tabela exibe a coluna **Até agora** (`contam`) entre **Planejado** e **Concluído**; em períodos já encerrados, mantém as 3 colunas.

## 12. Para depois

Fica para depois, sem data. Cada item vira uma fase nova no fim da fila.

- Eventos (com duração, no mesmo calendário).
- Pesquisa.
- Atalhos de teclado.
- As preferências que faltam no diálogo (§5.12): primeiro dia da semana,
  ocultar concluídas e tema manual.
- O detalhe do hover ao toque: o "8 de 10 pontos" do % do dia, o que a
  carga soma e o detalhe das colunas da Análise, que no celular não aparecem
  (§5).
- Uma visão de lista para o celular, a "Programação" do Google.
- Lembretes e notificações.
- Importar as tarefas do Google Tasks.
- Subtarefas.
- Build de produção (subir sozinha no logon já é o atalho na pasta
  Inicializar, em modo dev).
- Visões Ano e N dias.
- No backlog (escopo v3.1 §8 e o que a construção deixou): arrastar do
  quadro para a grade e um painel dele na gaveta da Agenda; o backlog na
  Análise (a fila por categoria, o tempo de espera e o tempo até concluir);
  pesquisa no quadro, itens que se repetem e listas de verificação no
  cartão; um item com várias tarefas ligadas pendentes (sessões); a saída do
  item nos detalhes; o Agendar trocar o peso e a subcategoria; e a duração
  da tarefa agendada no cartão e no histórico do item.
- No tempo realizado (escopo v3.2 §7): o cronômetro (hoje, o tempo se
  digita); o tempo na tarefa sem duração e na "Não fiz" (o tempo gasto sem
  concluir); uma situação "parcial", separada da concluída; a razão entre o
  real e o planejado ("estimou 10 h, levou 12 h 30") e a carga do dia passado
  com o real.
- Nas metas (escopo v3.2 §7): as metas na Análise (a coluna Meta, a linha nas
  barras e as três leituras: não planejou o suficiente, planejou e não fez,
  fez) e o planejado contra a meta enquanto se monta a semana; metas mensais
  ou anuais que se repetem, metas de pontos e de "no máximo"; a sequência de
  semanas cumpridas; o painel das metas fora da Agenda e o histórico no
  painel; e desfazer nas metas e reabrir uma encerrada.

Fora de vez: vários calendários e feriados.

### Ajuste de 11/11/2026 (depois da v3.2, fora do plano)

Pedido pelo usuário: os cálculos passam a se basear nos horários, não no
dia. Feito direto, sem fase, como os ajustes da v2.1.

| # | Decisão |
|---|---|
| 1 | Uma ocorrência conta só depois de terminar: a com hora, no término (no dia seguinte, a que atravessa a meia-noite ou termina às 00:00); a sem hora, com ou sem duração, no fim do dia dela (§4.1). |
| 2 | Em qualquer estado: a concluída e a "Não fiz" também esperam o término. (A outra opção, contar a fechada na hora, foi perguntada e descartada.) |
| 3 | O planejado e a carga continuam somando tudo do período; o concluído, o que conta, o cumprimento, as fatias, o % por dia e as medidas das metas usam só o que já terminou. A situação e o veredito das metas continuam pelo dia. |
| 4 | A marca "atrasada" (§2 e §5.13) continua por dia: não é cálculo. |
| 5 | O app manda a `hora` com o `hoje` nas consultas que contam e as pede de novo a cada `CADENCIA_RELOGIO_MS`; a API continua sem ler o relógio. |
