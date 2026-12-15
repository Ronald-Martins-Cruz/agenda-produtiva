# Agenda v3.1 — o backlog por categoria

> **Decidida, ainda não construída** (29/10/2026). Vem da lista de
> [mudanças sem plano](../../mudancas-sem-plano/README.md) (a
> [04](../../mudancas-sem-plano/concluidas/04-backlog-por-categoria.md)), mas com outro
> modelo: lá, o backlog era a tarefa sem data, e agendar a tirava dele; aqui,
> o item do backlog e a tarefa da agenda são coisas separadas, e o item só
> sai quando é concluído. As decisões saíram da conversa de 29/10/2026
> (§10). As marcadas como *proposta* foram tomadas sem pergunta e podem mudar
> na montagem. O [design.md](../../design.md) continua descrevendo o sistema
> como está, e cada fase reescreve as seções que muda.

Toda tarefa tem data (design §2). O que você quer fazer, mas ainda não sabe
quando, não tem onde ficar: ou ganha uma data chutada, e pesa num dia que não
é o dele, ou fica fora do sistema. A v3.1 traz o **Backlog**: uma tela
própria, um quadro como o do Trello, com uma lista por categoria. Cada item
espera ali, com o instante em que entrou, até ser feito.

## 1. O item do backlog

- **É uma coisa separada da tarefa.** Tem título, descrição, peso (1 a 10,
  padrão 5) e categoria ou subcategoria (§3), com as regras da tarefa
  (design §2). Não tem data, hora, término nem repetição.
- **Nasce no quadro** e guarda o **instante em que entrou**, carimbado pela
  API, como o `concluida_em`. A entrada não se edita: um backlog trazido de
  outro lugar entra com o dia em que foi criado aqui.
- **Nenhuma tarefa da agenda vai para o backlog.** A tarefa que passou do
  dia sem ser feita fica atrasada no dia dela, ou "Não fiz", como hoje. A
  fisioterapia e o estudo que não aconteceram são a falha daquele dia, e não
  um item para depois. Não existe "Mandar para o backlog".
- **Nunca conta** na produtividade nem na Análise. Só a tarefa da agenda
  conta, com as regras de sempre (design §4).
- **A situação do item** é uma de três: no quadro (sem agenda, agendado ou
  atrasado, §4), concluído ou descartado (§5). Ela segue as tarefas ligadas a
  ele: desmarcar a conclusão da tarefa, ou desfazê-la, devolve o item ao
  quadro sem mais nada.

## 2. O quadro

- **Uma tela nova, "Backlog"**, em `/backlog`, a quarta da casca
  (design §5.2), com o link na gaveta entre Agenda e Análise *(proposta)*. No
  cabeçalho, só o título "Backlog", sem período e sem indicador, como em
  Categorias.
- **Uma lista por categoria ativa**, lado a lado, na ordem da árvore
  (design §5.10), com a cor da categoria. No topo de cada lista, o nome,
  quantos itens ela tem e a soma dos pesos ("Saúde · 3 · 14 pts"), números
  que vêm da API *(proposta)*. Quando as listas não cabem, o quadro rola na
  horizontal, e a página não.
- **A ordem dos cartões é a sua**, como no Trello. Arrastar um cartão
  reordena a lista, e arrastar para outra lista troca a categoria (§3). O
  item novo entra no fim da lista. Reordenar e trocar de lista não têm
  desfazer: arrasta-se de volta *(proposta)*.
- **Criar:** "+ Adicionar um item", no fim de cada lista, abre um campo de
  título. Salvar cria o item na categoria da lista, com peso 5, e o resto se
  ajusta nos detalhes *(proposta)*.
- **No fim de cada lista**, recolhidas, "Concluídos (N)" e
  "Descartados (N)" *(proposta)*.
- **Categoria arquivada:** a lista sai do quadro com os itens e volta ao
  desarquivar. Excluir uma categoria continua só sem tarefas, e agora também
  sem itens do backlog, contando os concluídos e os descartados. Mover uma
  subcategoria para outra categoria (design §5.10) leva os itens dela para o
  fim da lista nova *(proposta)*.

## 3. O cartão e os detalhes

- **O cartão** mostra o título, a subcategoria como etiqueta ("Concursos"),
  o peso ("5 pts"), há quanto tempo o item espera ("há 12 dias", desde a
  entrada) e a marca da agenda (§4).
- **A subcategoria é opcional:** o item fica em Carreira ou em
  Carreira › Concursos. Arrastar o cartão para outra lista o põe na categoria
  dela, sem subcategoria.
- **O clique abre os detalhes do item**, num diálogo, e no compacto numa
  folha pela base (design §5.5) *(proposta)*. Eles trazem:
  - o título, a descrição, o peso e a categoria, editáveis;
  - "Entrou em 12/10/2026 (há 17 dias)";
  - o **histórico**, com cada agendamento: para que dia e como ficou
    ("seg, 26/10 · Não fiz", "qui, 31/10 · agendado");
  - as ações Agendar (§4), Concluir, Descartar e Excluir (§5).

## 4. Agendar e a marca da agenda

- **"Agendar"**, nos detalhes, pede a data e, se você quiser, o início e o
  término (o mesmo par do popover rápido, design §5.5). Dá para trocar o
  peso e a subcategoria. Salvar cria uma **tarefa avulsa na agenda, ligada
  ao item**, com o título, a descrição, o peso e a categoria dele. O item
  continua no quadro.
- **A tarefa ligada é uma tarefa como as outras:** aparece na grade, conta na
  produtividade e se conclui, se marca "Não fiz", se move, se edita e se
  exclui como sempre. Editá-la não muda o item, e editar o item não muda a
  tarefa já agendada. Ela não se repete: a página de edição não oferece a
  repetição nela *(proposta)*. Os detalhes dela (design §5.6) ganham a linha
  "Do backlog · entrou em 12/10/2026" *(proposta)*.
- **Um agendamento por vez:** enquanto houver uma tarefa ligada pendente,
  inclusive atrasada, o item não se agenda de novo.
- **A marca no cartão:**
  - **agendado:** a data da tarefa ligada ("qui, 31/10", ou "qui, 31/10 ·
    14:00" com hora);
  - **atrasado:** "Atrasado desde seg, 26/10", em destaque *(proposta)*;
  - **sem agenda:** nada, ou a última tentativa ("Não fiz em seg, 26/10"),
    se houve uma *(proposta)*.
- **"Não fiz" na tarefa ligada** devolve o item a sem agenda, e a tentativa
  fica no histórico. Excluir a tarefa ligada também o devolve, mas a
  tentativa sai do histórico, porque excluir apaga (design §2).
- **A atrasada não sai nem volta sozinha.** Nos detalhes do item, "Não fiz e
  agendar de novo" marca "Não fiz" na tarefa atrasada, que fica no dia dela,
  e abre o Agendar *(proposta)*. Mover a atrasada na agenda continua possível,
  como hoje (decisão 4 da v2.1).

## 5. Sair do backlog

- **Concluir a tarefa ligada conclui o item:** ele sai da lista e vai para
  "Concluídos". Desmarcar a conclusão, ou desfazer, o devolve à lista, no
  lugar em que estava *(proposta)*.
- **"Concluir", nos detalhes do item**, é para o que você fez sem agendar.
  Ele cria a tarefa ligada já concluída hoje, sem hora, e ela conta no
  planejado e no concluído de hoje ("hoje" vem do navegador, restrição 3 do
  `CLAUDE.md`). Tem o aviso de desfazer (design §5.9). Se o item já tem uma
  tarefa ligada pendente, "Concluir" conclui essa tarefa, no dia dela
  *(proposta)*.
- **"Descartar"** é desistir: o item sai da lista e vai para "Descartados",
  com o instante. "Restaurar" o devolve ao fim da lista. Não tem desfazer:
  restaurar é o caminho de volta, como desarquivar em Categorias. As tarefas
  que ele teve na agenda ficam. Com uma tarefa ligada pendente, o item não se
  descarta, e os detalhes dizem por quê *(proposta)*.
- **"Excluir"** é para o item criado por engano. Apaga o item e o histórico
  dele, com o aviso de desfazer. As tarefas que ele teve na agenda ficam, sem
  a ligação.

## 6. No celular

No compacto (abaixo de `LARGURA_LAYOUT_LARGO_PX`, design §5):

- As listas ficam **lado a lado**, cada uma com quase a largura da tela, e o
  quadro rola para o lado. Só ele rola: a página continua sem rolagem
  horizontal (design §5). A rolagem para no começo de cada lista *(proposta)*.
- **O toque longo** (`TOQUE_LONGO_MS`) arrasta um cartão, como na grade
  (design §5.8). Andar e soltar reordena a lista. Perto da borda esquerda ou
  direita, o quadro rola sozinho até a lista vizinha, e soltar lá troca a
  categoria. Perto da borda de cima ou de baixo, a lista rola sozinha. Nenhum
  gesto além do toque longo (decisão 9 da v3).
- O toque simples abre os detalhes. Os detalhes, o Agendar e as confirmações
  abrem como folha pela base, como as janelas da tarefa (design §5.5).

## 7. Fica como está

- **A produtividade e a Análise.** O item nunca conta, e a tarefa ligada
  conta como qualquer tarefa.
- **Mover e excluir a atrasada,** sem aviso (decisão 4 da v2.1).
- **A grade da Agenda.** Nenhum gesto novo nela (decisão 18 da v2): do quadro
  para a agenda, só pelo Agendar.

## 8. Fora da v3.1

- Arrastar do backlog para a grade, e um painel do backlog na gaveta da
  Agenda.
- Mandar uma tarefa da agenda para o backlog.
- Sessões: um item com várias tarefas ligadas pendentes ao mesmo tempo.
- Informar à mão a data de entrada.
- O backlog na Análise: o que está na fila por categoria, o tempo de espera
  e o tempo até concluir. O histórico guardado já permite fazer isso depois.
- Pesquisa no quadro, itens que se repetem e listas de verificação no cartão.
- As outras mudanças sem plano.

## 9. Fases

Sete fases, da 46 à 52. A migração é a `011` (fase 46): só acrescenta (a tabela
`item_backlog` e a coluna `tarefa.item_backlog_id`), sem guarda, e roda direto
no banco de desenvolvimento de uso real.

| # | Fase | Depende de | O que entrega |
|---|---|---|---|
| 46 | [API do Backlog: modelo, migração e CRUD](fases/46-api-backlog.md) | — | A migração `011`, a entidade `ItemBacklog`, o repositório, o CRUD, a reordenação, o descarte e a exclusão com desfazer; proteção na exclusão de categoria |
| 47 | [API do Agendamento e Ligação Tarefa-Item](fases/47-api-agendamento.md) | 46 | Agendar cria tarefa avulsa ligada (máximo uma pendente); concluir ligada conclui item; "Concluir" direto; "Não fiz e agendar de novo"; histórico no item |
| 48 | [A casca e o quadro do Backlog no desktop](fases/48-casca-e-quadro.md) | 46 | A rota `/backlog`, link na gaveta, cabeçalho simples, as listas por categoria ativa no quadro, criação rápida de item e seções recolhidas |
| 49 | [Detalhes do item, agendamento e ciclo de vida na tela](fases/49-detalhes-e-agendamento.md) | 47, 48 | Diálogo de detalhes, agendamento pela tela, "Não fiz e agendar de novo", descarte, restauração, exclusão com aviso de desfazer, marcação de tarefa ligada na Agenda |
| 50 | [Arrastar cartões no desktop](fases/50-arrastar-desktop.md) | 48 | Arrastar com mouse para reordenar dentro da lista e mover entre categorias (troca a categoria e limpa subcategoria) |
| 51 | [O Backlog no celular: compacto e toque longo](fases/51-celular-toque.md) | 49, 50 | Quadro no layout compacto (< 1024 px), rolagem horizontal por lista, detalhes em folha pela base, arraste por toque longo e rolagem automática nas bordas |
| 52 | [Jornada de ponta a ponta e entrega](fases/52-entrega.md) | 51 | Jornada completa E2E, atualização do `design.md`, do `README.md`, do `CLAUDE.md` e tag `v3.1` |

O grafo permite paralelismo: com a 46 concluída, a 47 (API) e a 48 (App)
rodam lado a lado em vagas diferentes. Com a 48 na `main`, a 50 (arraste desktop)
pode rodar ao lado da 49. O caminho mais longo é 46 → 48 → 49 → 51 → 52.

## 10. Registro de decisões (29/10/2026)

As 12 primeiras foram perguntadas ou pedidas pelo usuário. As outras são as
*propostas* do texto, tomadas sem pergunta.

| # | Decisão |
|---|---|
| 1 | O backlog é uma tela própria: um quadro como o do Trello, com uma lista por categoria. |
| 2 | Guardar quando o item entrou é essencial. Guarda-se o histórico completo: a entrada, cada agendamento e a saída. |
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
| 13 | *(proposta)* O link "Backlog" fica na gaveta entre Agenda e Análise, e o cabeçalho tem só o título. |
| 14 | *(proposta)* O topo da lista mostra a contagem e a soma dos pesos, calculadas pela API. |
| 15 | *(proposta)* Reordenar, trocar de lista, editar e descartar não têm desfazer. Excluir e concluir têm. |
| 16 | *(proposta)* O item se cria pelo título, no fim da lista, com peso 5. |
| 17 | *(proposta)* "Concluídos" e "Descartados" ficam recolhidos no fim de cada lista. |
| 18 | *(proposta)* A tarefa ligada não se repete, e item e tarefa se editam independentes depois do Agendar. |
| 19 | *(proposta)* Nos detalhes do item atrasado, "Não fiz e agendar de novo". |
| 20 | *(proposta)* Com tarefa ligada pendente, "Concluir" conclui essa tarefa, e "Descartar" é recusado. |
| 21 | *(proposta)* A categoria arquivada leva a lista junto, e excluir uma categoria exige que ela não tenha itens. |
