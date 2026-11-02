# criar-tarefa

O popover rápido de criação (design §5.5): título (com o foco), data, o par
"Início" e "Término" (`CamposHorario`, de `@/entities/tarefa`) ou "Dia
inteiro", a categoria (`CampoCategoria`, de `@/entities/tarefa`, fase 27;
começa vazia, sem padrão), peso (padrão `PESO_PADRAO`) e descrição, com
"Salvar" desabilitado enquanto o título está vazio (ou só com espaços), falta
a categoria ou o término é igual ao início. Esc, clique fora e Fechar descartam. Enquanto ele está aberto, as grades desenham o
fantasma da tarefa (o `rascunho`).

## Interface pública

- `useCriacao(): ControleCriacao`: o estado, guardado pela rota.
  - `abrir(inicio, ancora)`: abre em `inicio` (`{ data, hora }`; `hora` nula
    abre com "Dia inteiro" marcado e a hora sugerida no campo, o próximo
    horário cheio de agora, `proximaHoraCheia`). O término vem 1 h depois do
    início (`terminoPadrao`: 15:30 → 16:30), também o da hora sugerida. Com "Dia inteiro", a Duração
    (`CampoDuracao`, fase 56) começa vazia, e marcar a caixa não leva a do horário (a tarefa é nova);
    o `POST` leva a `duracaoMinutos`. `ancora` é o retângulo na
    tela onde o popover se ancora (o trecho ou a célula clicada).
  - `rascunho`: o que as grades desenham (`null` com o popover fechado, ou
    com a data ou a hora inválidas).
  - `abertura`: o número da abertura atual (muda a cada `abrir`; o popover
    remonta com ele).
  - `fechar()`: fecha o que estiver aberto (a rota, ao abrir os detalhes).
  - `fecharAbertura(abertura)`: fecha só se o aberto ainda é essa abertura. É
    o que o popover usa para fechar a si mesmo (Esc, clique fora, Fechar e o
    salvar que termina): um salvar que termina depois de o usuário abrir
    outra criação não fecha a nova.
  - `alterar(campos)`, `formulario`, `ancora`.
- `PopoverCriacao({ criacao })`: o popover; no compacto, a folha pela base
  (o `PopoverOuFolha` de `shared/ui` escolhe). Fica dentro do
  `ProvedorOcorrencias` e do `ProvedorAlteracoes`: salvar faz `POST /tarefas`,
  guarda o `alteracaoId` (`registrar(id, "criar")`), chama o `recarregar` e
  só então fecha a própria abertura. Se a API recusa, mostra "Não foi possível salvar a tarefa."
  (`alert`) e continua aberto.
- "Mais opções" (fase 13, `_BotaoMaisOpcoes`): navega para `/tarefas/nova`
  com o estado `{ voltar: <caminho desta agenda>, digitado: <o formulário
  como está> }`; a página completa abre com o que já foi digitado, a
  categoria incluída.

## Segmentos

- `model/`: `FormularioCriacao` (com o `horaFim`, o texto do término, e a
  `categoriaId`, `null` até a escolha),
  `formularioInicial`, `rascunhoDo` (o `horaFim` do fantasma; `null` enquanto
  o término está incompleto), `dadosDaTarefa` (o corpo, com o `horaFim`
  sempre que há hora e a `categoriaId`, ou `null` se não dá para salvar),
  `PESOS`,
  `proximaHoraCheia`. Puro.
- `ui/`: o hook, o popover e os campos (`_CamposQuando`, `_CampoPeso`,
  `_CampoDescricao`).
