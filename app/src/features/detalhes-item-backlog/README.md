# detalhes-item-backlog

Os detalhes de um item do backlog (fase 49; design §5.13), num diálogo aberto pelo clique no cartão (no compacto,
uma folha pela base, fase 51): os campos
editáveis, a entrada, a agenda e o histórico do item, e as ações do ciclo de vida. Mostra e pede: o que cada
ação aceita e o que ela muda é da API (fases 46 e 47).

## Interface pública (`@/features/detalhes-item-backlog`)

- `useItemAberto(): ControleItemAberto` → `{ item, abertura, abrir(item), fechar() }`: o estado, guardado pela
  rota. `abrir` recebe o `ItemBacklog` do cartão (o quadro passa pelo `ProvedorAbrirItem` de
  `@/features/quadro-backlog`); `abertura` muda a cada abertura, e a janela remonta do zero.
- `DialogoItemBacklog({ controle })`: o `dialog`, dentro do `ProvedorBacklog` (as ações chamam o
  `recarregar()` do quadro), do `ProvedorAlteracoes`, do `ProvedorCategorias`, do `ProvedorPreferencias` e do
  roteador. A janela se chama como a etapa em que está:
  - **"Detalhes do item"**: o título (`textbox` "Título"), a descrição ("Descrição"), o peso (`combobox`
    "Peso", 1 a 10) e a categoria (`CampoCategoria` de `@/entities/tarefa`), com "Salvar" (só com mudança e o
    título válido; manda só o que mudou e fecha). Embaixo, "Entrou em 24/09/2026 (há 12 dias)"; com a tarefa
    ligada pendente, a marca dela e "Ver na agenda" (vai a `caminhoDaVisao(visaoInicial, data)`); o histórico
    (`list` "Histórico de agendamentos", de `GET /backlog/itens/:id?hoje`, pedido ao abrir); e as ações, pela
    situação do item. No quadro: "Excluir", "Descartar", "Concluir", "Agendar" e, com a tarefa atrasada
    (`situacaoAgendamento === "atrasado"`, da API), "Não fiz e agendar de novo". Com a tarefa pendente,
    "Agendar" e "Descartar" ficam desabilitados, com o motivo do descarte embaixo. O descartado tem
    "Restaurar"; o concluído e o descartado, "Excluir". Com mudança não salva, as ações ficam desabilitadas.
  - **"Agendar"** e **"Não fiz e agendar de novo"**: o formulário (a data, "Dia inteiro" com a Duração do
    `CampoDuracao`, vazia ao abrir, fase 56, e o par Início e Término do `CamposHorario`), com "Cancelar"
    (volta aos detalhes) e "Salvar". O corpo leva a `duracaoMinutos`.
  - **"Excluir item?"**: a confirmação, com "Cancelar" e "Excluir".
- Depois que a API aceita: `registrar(alteracaoId, acao)` (`"criar"` no agendar e no reagendar, que fecham o
  aviso aberto; `"concluirItem"` e `"excluirItem"`, que abrem o aviso de desfazer), fecha a janela e chama o
  `recarregar()` do quadro. Se a API recusa, a janela fica, com o aviso (`alert`) da ação.

## Segmentos

- `model/`: o formulário do item (`formularioDoItem`, `formularioMudou`, `mudancasDoItem`) e o do Agendar
  (`formularioAgendarInicial`, `proximaHoraCheia`, `dadosDoAgendamento`). Puro.
- `ui/`: o hook, o diálogo, a janela (`_JanelaDoItem`: o `Dialog` no largo; no compacto, pelo
  `useLayoutCompacto`, o `Sheet` pela base, de lado a lado, até 90 % da altura, com rolagem própria, que deixa
  livre na base o espaço do aviso de desfazer e não fecha com o toque nele, como o `PopoverOuFolha`), as etapas (`_EtapaDetalhes`, `_FormularioAgendar`, `_ConfirmarExclusao`), as ações
  (`_useAcoesItem`), o histórico (`_useHistorico`) e os textos.
