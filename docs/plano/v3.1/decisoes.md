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

