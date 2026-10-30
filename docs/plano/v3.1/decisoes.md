# Decisões tomadas durante a construção — v3.1

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As das versões anteriores
estão em [../v1/decisoes.md](../v1/decisoes.md),
[../v1.1/decisoes.md](../v1.1/decisoes.md),
[../v2/decisoes.md](../v2/decisoes.md),
[../v2.1/decisoes.md](../v2.1/decisoes.md) e
[../v3/decisoes.md](../v3/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 46 — decisões técnicas da montagem do plano

As decisões de produto estão no [escopo.md](escopo.md) §10, tomadas na
montagem sem pergunta. Estas são as técnicas, tomadas ao detalhar as fases.

**Sete fases, com paralelismo limpo após a 46.** A fase 46 cria o modelo base,
a migração `011`, a entidade, repositório e CRUD de itens do backlog na API.
Com a 46 na `main`, a 47 (API de agendamento e ciclo de vida) e a 48 (App:
casca, rota e quadro no desktop) rodam em paralelo em vagas distintas sem
nenhuma colisão de código. Quando a 48 chega à `main`, a 50 (arraste desktop)
pode rodar ao lado da 49 (detalhes, agendamento e ciclo de vida na tela). A 51
unifica o compacto e o toque longo no celular. A 52 faz a entrega de ponta a
ponta.

**A migração `011` só acrescenta e não precisa de guarda.** Cria a tabela
`item_backlog` e acrescenta a coluna opcional `item_backlog_id` na tabela
`tarefa`. Como as tarefas existentes permanecem com `item_backlog_id` nulo, a
migração roda com segurança no banco de desenvolvimento com dados reais.

**A ligação da tarefa ao backlog tem integridade no schema.**
- `tarefa.item_backlog_id` referencia `item_backlog(id) on delete set null`.
- `constraint tarefa_do_backlog_sem_repeticao check (item_backlog_id is null or regra is null)`
  garante que apenas tarefas avulsas podem se originar de itens do backlog.
- Um índice único parcial:
  `create unique index tarefa_item_backlog_pendente on tarefa (item_backlog_id) where item_backlog_id is not null and concluida_em is null and nao_feita_em is null;`
  garante no banco a regra de negócio de que só pode haver um agendamento
  pendente por item de backlog por vez.

**O histórico de agendamentos é derivado das tarefas.** Em vez de uma tabela
redundante para histórico de agendamentos, o histórico de um item é consultado
diretamente na tabela `tarefa` filtrando por `item_backlog_id = $1` ordenado por
data decrescente. As colunas `data`, `hora`, `concluida_em` e `nao_feita_em` da
tarefa dão o estado exato de cada agendamento ("agendado", "atrasado", "concluído"
ou "Não fiz"). Quando uma tarefa ligada é excluída, ela é removida da tabela
`tarefa`, fazendo com que a tentativa saia automaticamente do histórico (design §2:
excluir apaga).

**Desfazer (`alteracao`) cobre o ciclo do item do backlog.**
- O diário `alteracao` (tabela com coluna `antes jsonb`) aceita
  `itensBacklog` na imagem anterior crua (`to_jsonb`).
- Ao excluir um item do backlog, sua linha crua é guardada no diário; o
  desfazer restaura o item com o mesmo id, data de entrada e posição.
- Ao clicar em "Concluir" direto no cartão, cria-se a tarefa concluída para hoje
  e o item passa a 'concluido'; a alteração grava a tarefa em `criadas` e o
  item anterior em `itensBacklog`. Desfazer apaga a tarefa criada e devolve o item
  ao quadro.
- Conclusão e exclusão de tarefas ligadas usam o mecanismo usual de `alteracao`;
  o recálculo/hook do item restabelece a situação no quadro.

**Proteção e comportamento das categorias com o backlog.**
- `GestorCategoria.excluir` passa a verificar se a categoria possui tarefas OU
  itens de backlog vinculados (contando ativos, concluídos e descartados). Havendo
  qualquer item, a exclusão é recusada com 409 (conflito).
- Mover uma subcategoria para outra categoria mantém os itens nela e move a
  exibição para o fim da nova lista pai se aplicável.
- Arrastar um cartão entre colunas de categorias no quadro atribui a nova
  categoria principal e limpa a subcategoria (o item passa a pertencer à
  categoria da coluna, sem subcategoria).

**Rota, gaveta e cabeçalho na casca.**
- Rota `/backlog` declarada como filha de `RotaCasca`, sob a proteção da sessão.
- Na gaveta (`_destinosDaGaveta.ts`), o item "Backlog" fica posicionado entre
  "Agenda" e "Análise", usando ícone condizente de lista/quadro.
- Cabeçalho: exibe apenas o título "Backlog", sem navegação de datas e sem
  indicador de produtividade, acompanhando o padrão já usado na tela
  Categorias.

**Arraste no desktop vs. toque longo no celular.**
- No desktop (mouse): o cartão é arrastado com clique e arrasto convencional.
  Soltar dentro da mesma lista reordena; soltar em outra coluna troca a
  categoria. Não há desfazer para o arraste (arrasta-se de volta).
- No celular (toque, compacto < 1024 px): utiliza o mesmo limiar e temporizador
  de toque longo (`TOQUE_LONGO_MS` = 500 ms) consolidado na v3. Arrastar próximo
  às bordas laterais aciona a rolagem automática horizontal do quadro entre as
  listas; próximo ao topo/base, a rolagem da lista vertical. Toque rápido abre
  os detalhes do item em folha pela base (`Sheet`).

**A versão do `openapi.yaml` sobe para `0.13.0` na fase 46.**


---

## Fase 46 — API do Backlog

**As listas são por categoria raiz.** O contrato dizia "para cada categoria
ativa (na ordem da árvore)". O `GET /backlog` dá uma coluna por categoria raiz
ativa, na ordem da árvore, e o item de uma subcategoria vai na coluna da raiz,
com a etiqueta (`subcategoria: { id, nome }`), como pede o escopo §3. O item
de uma subcategoria arquivada sob uma raiz ativa continua na lista, com a
etiqueta, como a tarefa cuja categoria foi arquivada depois. Só a raiz
arquivada tira a lista do quadro, com todos os itens.

**Descartar só sai do quadro, e restaurar só vale para o descartado.** Nos
outros casos, 409. Sem essa conferência, descartar ou restaurar um item
concluído caía na restrição `item_backlog_concluido_coerente` e virava 500.
O concluído volta ao quadro pelo desmarcar e pelo desfazer da fase 47, e não
pelo restaurar. Nenhuma das duas mexe na `ordem` além do que o contrato pede:
restaurar põe o item no fim da lista da raiz.

**No reordenar, o `categoriaId` é a lista de destino.** Se ele for a
categoria atual do item ou a raiz dela, o item mantém a categoria atual, com a
subcategoria. Senão, o item passa ao `categoriaId` enviado. Assim o quadro
(fase 50) manda `{ id, categoriaId: coluna.id, ordem }` para todos os
cartões, e só quem trocou de lista perde a subcategoria. O item fora do
quadro (concluído ou descartado) é recusado com 409.

**O `PATCH` que troca a raiz põe o item no fim da lista nova.** Trocar só a
subcategoria, na mesma raiz, mantém a `ordem`. Antes, o item chegava à lista
nova com a `ordem` da antiga e caía no meio dela.

**A categoria arquivada vale quando já é a do item,** no `PATCH` e no
reordenar, como na tarefa (`GestorTarefa.exigirCategoria`). Escolher uma
arquivada que não é a atual continua 409.

**Mover uma subcategoria para outra categoria leva os itens dela ao fim da
lista nova.** A regra estava no escopo §2 como *proposta* e em nenhum
contrato. A 46 fez, porque já possuía `GestorCategoria` e
`RepositorioCategoriaEmBDR`. Os itens do quadro vão para o fim da lista da
raiz nova, na ordem relativa que tinham, na mesma transação do mover
(`levarItensDoBacklogAoFim`). Concluídos e descartados ficam com a `ordem`
que tinham.

**O desfazer devolve o item por cima da linha e religa as tarefas.** O
contrato pedia só restaurar a linha com o mesmo id, entrada e ordem. Apagar e
reinserir disparava `tarefa_item_backlog_fk on delete set null`, e as
tarefas perdiam a ligação. A restauração de `itensBacklog` é um upsert
(`on conflict (id) do update`) e roda antes das tarefas. Toda captura com
`itensBacklog` guarda também as `ligacoesBacklog`
(`{ tarefaId, itemBacklogId }`), e o desfazer religa, depois das tarefas, as
que ainda existem, são do usuário, são avulsas e não se ligaram a outro item.
Com isso, desfazer a exclusão traz o histórico de volta (escopo §5). Quando a
categoria do item saiu depois, o desfazer responde 409 com mensagem própria
do item.

**Os aliases `concluidos` e `descartados` saíram.** O `GET /backlog` aceita
só `incluirConcluidos` e `incluirDescartados` (`true`, `false`, `1`, `0`;
outro valor é 422). Sem o parâmetro, a chave não vem na resposta.

**O desfazer é a rota de sempre, `POST /alteracoes/:id/desfazer`.** O
contrato escreveu `/alteracoes/desfazer`. O da 47 foi emendado.

---

## Fase 47 — API do Agendamento e Ligação Tarefa-Item

As escolhas que o contrato deixava abertas foram fechadas pelo
subcoordenador antes da construção. O handoff da 47 tem as formas e as
recusas.

**As rotas novas que mexem em tarefas respondem com o `alteracaoId`.**
O design §8.4 diz que toda rota que altera tarefas responde com ele, e o
contrato só o punha no "Concluir". O agendar e o reagendar respondem 201
`{ tarefa, alteracaoId }`, como o `POST /tarefas`, e o "Concluir" responde
`{ alteracaoId }`. Cada uma grava uma alteração só: desfazer o reagendar
apaga a nova e devolve a atrasada à pendente. Com isso, agendar fecha o
aviso de desfazer aberto, como criar uma tarefa.

**Do item que ainda existe, o desfazer só devolve a situação.** O contrato
pedia escolher. O `do update set` do upsert de `item_backlog` passou a pôr só
`situacao`, `concluido_em`, `descartado_em` e `atualizado_em`. O `insert`,
que é o caminho do item excluído, continua com todas as colunas. O `PATCH`
do item não grava no diário, e sem isso uma edição feita entre o "Concluir"
e o desfazer voltaria ao valor antigo. Coluna nova em `item_backlog` entra no
`insert`; no `do update set`, só se for de situação. O design §8.3 diz isso.

**Toda alteração numa tarefa ligada guarda também o item.** Concluir,
desmarcar, marcar ou desmarcar o "Não fiz", mover, editar e excluir põem o
item na imagem, além do "Concluir" direto e do reagendar. O desfazer devolve
o par: a tarefa e a situação do item.

**A situação do item segue as tarefas ligadas por uma regra só**
(`sincronizarSituacao`), na transação de cada operação numa tarefa ligada:
o item descartado não muda. Os outros ficam `concluido` se têm alguma ligada
concluída, e o que vem do quadro recebe o instante da operação. Sem nenhuma
ligada concluída, voltam ao `quadro`. Por isso, excluir a tarefa concluída
que concluía o item o devolve ao quadro, o que o contrato não dizia, e o
"Não fiz" na pendente não muda nada. Restaurar um descartado aplica a mesma
regra, e o item que tem uma ligada concluída vai direto para Concluídos.

**`hoje` é parâmetro de consulta.** O contrato dizia "no header ou na query".
É o `hoje` de sempre (o da produtividade), obrigatório nos detalhes, no
"Concluir" e no reagendar. A tarefa atrasada é a pendente com `data < hoje`.

**A marca do cartão vem em todo `ItemBacklog`.** O contrato só a punha nos
detalhes, mas o cartão do quadro (fases 48 e 49) precisa dela. Todo item
traz `tarefaAgendada` (a ligada pendente, ou `null`) e `ultimaNaoFeita` (a
data da tentativa "Não fiz" mais recente, ou `null`). O `GET /backlog`
aceita `hoje` **opcional**, porque a 48 rodava ao mesmo tempo sem ele: com
`hoje`, cada item traz também `situacaoAgendamento`; sem ele, a chave não
vem, como as listas de concluídos e descartados. O contrato da 49 foi
emendado.

**Agendar segue as regras da tarefa.** Só o item do quadro se agenda. A
categoria do corpo, ou a do item, segue a regra da tarefa, e a arquivada é
recusada com 409, mesmo quando vem de um item numa subcategoria arquivada. A
categoria inexistente é 404, como no resto do backlog, e não 422, como no
`POST /tarefas`. O horário segue as validações do `POST /tarefas`,
reaproveitadas.

**O 409 do índice `tarefa_item_backlog_pendente`.** Desmarcar a conclusão ou
o "Não fiz" de uma ligada quando o item já tem outra pendente cai no índice.
O mesmo vale para a corrida do agendar. Os dois respondem 409 com a mensagem
do contrato, e não 500. O 409 vem do repositório, que só lança
`RepositorioException`, e por isso o `codigo` é `RepositorioException`. No
desfazer, a violação do índice (23505) e a da chave do item (23503) também
viram 409.

---

## Fase 48 — A casca e o quadro do Backlog no desktop

**A marca da agenda no cartão foi para a 49** (subcoordenador). O contrato
pedia no cartão a data da tarefa ligada, "Atrasado desde…" e "Não fiz em…".
O `GET /backlog` da 46 não traz nada da tarefa ligada, e a 47, que faz a
ligação, rodava em paralelo. O cartão da 48 tem título, etiqueta da
subcategoria, peso e tempo de espera, sem campo nem lugar reservado para a
marca. O contrato da 49 foi emendado (item 7 da regra e cenário 9). A 47 pôs o
resumo em cada item do `GET /backlog` (a seção dela, acima).

**As listas são das categorias raiz**, como o `GET /backlog` da 46 as dá.
"+ Adicionar um item" cria com o `categoriaId` da raiz, e a subcategoria só
se escolhe nos detalhes (49).

**O tempo de espera conta dias civis locais.** O dia local de `criadoEm`
contra o "hoje" do navegador: 0 dias é "hoje", 1 a 29 é "há N dias", 30 a
364 é "há N meses" (dias/30, para baixo) e 365 ou mais é "há N anos". As
constantes `DIAS_POR_MES_DA_ESPERA` (30) e `DIAS_POR_ANO_DA_ESPERA` (365)
estão no design §9. A entrada depois de hoje (o relógio da API adiantado em
relação ao do navegador; nos specs, sempre) aparece como "hoje". O cartão
concluído ou descartado não mostra a espera.

**O quadro pede sempre os concluídos e os descartados**
(`incluirConcluidos=true&incluirDescartados=true`), para as seções abrirem
sem uma segunda carga. A carga cresce com o uso; se a tela ficar lenta, as
seções passam a buscar ao abrir. "Concluídos (0)" e "Descartados (0)"
aparecem desabilitados, e a seção que fica vazia se recolhe.

**O provedor do backlog mora na rota, e `recarregar()` é o ponto único.**
Abrir a tela busca de novo. Depois de criar, o quadro recarrega da API em
vez de acrescentar o item à mão, porque os números do topo são da API
(decisão 14 do escopo). Se uma carga falha, o aviso "Não foi possível
carregar o backlog." aparece por cima das listas, que ficam com o último
estado carregado (revisão: antes, a falha depois de criar passava calada, e
a pessoa criaria o item de novo).

**O campo de criação fica aberto e vazio depois de criar**, como no Trello.
Fecha com Esc ou com o clique fora (um `pointerdown` fora do formulário, e
não o `blur`), sem botão X. O app manda `peso: 5`, como o contrato pediu; a
API também usa 5 quando o peso falta.

**O cartão fora do quadro esmaece pela cor do texto, e não por opacidade**,
para o texto continuar legível sobre o fundo da lista.

**A massa do quadro é de um usuário próprio, o 6** (`api/sql/teste/070-backlog.sql`),
porque o `GestorBacklog.spec` da 46 conta com o backlog do usuário 1 vazio e
o `categorias.spec` exclui categorias do usuário 1. A primeira categoria
criada pela API passa a ser a 77, e o `MigracaoPreferencia.spec` conta 6
usuários. Quem acrescentar itens à massa usa outro usuário ou o 6.

**O tipo `Tela` mora em `features/casca/model/tela.ts`**, e não em
`_destinosDaGaveta.ts`, como o contrato dizia.

**O `design.md` foi atualizado:** a §1 e a abertura de §5 (quatro telas), a
§5.2 (o link na gaveta e o cabeçalho só com o título), a §5.13 nova
"Backlog", no fim de §5, sem renumerar nada, e a §9 (as constantes da
espera). O contrato da 52 foi emendado: a §5.13 já existe, e ela recebe os
lugares que ainda dizem "três telas".

---

## Fase 49 — Detalhes do item, agendamento e ciclo de vida na tela

**Os detalhes são um diálogo só, com etapas.** "Agendar", "Não fiz e
agendar de novo" e "Excluir item?" trocam o conteúdo do mesmo `Dialog`, e o
nome da janela muda junto. Esc e o clique fora fecham tudo; "Cancelar" volta
aos detalhes. Para a 51, a folha do compacto é trocar o `Dialog` por `Sheet`
no `_DialogoAberto`.

**"Salvar" fecha a janela, e com mudança não salva as ações ficam
desabilitadas** ("Salve as mudanças antes das ações."). Um Agendar com a
edição pendente levaria o título antigo para a tarefa.

**As ações seguem a situação do item.** O do quadro tem Agendar, Concluir,
Descartar e Excluir. Com a ligada pendente, Agendar fica desabilitado, e
com a ligada atrasada aparece também "Não fiz e agendar de novo". O
concluído só tem Excluir: volta ao quadro pelo desmarcar ou pelo desfazer
da tarefa, como a 46 diz. O descartado tem Restaurar e Excluir. Os campos
se editam em qualquer situação, porque o `PATCH` aceita.

**O Agendar não troca o peso nem a subcategoria** (subcoordenador, depois
da revisão). O escopo §4 previa isso no formulário, e a API da 47 aceita
`peso` e `categoriaId` no agendar, mas o contrato da 49 (item 2) só pedia a
data e o horário. A tarefa leva o peso e a categoria do item, que se trocam
antes, nos detalhes; na Agenda, depois, a tarefa se edita como qualquer
outra. Fica como pendência, se o uso pedir.

**Agendar e reagendar registram a alteração como `"criar"`.** Não têm
desfazer na tela e fecham o aviso aberto, como criar uma tarefa (decisão da
47). Concluir e Excluir ganharam as ações `"concluirItem"` e
`"excluirItem"`, com "Item concluído · Desfazer" e "Item excluído ·
Desfazer". O aviso de desfazer passou a funcionar fora da Agenda
(`AvisoDoCantoDaTela({ recarregar })`), e no Backlog o "Desfazer" recarrega
o quadro.

**O formulário do Agendar abre em hoje, com "Dia inteiro" marcado**, porque
o item não tem hora. Desmarcar põe a próxima hora cheia e 1 h, como a
criação. "Ver na agenda" abre a visão inicial das Preferências no dia da
tarefa.

**A tarefa e a ocorrência só ganharam `origemBacklog`** (`{ id, criadoEm }`),
sem o `itemBacklogId` que o contrato citava: o `origemBacklog.id` é o mesmo
número, e nada no app usa o outro.

**A marca do cartão vem da API.** O app manda o `hoje` do navegador em todo
`GET /backlog` e mostra a `situacaoAgendamento`: o agendado na cor primária,
o atrasado em vermelho e mais forte, o "Não fiz em" esmaecido. O cartão fora
do quadro não tem marca, como não tem espera.

**O clique no cartão chega por contexto** (`ProvedorAbrirItem`, na rota), e
não por uma prop que desce pelo quadro, para não mexer no `QuadroBacklog` e
nas listas que a 50 mudava ao mesmo tempo. O clique fica no `li`, e não num
`button` em volta do cartão, que tiraria o papel de `heading` do título.

**Caminhos do contrato que não existiam:** o handoff da v1
`09-detalhes-tarefa.md` (é o `12-criar-detalhes.md`), a feature
`aviso-desfazer` (é `desfazer-tarefa`) e o page object `DetalhesTarefa.ts` (é
`PopoverDetalhes.ts`). O exemplo "qui, 31/10" cai num sábado em 2026; os
cenários usam outras datas.

**O `design.md` foi atualizado:** a §5.13 (o clique no cartão, a marca, os
detalhes e as ações), e uma ou duas frases na §5.6 (o "Do backlog · entrou
em…"), na §5.7 (a tarefa do backlog não se repete) e na §5.9.

---

## Fase 50 — Arrastar cartões no desktop

**Ao soltar, o quadro muda na hora e a API confirma** (subcoordenador). O
cartão vai para o lugar novo e os números do topo das duas listas mudam
pelo peso dele, a partir dos da API (decisão 14 do escopo). Depois do
`POST /backlog/reordenar` que deu certo, o `recarregar()` traz os números da
API. Se o `POST` falha, o quadro volta às listas da API e mostra "Não foi
possível mover o item." acima das listas, até o próximo arraste que vai à
API. Soltar no mesmo lugar, fora de uma lista ou do quadro, Esc e
`pointercancel` não chamam a rede. Enquanto um reordenar espera, outro
arraste não começa. O pedido leva `{ id, categoriaId: coluna.id, ordem }` de
todos os cartões das listas que mudaram, como a 46 previu.

**O gesto é só do mouse, sem olhar a largura** (subcoordenador). O
`pointerType === "mouse"` e o botão principal separam o computador do
celular; o toque continua sem arraste até a 51.

**O clique sem arraste chega ao cartão, e o do fim de um arraste não**
(subcoordenador). O `click` que o navegador manda ao soltar é engolido na
captura da janela, e o próximo `pointerdown` desarma a supressão. A 49 liga
os detalhes no `onClick` do cartão, e não no `pointerdown` nem no
`pointerup` (handoff da 50, "Para a 49"). O cenário 4 do contrato (o clique
abre os detalhes) virou dois, que contam os `click` que chegam ao cartão,
porque o diálogo ainda não existe.

**A lista de destino é a da faixa horizontal sob o ponteiro**, também
abaixo dos cartões, como no Trello. O vão entre listas e o que fica fora do
quadro não são destino: soltar ali cancela. O ponto de inserção é uma linha
no vão entre os cartões, que não ocupa lugar, e a lacuna conta o próprio
cartão arrastado, esmaecido no lugar.

**As listas da soltura são as do momento da soltura** (revisão). Antes,
eram as de quando o mouse desceu: uma carga que chegasse no meio do arraste
(criar um item e logo arrastar outro) fazia o rearranjo sair das listas
velhas.

**O cenário 2 leva o cartão a Lazer, e não a Saúde.** A 1440 px, com a
gaveta aberta, Saúde fica quase toda fora da vista, e a roda vertical comum
não rola o quadro (só Shift+roda). O contrato da 51 foi emendado: a rolagem
horizontal das bordas que ela faz para o toque vale também para o arraste do
mouse, nas bordas do quadro (regra 4 e cenário 6).

**A cópia otimista espalha o item e a coluna** (`{ ...item }`), em vez de
`new ItemBacklog(...)`, para os campos que a 47 acrescentou irem juntos.
`ItemBacklog` e `ColunaBacklog` só têm campos públicos do construtor; se
ganharem um método, um getter ou um campo privado, o TypeScript reprova o
espalhamento, e aí vale uma fábrica na entidade.

**O `design.md` foi atualizado:** a §5.13 ganhou o item "Arrastar um
cartão", e a frase do que ainda falta passou a citar só o toque (fase 51).

---

## Fase 51 — O Backlog no celular: compacto e toque longo

**O dedo arrasta pelo mesmo motor do mouse** (construtor). O
`_useArrasteToqueCartao.ts` do contrato não existe: o toque é o começo do
`acompanharPressao` (`_pressaoDoCartao.ts`), como o `mover-tarefa` da 44. Um
hook à parte repetiria a pega, o fantasma, o fim e o `engolirClique`. O
`_CartaoItem` não mudou e segue no limite de complexidade.

**Um dedo de cada vez, como na grade** (revisão; subcoordenador mandou
consertar). Sem o filtro do `pointerId`, o `pointerup` de um segundo dedo
soltava o cartão do primeiro no ponto do segundo, e um segundo toque longo
abria outra pressão, cujo fim desmontava o arraste vivo. Ficou a cópia da 44
(`soDoPonteiro` e `dedoPressionando`).

**Uma borda só rola quando o ponteiro anda na direção dela**
(subcoordenador, a partir da revisão). Num Pixel 7, a faixa da esquerda
(`BORDA_ROLAGEM_ARRASTE_PX`, 48 px) cobre os 24 px iniciais de todo cartão:
segurar o começo do título para descer o cartão fazia o quadro correr para
a lista anterior. Em cada eixo, perto de uma borda, o quadro (ou a lista) só
rola se o ponteiro estiver pelo menos `LIMIAR_ARRASTE_PX` mais perto dela do
que no `pointerdown`, sem estado guardado, para o mouse e para o dedo. O
arraste que começa fora da faixa não muda.

**A rolagem das bordas mede o `section` do quadro, para os dois ponteiros, e
a lista rola na vertical também com o mouse** (construtor; subcoordenador
aceitou). A emenda da 50 pedia para o mouse só a horizontal; a vertical é a
mesma rolagem das bordas, a grade (§5.8) já a tem com o mouse, e o código é
o mesmo do dedo, que tem cenário. A faixa é a constante de 48 px, e não os
"~40 px" do contrato (restrição 6). O `scroll-snap` fica desligado enquanto o
cartão anda, senão desfaria cada passo da rolagem, e volta ao soltar.

**O compacto do quadro é só CSS** (`max-largo:`): a lista com a janela
menos 48 px (no mínimo 300), o `snap` só no compacto e a lista em foco a
16 px da borda (`scroll-pl-4`, o recuo do quadro). No largo, o quadro rola
livre, como na 48.

**A folha pela base sem "fechar deslizando"** (construtor; o revisor e o
subcoordenador aceitaram). O cenário 3 pedia o gesto, mas o escopo, a
decisão 9 da v3 e o "Não faça" do próprio contrato proíbem gesto além do
toque longo. A folha (`_JanelaDoItem`: `Dialog` no largo, `Sheet` no
compacto, pelo `useLayoutCompacto`) fecha pelo toque fora, por Esc e por
"Fechar". Os nomes das etapas da 49 ficaram, e o aviso de desfazer fica por
cima da folha sem tapar as ações, como no `PopoverOuFolha` da 42.

**O `snap` do cenário 2 é provado pela roda.** No Chromium emulado, a
rolagem de dedo do CDP não para no começo da lista; a roda e o `scrollBy`,
sim, com o mesmo CSS. Outro cenário prova que o dedo rola o quadro sem
arrastar.

**`semRolagemHorizontalNoPainel(page, exceto?)`** (`suporte/painel.ts`,
fora do "Você possui"). O quadro rola para o lado de propósito e reprovaria
a conferência; o `exceto` o deixa de fora, e sem ele a conferência é a de
antes.

**O `design.md` foi atualizado:** a abertura da §5 (o toque longo também
arrasta o cartão), a §5.13 (o arraste com o dedo, um dedo de cada vez, a
rolagem das bordas e a regra da direção, o quadro e a folha do compacto) e
as linhas de `TOQUE_LONGO_MS`, `BORDA_ROLAGEM_ARRASTE_PX` e
`ROLAGEM_ARRASTE_PX_POR_S` na §9. A frase do que ainda faltava (o toque, fase
51) saiu.

## Fase 52 — Jornada de ponta a ponta e entrega

**Os itens que se agendam na jornada são da massa** (construtor; o revisor
aceitou). A API carimba a entrada do item criado no spec com o instante real,
e o "Do backlog · entrou em…" dele mudaria com o dia em que a suíte roda. Os
agendados são os do usuário 6 da `070` ("Visitar o museu", de 06/09/2026, e
"Atualizar o currículo", de 01/08/2024). Os itens que a jornada cria cobrem a
criação, o peso, o arraste e o "Concluir" direto.

**A tarefa atrasada sai do relógio do navegador**, que anda para o dia
seguinte com a tela aberta de novo, e não de dado da API: o "hoje" vem do
navegador.

**O aviso de desfazer segue entre a Agenda e o Backlog** (construtor; o
revisor conferiu no código). O `ProvedorAlteracoes` fica acima do roteador e
as duas rotas montam o aviso: a jornada conclui na Agenda e desfaz no
Backlog, e conclui direto no Backlog e desfaz na Agenda. A §5.9 do design
ganhou uma frase dizendo isso. O tempo do aviso recomeça a cada troca de
tela, e na Análise e em Categorias ele não aparece; já era assim antes desta
fase.

**O trecho do celular roda num `describe` do projeto `chromium`**, com o
`isMobile` e o `hasTouch` do Pixel 7, como os specs do celular da v3 e da 51.
A config não ganhou projeto.

**A §12 do design passou de "Backlog" a "Para depois"** (subcoordenador). Com
a tela Backlog, o título antigo confundia. A numeração ficou, e os links
`#12-backlog` em `docs/mudancas-sem-plano/04`, `06` e `08` viraram
`#12-para-depois`. A §12 ganhou uma linha "No backlog", com o fora da v3.1 e
duas pendências da 49 (a saída do item nos detalhes, o Agendar com peso e
subcategoria). Não entraram "mandar uma tarefa para o backlog" nem "a
entrada à mão": contrariam as decisões 4 e 12 do escopo.

**O `design.md` fecha a v3.1.** A §11 ganhou a tabela da v3.1 (as decisões
do escopo §10, sem as marcas de proposta), e as decisões 8 e 23 da v2, a
marca *(v3.1)*. A §1, a §2, a §5.9, a §5.13, a §8.1 e a §10 foram
completadas. A §5.2, a §5.6, a §8.3, a §8.4 e a §9 já batiam com o código e
não mudaram. O `README.md` e o `CLAUDE.md` passam a descrever as quatro
telas, e o `README.md` ganhou a seção "O Backlog", com os fluxos.

**O `Backlog.ts` não mudou:** a jornada não usa o `segurarACarga()` nem o
`erroDaCarga`, e as duas pendências da 50 continuam.
