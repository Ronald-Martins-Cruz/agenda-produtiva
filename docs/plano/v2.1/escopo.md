# Agenda v2.1 — "Não fiz", carga planejada e preferências

> **Decidida, ainda não construída** (15/10/2026). Os dois primeiros itens vêm
> da lista de [mudanças sem plano](../../mudancas-sem-plano/README.md) (o
> "Não fiz" e a carga planejada nos dias futuros), e o terceiro é um pedido
> novo. As decisões saíram da conversa de montagem deste plano (§6). O
> [design.md](../../design.md) continua descrevendo o sistema como está, e
> cada fase reescreve as seções que muda.

Três mudanças pequenas sobre a v2. A primeira deixa registrar o que você
decidiu não fazer. A segunda mostra, ao montar a semana, quanto já está
planejado em cada dia. A terceira deixa escolher em que visão a agenda abre.

## 1. "Não fiz"

**Hoje.** Uma tarefa tem dois estados, pendente e concluída. A que você
decidiu não fazer fica pendente para sempre, sem diferença da que você ainda
vai fazer. Uma tarefa futura que já se sabe que não vai acontecer não conta
na produtividade até o dia chegar.

**Passa a ser.**

- Nos detalhes, ao lado de "Marcar como concluída", vem a ação **"Não fiz"**.
  A tarefa fica no dia dela e conta como não concluída, como a pendente de
  hoje. Ela fica **fechada**: aparece diferente da pendente e da concluída.
- **Desmarcar** devolve a tarefa à pendente. Os dois estados não convivem:
  concluir uma "Não fiz" a deixa concluída, e marcar "Não fiz" numa
  concluída tira a conclusão.
- **A futura marcada "Não fiz" conta já**, como a futura concluída, porque a
  tarefa já se resolveu. O item 2 do design §4.1 passa a ser: contam as de
  data até hoje, inclusive, e as futuras já concluídas ou marcadas "Não fiz".
- **Na repetida**, vale por ocorrência, como a conclusão, sem perguntar o
  escopo.
- **O desfazer** cobre a ação, como cobre a conclusão (design §5.9).
- **A aparência é em contorno:** fundo vazio, borda na cor da categoria e ✕
  antes do título, sem riscado. O texto fica na cor de texto do tema. Na
  cor da categoria, o amarelo sobre o fundo claro não dá contraste para ser
  lido. No Mês, a tarefa com hora troca o ponto cheio por um ponto vazado.
- **A Análise não muda:** a "Não fiz" conta como não concluída, e o efeito
  aparece no cumprimento de cada categoria.

**Exemplo** (o do design §4.1: semana de 04 a 10/10/2026, hoje é terça,
78%). Marcar "Não fiz" na B (segunda, peso 3, atrasada) deixa a semana em
78%: ela já contava. Marcar "Não fiz" na F (quinta, peso 10, futura) a faz
contar: 18 ÷ 33 = **54%**.

**Fica como está.**

- **Mover a atrasada é adiar.** A data muda, e a tarefa pesa uma vez, no dia
  novo. Não há um "Adiar" que crie uma cópia, porque a cópia faria a mesma
  tarefa pesar duas vezes. Fica registrada a consequência: mover uma
  atrasada continua tirando-a do período dela. No exemplo do design §4.1,
  levar a B para quinta leva a semana a 90%.
- **Excluir a atrasada** continua sem pergunta. Serve para a tarefa criada
  por engano.

## 2. Carga planejada nos dias

**Hoje.** O % por dia nas grades só aparece até hoje (design §4.3). Na hora
de montar a semana, os dias futuros não dizem quanto já está planejado neles.

**Passa a ser.**

- Nas visões **Dia e Semana**, o cabeçalho de **hoje e de cada dia futuro**
  mostra a carga planejada, no lugar onde os dias passados mostram o %:
  **"12 pts · 5 h"**.
- **Hoje mostra a carga, não o %.** O % por dia fica nos dias até ontem. O
  período continua com o % no indicador do cabeçalho e no painel da gaveta.
- **Os números são o planejado da Análise** (design §4.4), dia a dia. Os
  pontos são a soma dos pesos de todas as tarefas do dia, inclusive as
  concluídas e as "Não fiz". As horas são a soma das durações das que têm
  horário. A de dia inteiro conta nos pontos e fica fora das horas. A que
  atravessa a meia-noite conta inteira no dia do início.
- **O detalhe vai no hover**, como todo número (decisão 10 da v2): o que a
  carga soma e quantas de dia inteiro ficaram fora das horas.
- **O Mês não muda:** as células continuam com o %, inclusive a de hoje.
- Atualiza na hora, como o %: depois de criar, concluir, editar, mover,
  excluir e desfazer. Na virada do dia, a carga do dia que acabou dá lugar ao
  %, e o novo hoje passa a mostrar a carga.

## 3. Preferências

**Hoje.** A raiz `/` abre sempre a semana de hoje. Não há preferências: o
design §1 deixa de fora a tela de configurações (decisão 13 da v1).

**Passa a ser.**

- O menu do avatar ganha **"Preferências"**, acima de "Sair". Ele abre um
  diálogo com uma preferência por enquanto: **"Abrir a agenda em" Dia,
  Semana ou Mês**. O padrão é a Semana, como hoje.
- **A visão inicial vale onde hoje vale a semana:** na raiz `/`, sempre na
  data de hoje. A raiz é o que abre o app, o link "Agenda" da gaveta quando
  nenhuma agenda foi aberta na aba e a volta do login sem tela guardada. Vale
  também na página de edição aberta pelo endereço, ao sair sem origem.
  "Hoje", ‹ › e o seletor Dia / Semana / Mês não mudam.
- **Salvar não muda a tela aberta.** A escolha vale na próxima vez que a
  agenda abrir.
- **Fica guardada na API**, com o usuário. Ela vale em qualquer navegador e
  sobrevive a limpar os dados do navegador.
- Sem desfazer: o diálogo tem "Cancelar".
- As outras preferências do backlog (design §12: primeiro dia da semana,
  ocultar concluídas, tema manual) continuam fora. Quando vierem, o diálogo
  é o lugar delas.

## 4. Fora da v2.1

- Um "Adiar" que marque "Não fiz" e crie uma cópia (§1).
- Um aviso ao mover ou excluir uma atrasada (§1).
- Uma coluna "Não fiz" na Análise.
- A carga no Mês.
- As outras mudanças sem plano (03 a 10). A lista de atrasadas (03) já
  conta com o "Não fiz": as marcadas não entrariam nela.
- As candidatas a fase futura do veredito da fase 32 (`pool.on("error")`, o
  guarda do botão na vigia da manhã, o `TS2352` dos specs, o
  `openapi.html`). Elas continuam nas pendências do [ESTADO.md](ESTADO.md).
  A exceção é a limpeza de `entities/produtividade`, que a fase 36 faz
  porque mexe no mesmo código.

## 5. Fases

| # | Fase | Depende de |
|---|---|---|
| 33 | ["Não fiz" na API](fases/33-nao-fiz-api.md) | — |
| 34 | ["Não fiz" na tela](fases/34-nao-fiz-tela.md) | 33 |
| 35 | [Carga planejada na API](fases/35-carga-api.md) | — |
| 36 | [A carga no cabeçalho dos dias](fases/36-carga-tela.md) | 35 |
| 37 | [Preferências: a visão inicial](fases/37-preferencias.md) | — |

A 33, a 35 e a 37 começam juntas. A 34 e a 36 vêm quando a fase de que
dependem estiver na `main`. Migrações: `008` (fase 33) e `009` (fase 37).
As duas só acrescentam, e por isso rodam no banco de uso real, que já tem
tarefas.

## 6. Registro de decisões (15/10/2026)

| # | Decisão |
|---|---|
| 1 | A v2.1 traz o "Não fiz", a carga planejada nos dias e as preferências, começando pela visão em que a agenda abre. |
| 2 | A futura marcada "Não fiz" conta já, como a futura concluída. |
| 3 | Sem "Adiar": mover é adiar, e a tarefa pesa uma vez. Uma cópia a faria pesar duas vezes. |
| 4 | Mover e excluir a atrasada continuam como estão, sem aviso. |
| 5 | A Análise não muda: o "Não fiz" aparece só no cumprimento. |
| 6 | A "Não fiz" aparece em contorno: fundo vazio, borda na cor da categoria e ✕ antes do título. |
| 7 | Hoje mostra a carga planejada, não o %. O % por dia fica nos dias até ontem. |
| 8 | A carga mostra pontos e horas ("12 pts · 5 h"), só no Dia e na Semana. |
| 9 | As preferências ficam num diálogo aberto pelo menu do avatar. A primeira é a visão em que a agenda abre. |

As decisões técnicas da montagem, que não foram perguntadas, estão em
[decisoes.md](decisoes.md).
