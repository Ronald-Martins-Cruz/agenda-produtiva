# backlog (entidade)

O backlog no app (fase 48): o modelo do quadro como a API o devolve (handoff 46), o serviço das rotas, a carga
do quadro com o ponto único de recarregar e o tempo de espera do cartão. A regra (as listas por categoria raiz, a
ordem manual, os números do topo de cada lista) é da API: aqui nada decide, só mostra e pede. O quadro cria o
item com peso 5 (`PESO_PADRAO`), e a API também usa 5 quando o peso falta.

## Interface pública (`@/entities/backlog`)

- `ColunaBacklog` (classe com `deObjeto`): `{ id, nome, cor: CorCategoria | null, totalItens, somaPesos,
  concluidosCount, descartadosCount, itens, concluidos, descartados }`, uma lista do `GET /backlog`, a de uma
  categoria raiz ativa. `itens` são os do quadro (dela e das subcategorias), na ordem manual; `totalItens` e
  `somaPesos` contam só esses. `concluidos` e `descartados` (o mais recente primeiro) ficam vazios quando não
  foram pedidos.
- `ItemBacklog` (classe com `deObjeto`): `{ id, titulo, descricao, peso, categoriaId, subcategoria:
  SubcategoriaDoItem | null, ordem, situacao: SituacaoItemBacklog, descartadoEm, concluidoEm, criadoEm,
  atualizadoEm, tarefaAgendada, ultimaNaoFeita, situacaoAgendamento }` (instantes ISO; `criadoEm` é a
  entrada). `SubcategoriaDoItem`: `{ id, nome }`, a etiqueta. A marca da agenda (fase 49, da API da 47):
  `tarefaAgendada` (`TarefaAgendadaDoItem` `{ id, data, hora, horaFim }`, a ligada pendente, inclusive
  atrasada, ou `null`), `ultimaNaoFeita` (o dia da "Não fiz" mais recente, ou `null`) e `situacaoAgendamento`
  (`"sem_agenda" | "agendado" | "atrasado"`, contra o `hoje` da consulta, ou `null` sem ele).
- `DetalhesItemBacklog` `{ item, historico }` e `AgendamentoDoItem` `{ id, data, hora, horaFim, situacao:
  SituacaoTentativa }` (`"agendada" | "atrasada" | "concluida" | "nao_feita"`): `GET /backlog/itens/:id`.
- `backlogService`:
  - `listar(hoje, signal?)`: `GET /backlog?incluirConcluidos=true&incluirDescartados=true&hoje=` →
    `ColunaBacklog[]` (o `hoje` do navegador dá a `situacaoAgendamento` de cada item);
  - `reordenar(itens: ItemReordenacao[])` (fase 50): `POST /backlog/reordenar` com `{ itens: [{ id,
    categoriaId, ordem }] }`, sem corpo na resposta ("Não foi possível mover o item." no não-ok);
  - `criar({ titulo, categoriaId, peso?, descricao? })`: `POST /backlog/itens` → `ItemBacklog`;
  - fase 49: `detalhar(id, hoje, signal?)` → `DetalhesItemBacklog`; `editar(id, mudancas: MudancasItem)` →
    `ItemBacklog` (`PATCH`); `agendar(id, dados: DadosAgendamento)` e `reagendarAtrasada(id, hoje, dados)` →
    o `alteracaoId`; `concluir(id, hoje)` → o `alteracaoId`; `descartar(id)` e `restaurar(id)` →
    `ItemBacklog`; `excluir(id)` → o `alteracaoId`. `DadosAgendamento` é `{ data, hora, horaFim }` (os dois
    `null` sem hora).
  Toda resposta não-ok vira `Error`, com o texto da ação ("Não foi possível carregar o backlog.", "Não foi
  possível criar o item.", "Não foi possível agendar o item."...); a mensagem da API não é lida.
- `ProvedorBacklog({ children })`: na rota do Backlog, em volta do que ela desenha. Carrega o quadro ao montar
  (abrir a tela busca de novo), a cada `recarregar` e quando o `useHoje()` vira, sempre com o `hoje` dele.
- `useBacklog()` → `ValorBacklog`: `colunas` (vazias enquanto carrega), `carregando`, `falhou` e
  `recarregar()`, **o ponto único de recarregar**: chame depois de toda ação que muda os itens (criar; nas
  fases 49 e 50, editar, agendar, concluir, descartar, restaurar, excluir, desfazer e reordenar). Estável e
  nunca rejeita.
- O tempo de espera (design §5.13):
  - `diaDaEntrada(instante)` → `DataCivil | null`: o dia civil local (o fuso do navegador) de um instante ISO;
  - `esperaDesde(criadoEm, hoje)` → `Espera` (`{ unidade: "hoje" }` ou `{ unidade: "dias" | "meses" | "anos",
    quantidade }`): 0 dias (ou a entrada depois de hoje) é "hoje"; até 29, dias; de `DIAS_POR_MES_DA_ESPERA`
    (30) a 364, meses (dias / 30, para baixo); de `DIAS_POR_ANO_DA_ESPERA` (365) em diante, anos (dias / 365,
    para baixo). O `hoje` é o do navegador (`useHoje()`), nunca o da API;
  - `textoDaEspera(espera)`: "hoje", "há 1 dia", "há 12 dias", "há 1 mês", "há 3 meses", "há 1 ano", "há 2
    anos".
- Os textos da agenda (fase 49): `diaCurto(data)` ("qui, 08/10"), `dataDaEntrada(instante)` ("24/09/2026", o
  dia local) e `marcaDaAgenda(item)` → `MarcaDaAgenda | null` (`{ tipo: "agendado" | "atrasado" | "naoFiz",
  texto }`: "qui, 08/10 · 14:00", "Atrasado desde seg, 05/10", "Não fiz em seg, 05/10"), pela
  `situacaoAgendamento` da API, sem decidir o atraso.

## Segmentos

- `model/`: as classes, `esperaDesde` e `diaDaEntrada`, e o corpo do pedido (`DadosNovoItem`). Sem React.
- `api/`: `backlogService`.
- `ui/`: o provedor, o hook, o texto da espera e os textos da agenda.
