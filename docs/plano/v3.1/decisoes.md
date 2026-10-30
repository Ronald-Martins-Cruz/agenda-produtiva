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

## Fase 48 — A casca e o quadro do Backlog no desktop

**A marca da agenda no cartão foi para a 49** (subcoordenador). O contrato
pedia no cartão a data da tarefa ligada, "Atrasado desde…" e "Não fiz em…".
O `GET /backlog` da 46 não traz nada da tarefa ligada, e a 47, que faz a
ligação, rodava em paralelo. O cartão da 48 tem título, etiqueta da
subcategoria, peso e tempo de espera, sem campo nem lugar reservado para a
marca. O contrato da 49 foi emendado (item 7 da regra e cenário 9). Se a 47
só expôs a situação de agendamento no `GET /backlog/itens/:id`, o resumo por
item precisa entrar no `GET /backlog`, e quem decide onde é o coordenador.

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
